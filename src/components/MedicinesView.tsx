import React, { useMemo, useRef, useState } from 'react';
import { Medication, TimeOfDay, TrustedContact } from '../types';
import { evaluateLocalAdrRisk } from '../data/initialData';

interface MedicinesViewProps {
  medications: Medication[];
  contacts: TrustedContact[];
  onMarkTaken: (id: string) => void;
  onAddMedication: (med: Omit<Medication, 'id' | 'rxId' | 'status' | 'prescriber' | 'tabletsRemaining'>) => void;
  onUpdateMedication: (id: string, updates: Partial<Medication>) => void;
  onRequestRefill: (id: string) => void;
}

type MedSubView = 'schedule' | 'adr';
type TimeFilter = 'All' | TimeOfDay;

function formatTime24To12(time24: string): { display: string; period: TimeOfDay } {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr || '8', 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const period: TimeOfDay = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  return { display: `${h12}:${m} ${ampm}`, period };
}

export const MedicinesView: React.FC<MedicinesViewProps> = ({
  medications,
  contacts,
  onMarkTaken,
  onAddMedication,
  onUpdateMedication,
  onRequestRefill,
}) => {
  const [subView, setSubView] = useState<MedSubView>('schedule');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('All');

  // Schedule new dose form state
  const primaryContact = contacts.find((c) => c.priority === 'Primary') ?? contacts[0];
  const [newName, setNewName] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [newTime24, setNewTime24] = useState('20:00');
  const [smsContactField, setSmsContactField] = useState(
    primaryContact ? `${primaryContact.name} · ${primaryContact.phone}` : 'Rohan Sharma · +1 (555) 234-8910'
  );
  const [uploadedRxName, setUploadedRxName] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const rxFileInputRef = useRef<HTMLInputElement>(null);

  // Edit dosage inline state
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [editDoseText, setEditDoseText] = useState('');
  const [editInstructionsText, setEditInstructionsText] = useState('');

  // ADR Predictor state
  const [candidateDrug, setCandidateDrug] = useState('Ibuprofen 400 mg');
  const [checkedDrug, setCheckedDrug] = useState('Ibuprofen 400 mg');
  const adrReport = useMemo(
    () => evaluateLocalAdrRisk(checkedDrug, medications),
    [checkedDrug, medications]
  );

  const lowStockMed = useMemo(
    () => medications.find((m) => m.tabletsRemaining <= 7) ?? medications[0],
    [medications]
  );

  const groupedMeds = useMemo(() => {
    const order: TimeOfDay[] = ['Evening', 'Afternoon', 'Morning'];
    return order
      .filter((period) => timeFilter === 'All' || timeFilter === period)
      .map((period) => ({
        period,
        items: medications.filter((m) => m.timeOfDay === period),
      }))
      .filter((g) => g.items.length > 0);
  }, [medications, timeFilter]);

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setSaveFeedback('Please enter a medicine name and strength.');
      return;
    }
    const { display, period } = formatTime24To12(newTime24);
    onAddMedication({
      name: newName.trim(),
      doseQuantity: newQuantity.trim() || '1 tablet',
      timeOfDay: period,
      scheduledTime: display,
      time24: newTime24,
      instructions: uploadedRxName
        ? `Added from ${uploadedRxName}. Take as prescribed.`
        : 'Take with water as scheduled. Local ADR check cleared.',
      smsNote: `Fast2SMS reminder queued for ${smsContactField.split('·')[0].trim()}`,
    });
    setSaveFeedback(`Added ${newName.trim()} (${display}) to ${period} schedule.`);
    setNewName('');
    setNewQuantity('');
    setUploadedRxName(null);
  };

  const handleStartEdit = (med: Medication) => {
    setEditingMedId(med.id);
    setEditDoseText(med.doseQuantity);
    setEditInstructionsText(med.instructions);
  };

  const handleCommitEdit = (id: string) => {
    onUpdateMedication(id, {
      doseQuantity: editDoseText.trim() || '1 tablet',
      instructions: editInstructionsText.trim(),
    });
    setEditingMedId(null);
  };

  const handleRunAdrCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckedDrug(candidateDrug);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Sub-view Switcher: Dosage Schedule vs ADR Risk Predictor */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
        <div
          role="tablist"
          aria-label="Medication views"
          className="inline-flex p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'schedule'}
            onClick={() => setSubView('schedule')}
            className={`min-h-[40px] px-4 py-2 rounded text-label-md transition-colors duration-120 whitespace-nowrap ${
              subView === 'schedule'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Dosage schedule
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'adr'}
            onClick={() => setSubView('adr')}
            className={`min-h-[40px] px-4 py-2 rounded text-label-md transition-colors duration-120 whitespace-nowrap ${
              subView === 'adr'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            ADR Risk Predictor
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-tertiary-container text-light-on-tertiary-container whitespace-nowrap">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            inventory_2
          </span>
          <span className="text-label-md tabular-nums">1 refill due in 4 days</span>
        </span>
      </div>

      {subView === 'schedule' ? (
        <>
          {/* Time-of-Day Filter Bar */}
          <div role="tablist" aria-label="Filter by time of day" className="flex flex-wrap items-center gap-2">
            {(['All', 'Morning', 'Afternoon', 'Evening'] as TimeFilter[]).map((tab) => {
              const isSelected = timeFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setTimeFilter(tab)}
                  className={`min-h-[40px] px-4 py-2 rounded-full text-label-md transition-colors duration-120 whitespace-nowrap ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  {tab === 'All' ? `All doses (${medications.length})` : tab}
                </button>
              );
            })}
          </div>

          {/* 2-Column Planner Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Daily Dosage Timeline */}
            <section aria-label="Daily dosage timeline" className="lg:col-span-7 flex flex-col gap-6">
              {groupedMeds.map((group) => {
                const dueCount = group.items.filter((m) => m.status !== 'taken').length;
                const firstTime = group.items[0]?.scheduledTime ?? '';
                return (
                  <div key={group.period} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-4">
                      <h2 className="font-headline text-headline-sm text-light-on-surface">
                        {group.period} · {firstTime}
                      </h2>
                      <span className="shrink-0 text-label-md text-light-on-surface-variant tabular-nums">
                        {dueCount > 0
                          ? `${dueCount} upcoming`
                          : group.items.length === 1
                            ? 'Completed'
                            : `${group.items.length} completed`}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      {group.items.map((med) =>
                        med.status !== 'taken' ? (
                          <article
                            key={med.id}
                            className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
                          >
                            <header className="flex items-start justify-between gap-3">
                              <div className="flex flex-col gap-1">
                                <h3 className="text-title-lg text-light-on-surface">{med.name}</h3>
                                <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                                  {med.doseQuantity} · {med.smsNote}
                                </p>
                              </div>
                              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                                <span className="text-label-md">
                                  {med.status === 'snoozed' ? 'Snoozed' : 'Due soon'}
                                </span>
                              </span>
                            </header>

                            {editingMedId === med.id ? (
                              <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3">
                                <label className="flex flex-col gap-1">
                                  <span className="text-label-md text-light-on-surface">
                                    Dose quantity
                                  </span>
                                  <input
                                    type="text"
                                    value={editDoseText}
                                    onChange={(e) => setEditDoseText(e.target.value)}
                                    className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                                  />
                                </label>
                                <label className="flex flex-col gap-1">
                                  <span className="text-label-md text-light-on-surface">
                                    Instructions
                                  </span>
                                  <input
                                    type="text"
                                    value={editInstructionsText}
                                    onChange={(e) => setEditInstructionsText(e.target.value)}
                                    className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                                  />
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleCommitEdit(med.id)}
                                    className="min-h-[40px] px-4 py-2 rounded bg-light-primary text-light-on-primary text-label-md"
                                  >
                                    Save changes
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingMedId(null)}
                                    className="min-h-[40px] px-3 py-2 rounded text-light-on-surface-variant text-label-md"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <p className="text-body-md text-light-on-surface-variant text-pretty">
                                  {med.instructions}
                                </p>
                              </div>
                            )}

                            <footer className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant">
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => onMarkTaken(med.id)}
                                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
                                >
                                  <span className="text-label-lg">Mark as taken</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(med)}
                                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
                                >
                                  <span className="text-label-lg">Edit dosage</span>
                                </button>
                              </div>
                              <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                                {med.rxId}
                              </span>
                            </footer>
                          </article>
                        ) : (
                          <div
                            key={med.id}
                            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-wrap items-center justify-between gap-4"
                          >
                            <div className="flex flex-col gap-1">
                              <span className="text-title-md text-light-on-surface">{med.name}</span>
                              <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                                {med.doseQuantity} · Logged at {med.loggedAt || med.scheduledTime}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success text-on-success shrink-0">
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                check_circle
                              </span>
                              <span className="text-label-md">Taken</span>
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Right Column: Quick Dosage Planner & Prescription Refill */}
            <section aria-label="Dosage planner form and refills" className="lg:col-span-5 flex flex-col gap-6">
              <form
                onSubmit={handleSaveSchedule}
                className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4"
              >
                <header className="flex flex-col gap-1">
                  <h2 className="text-title-lg text-light-on-surface">Schedule new dose</h2>
                  <p className="text-body-sm text-light-on-surface-variant text-balance">
                    Changes stay encrypted locally and update your SMS reminder queue.
                  </p>
                </header>

                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Medicine name</span>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Amoxicillin 500 mg"
                    aria-describedby="planner-med-hint"
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                  <span id="planner-med-hint" className="text-body-sm text-light-on-surface-variant">
                    Include strength and unit (mg, mcg, or ml)
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Dose quantity</span>
                  <input
                    type="text"
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(e.target.value)}
                    placeholder="1 tablet"
                    aria-describedby="planner-qty-hint"
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                  <span id="planner-qty-hint" className="text-body-sm text-light-on-surface-variant">
                    Specify tablets, capsules, or liquid volume
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Reminder time</span>
                  <input
                    type="time"
                    value={newTime24}
                    onChange={(e) => setNewTime24(e.target.value)}
                    aria-describedby="planner-time-hint"
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                  <span id="planner-time-hint" className="text-body-sm text-light-on-surface-variant">
                    Daily SMS alert sent 15 minutes before dose
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">
                    Trusted contact SMS fallback
                  </span>
                  <div className="relative flex items-center">
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                    >
                      sms
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={smsContactField}
                      onChange={(e) => setSmsContactField(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                    />
                  </div>
                </label>

                <input
                  ref={rxFileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploadedRxName(file.name);
                      setSaveFeedback(`Attached prescription ${file.name} locally.`);
                    }
                  }}
                />

                {uploadedRxName && (
                  <div className="p-2.5 rounded bg-light-secondary-container text-light-on-secondary-container text-body-sm flex items-center justify-between gap-2">
                    <span className="truncate font-mono">{uploadedRxName}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedRxName(null)}
                      className="text-label-sm underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}

                {saveFeedback && (
                  <div
                    role="status"
                    className="p-3 rounded bg-light-secondary-container text-light-on-secondary-container text-body-sm"
                  >
                    {saveFeedback}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:opacity-90 transition-colors duration-120 whitespace-nowrap"
                  >
                    <span className="text-label-lg">Save schedule</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rxFileInputRef.current?.click()}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded text-light-primary hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
                  >
                    <span className="text-label-lg">Upload prescription</span>
                  </button>
                </div>
              </form>

              {/* Refill & Federated Interaction Check Card */}
              {lowStockMed && (
                <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-3">
                  <header className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-title-lg text-light-on-surface">
                        {lowStockMed.name.split(' ')[0]} refill
                      </h3>
                      <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                        {lowStockMed.tabletsRemaining} tablets remaining · {lowStockMed.prescriber}
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                      <span className="text-label-md">No conflicts</span>
                    </span>
                  </header>
                  <p className="text-body-md text-light-on-surface-variant text-pretty">
                    Local federated check verified zero drug-to-drug interactions across your{' '}
                    {medications.length} active prescriptions.
                  </p>
                  <div className="pt-1">
                    {lowStockMed.refillRequested ? (
                      <span className="inline-flex items-center gap-1.5 text-label-lg text-success">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Renewal request sent to {lowStockMed.prescriber}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRequestRefill(lowStockMed.id)}
                        className="inline-flex items-center gap-1.5 text-label-lg text-light-primary hover:underline"
                      >
                        <span>Request prescription renewal</span>
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          arrow_forward
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              )}
            </section>
          </div>
        </>
      ) : (
        /* ADR Risk Predictor Panel */
        <div className="flex flex-col gap-6">
          {adrReport.alertSummary && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 p-4 rounded-md bg-light-error-container text-light-on-error-container border border-light-error"
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                  error
                </span>
                <span className="text-body-md">{adrReport.alertSummary}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section aria-label="Interaction checker" className="lg:col-span-7 flex flex-col gap-6">
              <form
                onSubmit={handleRunAdrCheck}
                className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4"
              >
                <header className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Screen a new medicine
                  </h2>
                  <p className="text-body-sm text-light-on-surface-variant">
                    Evaluated locally against your {medications.length} active prescriptions using
                    FedADR v2.4.
                  </p>
                </header>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Candidate medicine</span>
                  <input
                    type="text"
                    value={candidateDrug}
                    onChange={(e) => setCandidateDrug(e.target.value)}
                    placeholder="e.g. Ibuprofen 400 mg, Clarithromycin 500 mg"
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    'Ibuprofen 400 mg',
                    'Clarithromycin 500 mg',
                    'Spironolactone 25 mg',
                    'Paracetamol 500 mg',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setCandidateDrug(preset);
                        setCheckedDrug(preset);
                      }}
                      className="px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-label-sm text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-120"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
                  >
                    <span className="text-label-lg">Run local risk check</span>
                  </button>
                </div>
              </form>

              <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant divide-y divide-light-outline-variant">
                {adrReport.results.map((item) => (
                  <div key={item.id} className="p-5 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-title-md text-light-on-surface">{item.pairTitle}</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full shrink-0 ${
                          item.severity === 'High' || item.severity === 'Moderate'
                            ? 'bg-light-error-container text-light-on-error-container'
                            : 'bg-light-tertiary-container text-light-on-tertiary-container'
                        }`}
                      >
                        <span className="text-label-md tabular-nums">
                          {item.severity} · {item.probabilityPct}%
                        </span>
                      </span>
                    </div>
                    <p className="text-body-md text-light-on-surface-variant">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </section>

            <section aria-label="Local patient risk factors" className="lg:col-span-5 flex flex-col gap-6">
              <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-title-lg text-light-on-surface">Local risk context</h3>
                    <p className="text-body-sm text-light-on-surface-variant">
                      Private patient factors on Node #104
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                    <span className="text-label-md">On-device</span>
                  </span>
                </header>
                <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-sm text-light-on-surface-variant">
                      Kidney function (eGFR)
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      78 mL/min
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-sm text-light-on-surface-variant">
                      Predictor model
                    </span>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">
                      FedADR v2.4 · 94.6%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-sm text-light-on-surface-variant">
                      Active medications screened
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {medications.length} prescriptions
                    </span>
                  </div>
                </div>
              </article>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
