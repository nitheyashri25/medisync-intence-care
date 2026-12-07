import React, { useState } from 'react';
import { HospitalCapacity, NavSection, TrustedContact } from '../types';

interface EmergencyViewProps {
  hospitals: HospitalCapacity[];
  contacts: TrustedContact[];
  onSendTestSms: (contact: TrustedContact) => void;
  onAddContact: (contact: Omit<TrustedContact, 'id'>) => void;
  onNavigate: (section: NavSection) => void;
}

export const EmergencyView: React.FC<EmergencyViewProps> = ({
  hospitals,
  contacts,
  onSendTestSms,
  onAddContact,
  onNavigate,
}) => {
  const [infoDismissed, setInfoDismissed] = useState(false);
  const [gpsShared, setGpsShared] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<string>('12.9716° N, 77.5946° E');
  const [dispatchCalled, setDispatchCalled] = useState(false);
  const [smsStatus, setSmsStatus] = useState<string | null>(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRelation, setNewContactRelation] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  const primaryHospital = hospitals[0];
  const primaryContact = contacts.find((c) => c.priority === 'Primary') ?? contacts[0];

  const handleToggleGpsShare = () => {
    if (!gpsShared && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords(
            `${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E`
          );
          setGpsShared(true);
        },
        () => {
          setGpsShared(true);
        },
        { timeout: 3000 }
      );
    } else {
      setGpsShared((prev) => !prev);
    }
  };

  const handleTestSms = () => {
    if (!primaryContact) return;
    onSendTestSms(primaryContact);
    setSmsStatus(`Fast2SMS test alert delivered to ${primaryContact.name} (${primaryContact.phone}).`);
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    onAddContact({
      name: newContactName.trim(),
      relation: newContactRelation.trim() || 'Caregiver',
      priority: 'Secondary',
      phone: newContactPhone.trim(),
      missedDoseEscalation: true,
      sosEnabled: true,
    });
    setNewContactName('');
    setNewContactRelation('');
    setNewContactPhone('');
    setShowAddContact(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Emergency Location Banner */}
      {!infoDismissed && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-md bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
              info
            </span>
            <span className="text-body-md">
              Emergency GPS sharing is ready. Triggering an alert sends live coordinates and SMS via
              Fast2SMS to {primaryContact?.name ?? 'Rohan Sharma'} and{' '}
              {primaryHospital?.name ?? 'St. Jude General'}.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setInfoDismissed(true)}
            aria-label="Dismiss alert"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-light-surface-variant transition-colors duration-120 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Glanceable Emergency Metrics */}
      <section aria-label="Emergency readiness metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">Nearest open ICU</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              local_hospital
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
              {primaryHospital?.icuOpen ?? 14} beds
            </span>
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              {primaryHospital?.distanceKm ?? 2.4} km away
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            {primaryHospital?.name ?? 'St. Jude General'} · Updated 4 minutes ago.
          </p>
        </article>

        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">Ambulance dispatch</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              ambulance
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
              6 min
            </span>
            <span className="text-body-sm text-light-on-surface-variant">Unit #4 · ALS</span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            {gpsShared
              ? `Live GPS streaming (${gpsCoords}).`
              : 'Live GPS telemetry active on standby.'}
          </p>
        </article>

        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">Trusted contact</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              sms
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-display-lg-mobile text-light-on-surface">
              Verified
            </span>
            <span className="text-body-sm text-light-on-surface-variant">
              {primaryContact?.name ?? 'Rohan Sharma'}
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            Fast2SMS primary alert route configured.
          </p>
        </article>
      </section>

      {/* 2-Column Emergency Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Hospital Bed Availability Table */}
        <section aria-label="Hospital bed availability" className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Hospital bed availability
            </h2>
            <span className="shrink-0 text-label-md text-light-on-surface-variant tabular-nums">
              {hospitals.length} nearby hospitals
            </span>
          </div>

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
                {hospitals.map((h, idx) => (
                  <tr key={h.id} className="hover:bg-light-surface-container-low/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex flex-col">
                        <span className="text-title-md text-light-on-surface">{h.name}</span>
                        <span className="text-body-sm text-light-on-surface-variant">{h.unitTag}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full whitespace-nowrap ${
                          idx === 0
                            ? 'bg-success text-on-success'
                            : 'bg-light-secondary-container text-light-on-secondary-container'
                        }`}
                      >
                        <span className="text-label-md tabular-nums">{h.icuOpen} open</span>
                      </span>
                    </td>
                    <td className="px-5 py-4 text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                      {h.generalOpen} open
                    </td>
                    <td className="px-5 py-4 font-mono text-mono-md text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {h.distanceKm} km
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Ambulance Tracker & Trusted Contacts */}
        <section
          aria-label="Ambulance tracking and trusted contacts"
          className="lg:col-span-5 flex flex-col gap-6"
        >
          {/* Ambulance Unit Tracker Card */}
          <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-title-lg text-light-on-surface">Ambulance Unit #4</h3>
                <p className="text-body-sm text-light-on-surface-variant">
                  St. Jude Dispatch · Advanced Life Support
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                <span className="text-label-md tabular-nums">6 min ETA</span>
              </span>
            </header>
            <div className="flex flex-col gap-3">
              <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                <div className="w-3/4 h-full rounded-full bg-light-primary" />
              </div>
              <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-light-on-surface-variant">Current sector</span>
                  <span className="font-mono text-mono-md text-light-on-surface">
                    Oak Ave &amp; 14th St
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-light-on-surface-variant">
                    Location sharing
                  </span>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">
                    {gpsShared ? gpsCoords : 'Encrypted GPS ready'}
                  </span>
                </div>
              </div>
            </div>
            {dispatchCalled && (
              <div
                role="status"
                className="p-3 rounded bg-light-secondary-container text-light-on-secondary-container text-body-sm"
              >
                Connected to St. Jude Emergency Dispatch Desk (Ext. 911-02). Standby link active.
              </div>
            )}
            <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={handleToggleGpsShare}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
              >
                <span className="text-label-lg">
                  {gpsShared ? 'Live GPS active' : 'Share live location'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDispatchCalled(true)}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
              >
                <span className="text-label-lg">Call dispatch</span>
              </button>
            </footer>
          </article>

          {/* Trusted Contacts Card */}
          <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-title-lg text-light-on-surface">Trusted alert contacts</h3>
                <p className="text-body-sm text-light-on-surface-variant">
                  Emergency SOS &amp; missed-dose SMS (+30 min)
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full bg-success text-on-success">
                <span className="text-label-md">Fast2SMS ready</span>
              </span>
            </header>

            <div className="divide-y divide-light-outline-variant">
              {contacts.map((ct) => (
                <div key={ct.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="text-title-md text-light-on-surface">{ct.name}</span>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {ct.priority} · {ct.relation}
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {ct.phone}
                  </span>
                </div>
              ))}
            </div>

            {smsStatus && (
              <div
                role="status"
                className="p-3 rounded bg-light-secondary-container text-light-on-secondary-container text-body-sm"
              >
                {smsStatus}
              </div>
            )}

            {showAddContact && (
              <form
                onSubmit={handleCreateContact}
                className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3"
              >
                <input
                  type="text"
                  placeholder="Contact full name"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Relation (e.g. Brother)"
                    value={newContactRelation}
                    onChange={(e) => setNewContactRelation(e.target.value)}
                    className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md"
                  />
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline text-body-md"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded bg-light-primary text-light-on-primary text-label-md"
                  >
                    Save contact
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddContact(false)}
                    className="min-h-[40px] px-3 py-2 rounded text-light-on-surface-variant text-label-md"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={handleTestSms}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
              >
                <span className="text-label-lg">Send test SMS</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddContact((prev) => !prev)}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
              >
                <span className="text-label-lg">Add contact</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contacts')}
                className="inline-flex items-center justify-center min-h-[44px] px-3 py-2 rounded text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-120 whitespace-nowrap ml-auto"
              >
                <span className="text-label-md">Manage all</span>
              </button>
            </footer>
          </article>
        </section>
      </div>
    </div>
  );
};
