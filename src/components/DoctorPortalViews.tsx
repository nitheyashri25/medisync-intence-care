import React, { useState } from 'react';
import {
  AmbulanceUnit,
  Appointment,
  DoctorAdrReview,
  DoctorSection,
  HospitalCapacity,
  Medication,
} from '../types';

interface DoctorPortalViewsProps {
  section: DoctorSection;
  appointments: Appointment[];
  adrReviews: DoctorAdrReview[];
  prescriptions: Medication[];
  hospitals: HospitalCapacity[];
  ambulances: AmbulanceUnit[];
  onUpdateAppointmentStatus: (
    id: string,
    status: 'Scheduled' | 'In Review' | 'Completed',
    clinicianNote?: string
  ) => Promise<void>;
  onUpdateAdrDecision: (
    id: string,
    decision: 'Approved' | 'Hold Rx' | 'Dose Adjusted',
    clinicianNote?: string
  ) => Promise<void>;
  onApproveRefill: (id: string) => Promise<void>;
  onUpdatePrescription: (id: string, doseQuantity: string, instructions: string) => Promise<void>;
}

export const DoctorPortalViews: React.FC<DoctorPortalViewsProps> = ({
  section,
  appointments,
  adrReviews,
  prescriptions,
  hospitals,
  ambulances,
  onUpdateAppointmentStatus,
  onUpdateAdrDecision,
  onApproveRefill,
  onUpdatePrescription,
}) => {
  const [apptNotes, setApptNotes] = useState<Record<string, string>>({});
  const [adrNotes, setAdrNotes] = useState<Record<string, string>>({});
  const [editingRxId, setEditingRxId] = useState<string | null>(null);
  const [rxDoseInput, setRxDoseInput] = useState('');
  const [rxInstrInput, setRxInstrInput] = useState('');

  if (section === 'doc_queue') {
    const pendingAdrCount = adrReviews.filter((r) => r.decision === 'Pending').length;
    const refillRequestsCount = prescriptions.filter((p) => p.refillRequested).length;

    return (
      <div className="flex flex-col gap-6">
        <section aria-label="Doctor queue metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
          <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">Consultation queue</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                calendar_month
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {appointments.length}
              </span>
              <span className="text-body-sm text-light-on-surface-variant">scheduled visits</span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">
              Remote &amp; in-clinic patients assigned to your clinic desk.
            </p>
          </article>

          <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">Pending ADR flags</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                clinical_notes
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {pendingAdrCount}
              </span>
              <span className="text-body-sm text-light-on-surface-variant">awaiting sign-off</span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">
              Flagged locally by FedADR v2.4 on patient nodes.
            </p>
          </article>

          <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">Refill renewals</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                prescriptions
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {refillRequestsCount}
              </span>
              <span className="text-body-sm text-light-on-surface-variant">requested</span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">
              Active medication renewals awaiting clinician approval.
            </p>
          </article>
        </section>

        <section aria-label="Patient consultations" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Patient consultation queue
            </h2>
            <span className="text-label-md text-light-on-surface-variant tabular-nums">
              {appointments.length} visits
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {appointments.map((appt) => (
              <article
                key={appt.id}
                className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
              >
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-title-lg text-light-on-surface">
                      {appt.patientName || 'Ananya Sharma'} · {appt.dateTime}
                    </h3>
                    <p className="text-body-sm text-light-on-surface-variant">
                      {appt.visitFormat} · {appt.patientNode || 'Node #104'}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full ${
                      appt.status === 'Completed'
                        ? 'bg-success text-on-success'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    <span className="text-label-md">{appt.status || 'Scheduled'}</span>
                  </span>
                </header>

                <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-sm text-light-on-surface-variant">Reason for visit</span>
                    <span className="text-body-md text-light-on-surface text-right">{appt.reason}</span>
                  </div>
                  {appt.attachmentName && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-body-sm text-light-on-surface-variant">
                        Attached file
                      </span>
                      <span className="font-mono text-mono-md text-light-primary">
                        {appt.attachmentName}
                      </span>
                    </div>
                  )}
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Clinician visit note</span>
                  <input
                    type="text"
                    value={apptNotes[appt.id] ?? appt.clinicianNote ?? ''}
                    onChange={(e) =>
                      setApptNotes((prev) => ({ ...prev, [appt.id]: e.target.value }))
                    }
                    placeholder="Add assessment or follow-up guidance..."
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                  />
                </label>

                <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAppointmentStatus(
                        appt.id,
                        'In Review',
                        apptNotes[appt.id] ?? appt.clinicianNote
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant text-label-lg"
                  >
                    Start review
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAppointmentStatus(
                        appt.id,
                        'Completed',
                        apptNotes[appt.id] ?? appt.clinicianNote
                      )
                    }
                    className="min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-lg"
                  >
                    Complete visit
                  </button>
                </footer>
              </article>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (section === 'doc_adr') {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Federated ADR clinical reviews
          </h2>
          <span className="text-label-md text-light-on-surface-variant tabular-nums">
            {adrReviews.length} alerts
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {adrReviews.map((rev) => (
            <article
              key={rev.id}
              className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
            >
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-title-lg text-light-on-surface">{rev.pairTitle}</h3>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {rev.patientName} · {rev.patientNode} · eGFR {rev.egfr}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full ${
                      rev.severity === 'High' || rev.severity === 'Moderate'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-tertiary-container text-light-on-tertiary-container'
                    }`}
                  >
                    <span className="text-label-md tabular-nums">
                      {rev.severity} · {rev.probabilityPct}%
                    </span>
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                    <span className="text-label-md">{rev.decision}</span>
                  </span>
                </div>
              </header>

              <p className="text-body-md text-light-on-surface-variant">{rev.recommendation}</p>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Pharmacotherapy guidance</span>
                <input
                  type="text"
                  value={adrNotes[rev.id] ?? rev.clinicianNote ?? ''}
                  onChange={(e) =>
                    setAdrNotes((prev) => ({ ...prev, [rev.id]: e.target.value }))
                  }
                  placeholder="e.g. Switch analgesic to Acetaminophen 500 mg PRN"
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                />
              </label>

              <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAdrDecision(rev.id, 'Dose Adjusted', adrNotes[rev.id] ?? rev.clinicianNote)
                  }
                  className="min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-lg"
                >
                  Adjust dose
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAdrDecision(rev.id, 'Hold Rx', adrNotes[rev.id] ?? rev.clinicianNote)
                  }
                  className="min-h-[44px] px-4 py-2 rounded bg-light-error text-light-on-error hover:opacity-90 text-label-lg"
                >
                  Hold prescription
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAdrDecision(rev.id, 'Approved', adrNotes[rev.id] ?? rev.clinicianNote)
                  }
                  className="min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant text-label-lg"
                >
                  Approve with monitoring
                </button>
              </footer>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'doc_rx') {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Active prescription orders
          </h2>
          <span className="text-label-md text-light-on-surface-variant tabular-nums">
            {prescriptions.length} active Rx
          </span>
        </div>

        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant divide-y divide-light-outline-variant">
          {prescriptions.map((med) => (
            <div key={med.id} className="p-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-title-lg text-light-on-surface">{med.name}</span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant">
                      {med.rxId}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                    {med.doseQuantity} · {med.tabletsRemaining} tablets remaining
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {med.refillRequested && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                      <span className="text-label-md">Refill requested</span>
                    </span>
                  )}
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                    <span className="text-label-md">{med.timeOfDay}</span>
                  </span>
                </div>
              </div>

              {editingRxId === med.id ? (
                <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md text-light-on-surface">Dosage regimen</span>
                    <input
                      type="text"
                      value={rxDoseInput}
                      onChange={(e) => setRxDoseInput(e.target.value)}
                      className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md text-light-on-surface">Clinical instructions</span>
                    <input
                      type="text"
                      value={rxInstrInput}
                      onChange={(e) => setRxInstrInput(e.target.value)}
                      className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdatePrescription(med.id, rxDoseInput, rxInstrInput);
                        setEditingRxId(null);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded bg-light-primary text-light-on-primary text-label-md"
                    >
                      Update Rx order
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRxId(null)}
                      className="min-h-[40px] px-3 py-2 rounded text-light-on-surface-variant text-label-md"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-body-md text-light-on-surface-variant">{med.instructions}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {med.refillRequested && (
                  <button
                    type="button"
                    onClick={() => onApproveRefill(med.id)}
                    className="min-h-[40px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-md"
                  >
                    Approve 30-tablet refill
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingRxId(med.id);
                    setRxDoseInput(med.doseQuantity);
                    setRxInstrInput(med.instructions);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant text-label-md"
                >
                  Modify order
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // doc_emergency (Read-only emergency triage & ICU capacity)
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section aria-label="Network ICU capacity" className="lg:col-span-7 flex flex-col gap-4">
        <h2 className="font-headline text-headline-md text-light-on-surface">
          Network ICU bed triage
        </h2>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                  Hospital
                </th>
                <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                  ICU
                </th>
                <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                  General
                </th>
                <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                  Distance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {hospitals.map((h) => (
                <tr key={h.id}>
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <span className="text-title-md text-light-on-surface">{h.name}</span>
                      <span className="text-body-sm text-light-on-surface-variant">{h.unitTag}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-label-md text-light-primary tabular-nums">
                    {h.icuOpen} open
                  </td>
                  <td className="px-5 py-4 text-body-md text-light-on-surface tabular-nums">
                    {h.generalOpen} open
                  </td>
                  <td className="px-5 py-4 font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {h.distanceKm} km
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Active ambulance dispatch" className="lg:col-span-5 flex flex-col gap-4">
        <h2 className="font-headline text-headline-md text-light-on-surface">Active ALS units</h2>
        {ambulances.map((unit) => (
          <article
            key={unit.id}
            className="p-5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-title-md text-light-on-surface">{unit.unitName}</span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md tabular-nums">
                {unit.etaMinutes} min · {unit.status}
              </span>
            </div>
            <span className="text-body-sm text-light-on-surface-variant">{unit.level}</span>
            <span className="font-mono text-mono-md text-light-on-surface">{unit.sector}</span>
          </article>
        ))}
      </section>
    </div>
  );
};
