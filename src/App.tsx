import React, { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ContactsView } from './components/ContactsView';
import { DoctorsView } from './components/DoctorsView';
import { EmergencyView } from './components/EmergencyView';
import { FederatedPortalView } from './components/FederatedPortalView';
import { MedicinesView } from './components/MedicinesView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { RoleAuthPortal } from './components/RoleAuthPortal';
import {
  INITIAL_APPOINTMENT,
  INITIAL_CONTACTS,
  INITIAL_DATASETS,
  INITIAL_DIRECTORY_ACCOUNTS,
  INITIAL_DOCTORS,
  INITIAL_HOSPITALS,
  INITIAL_MEDICATIONS,
} from './data/initialData';
import {
  Appointment,
  DirectoryAccount,
  HospitalDataset,
  Medication,
  NavSection,
  SmsDispatchLog,
  TimeOfDay,
  TrustedContact,
  UserRole,
} from './types';

const SECTION_META: Record<
  Exclude<NavSection, 'auth'>,
  { title: string; mobileTitle: string; subtitle: string; badge: string }
> = {
  overview: {
    title: 'Care overview',
    mobileTitle: 'Care overview',
    subtitle: 'Dec 7, 2026 · Medication reminders and privacy-preserving care insights',
    badge: 'Local data private · FL Round #14',
  },
  medicines: {
    title: 'Medication schedule',
    mobileTitle: 'Medication schedule',
    subtitle: 'Dec 7, 2026 · Daily dosage planner, SMS reminders, and refill tracking',
    badge: 'Local data private · FL Round #14',
  },
  doctors: {
    title: 'Doctors & appointments',
    mobileTitle: 'Doctors & visits',
    subtitle:
      'Dec 7, 2026 · Browse verified specialists, book visits, and attach remote consultation files',
    badge: 'Local data private · FL Round #14',
  },
  emergency: {
    title: 'Emergency & bed availability',
    mobileTitle: 'Emergency & beds',
    subtitle:
      'Dec 7, 2026 · Live ICU capacity, ambulance tracking, and trusted contact SMS dispatch',
    badge: 'Local data private · FL Round #14',
  },
  federated: {
    title: 'Hospital data upload',
    mobileTitle: 'Hospital upload',
    subtitle:
      'Dec 7, 2026 · Self-service hospital dataset ingestion, schema validation, and local model training',
    badge: 'Local data private · FL Round #15',
  },
  contacts: {
    title: 'Trusted contacts & SMS',
    mobileTitle: 'Trusted contacts',
    subtitle: 'Dec 7, 2026 · Care circle alerts, missed-dose escalation, and Fast2SMS logs',
    badge: 'Local data private · FL Round #14',
  },
};

function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function getInitialSectionFromHash(): NavSection {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace('#', '') as NavSection;
  const valid: NavSection[] = [
    'overview',
    'medicines',
    'doctors',
    'emergency',
    'federated',
    'contacts',
    'auth',
  ];
  return valid.includes(hash) ? hash : 'overview';
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>(getInitialSectionFromHash);
  const [activeRole, setActiveRole] = useState<UserRole>('Patient');
  const [customUserName, setCustomUserName] = useState<string | undefined>(undefined);
  const [customNodeLabel, setCustomNodeLabel] = useState<string | undefined>(undefined);

  const [medications, setMedications] = useState<Medication[]>(INITIAL_MEDICATIONS);
  const [appointments, setAppointments] = useState<Appointment[]>([INITIAL_APPOINTMENT]);
  const [hospitals] = useState(INITIAL_HOSPITALS);
  const [contacts, setContacts] = useState<TrustedContact[]>(INITIAL_CONTACTS);
  const [datasets, setDatasets] = useState<HospitalDataset[]>(INITIAL_DATASETS);
  const [directoryAccounts, setDirectoryAccounts] = useState<DirectoryAccount[]>(
    INITIAL_DIRECTORY_ACCOUNTS
  );
  const [smsLogs, setSmsLogs] = useState<SmsDispatchLog[]>([
    {
      id: 'sms-1',
      recipient: 'Rohan Sharma',
      phone: '+1 (555) 234-8910',
      message: 'Queued 7:45 PM reminder for Atorvastatin 20 mg.',
      timestamp: '7:45 PM',
      kind: 'reminder',
    },
  ]);

  // Global Header Modals
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [modalMedName, setModalMedName] = useState('');
  const [modalMedQty, setModalMedQty] = useState('1 tablet');
  const [modalMedTime, setModalMedTime] = useState('20:00');
  const [modalMedNotes, setModalMedNotes] = useState('');

  const [showSosModal, setShowSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sosCoords, setSosCoords] = useState('12.9716° N, 77.5946° E');

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${section}`);
    }
  };

  useEffect(() => {
    const onHashChange = () => setActiveSection(getInitialSectionFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleMarkTaken = (id: string) => {
    const timestamp = formatTimeNow();
    setMedications((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              status: 'taken',
              loggedAt: timestamp,
              tabletsRemaining: Math.max(0, m.tabletsRemaining - 1),
            }
          : m
      )
    );
  };

  const handleSnooze = (id: string) => {
    setMedications((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              status: 'snoozed',
              snoozedUntil: '8:15 PM',
            }
          : m
      )
    );
  };

  const handleAddMedication = (
    med: Omit<Medication, 'id' | 'rxId' | 'status' | 'prescriber' | 'tabletsRemaining'>
  ) => {
    const newMed: Medication = {
      ...med,
      id: `med-${Date.now()}`,
      rxId: `RX-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'due',
      prescriber: 'Dr. Priya Nair',
      tabletsRemaining: 30,
    };
    setMedications((prev) => [newMed, ...prev]);
  };

  const handleUpdateMedication = (id: string, updates: Partial<Medication>) => {
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  };

  const handleRequestRefill = (id: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? { ...m, refillRequested: true } : m))
    );
  };

  const handleBookAppointment = (appt: Omit<Appointment, 'id' | 'createdAt'>) => {
    const newAppt: Appointment = {
      ...appt,
      id: `appt-${Date.now()}`,
      createdAt: 'Dec 7, 2026',
    };
    setAppointments((prev) => [newAppt, ...prev]);
    const primaryContact = contacts.find((c) => c.priority === 'Primary') ?? contacts[0];
    if (primaryContact) {
      setSmsLogs((prev) => [
        {
          id: `sms-${Date.now()}`,
          recipient: primaryContact.name,
          phone: primaryContact.phone,
          message: `Appointment booked with ${appt.doctorName} (${appt.dateTime}).`,
          timestamp: formatTimeNow(),
          kind: 'booking',
        },
        ...prev,
      ]);
    }
  };

  const handleAddContact = (contact: Omit<TrustedContact, 'id'>) => {
    setContacts((prev) => [...prev, { ...contact, id: `ct-${Date.now()}` }]);
  };

  const handleToggleContactRule = (
    id: string,
    field: 'missedDoseEscalation' | 'sosEnabled'
  ) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: !c[field] } : c))
    );
  };

  const handleRemoveContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSendTestSms = (contact: TrustedContact) => {
    setSmsLogs((prev) => [
      {
        id: `sms-${Date.now()}`,
        recipient: contact.name,
        phone: contact.phone,
        message: 'Fast2SMS verification check delivered.',
        timestamp: formatTimeNow(),
        kind: 'test',
      },
      ...prev,
    ]);
  };

  const handleUploadDataset = (
    ds: Omit<HospitalDataset, 'id' | 'uploadedAt' | 'status'>
  ) => {
    const newId = `ds-${Date.now()}`;
    const newDataset: HospitalDataset = {
      ...ds,
      id: newId,
      uploadedAt: 'Just now',
      status: 'Training',
    };
    setDatasets((prev) => [newDataset, ...prev]);
    setTimeout(() => {
      setDatasets((prev) =>
        prev.map((item) => (item.id === newId ? { ...item, status: 'Synced' } : item))
      );
    }, 1800);
  };

  const handleToggleAccountStatus = (id: string) => {
    const cycle: Record<DirectoryAccount['status'], DirectoryAccount['status']> = {
      Active: 'Verified',
      Verified: 'Pending',
      Pending: 'Active',
      Admin: 'Admin',
    };
    setDirectoryAccounts((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, status: cycle[acc.status] } : acc))
    );
  };

  const handleOpenSos = () => {
    setSosSent(false);
    setShowSosModal(true);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSosCoords(
            `${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E`
          );
        },
        () => {},
        { timeout: 2500 }
      );
    }
  };

  const handleDispatchSos = () => {
    setSosSent(true);
    const primaryContact = contacts.find((c) => c.sosEnabled) ?? contacts[0];
    if (primaryContact) {
      setSmsLogs((prev) => [
        {
          id: `sms-${Date.now()}`,
          recipient: `${primaryContact.name} & St. Jude Dispatch`,
          phone: primaryContact.phone,
          message: `SOS GPS alert dispatched (${sosCoords}). Ambulance Unit #4 notified.`,
          timestamp: formatTimeNow(),
          kind: 'sos',
        },
        ...prev,
      ]);
    }
  };

  const handleSubmitQuickMedModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMedName.trim()) return;
    const [hStr, mStr] = modalMedTime.split(':');
    const h = parseInt(hStr || '20', 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const period: TimeOfDay = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';

    handleAddMedication({
      name: modalMedName.trim(),
      doseQuantity: modalMedQty.trim() || '1 tablet',
      timeOfDay: period,
      scheduledTime: `${h12}:${m} ${ampm}`,
      time24: modalMedTime,
      instructions: modalMedNotes.trim() || 'Take as scheduled. Local ADR check cleared.',
      smsNote: `Fast2SMS reminder queued`,
    });
    setModalMedName('');
    setModalMedQty('1 tablet');
    setModalMedNotes('');
    setShowAddMedModal(false);
  };

  if (activeSection === 'auth') {
    return (
      <RoleAuthPortal
        initialRole={activeRole}
        onAuthenticated={({ role, fullName, nodeLabel }) => {
          setActiveRole(role);
          setCustomUserName(fullName);
          setCustomNodeLabel(nodeLabel);
          if (role === 'Hospital' || role === 'Admin') {
            navigateTo('federated');
          } else if (role === 'Doctor') {
            navigateTo('doctors');
          } else {
            navigateTo('overview');
          }
        }}
        onCancelBack={() => navigateTo('overview')}
      />
    );
  }

  const meta = SECTION_META[activeSection];

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onNavigate={navigateTo}
        activeRole={activeRole}
        customUserName={customUserName}
        customNodeLabel={customNodeLabel}
        pageTitle={meta.title}
        mobileTitle={meta.mobileTitle}
        pageSubtitle={meta.subtitle}
        flBadgeText={meta.badge}
        onOpenAddMedicine={() => setShowAddMedModal(true)}
        onOpenEmergencyModal={handleOpenSos}
        onOpenAuthPortal={() => navigateTo('auth')}
      >
        {activeSection === 'overview' && (
          <OverviewDashboard
            medications={medications}
            nextAppointment={appointments[0] ?? INITIAL_APPOINTMENT}
            hospitals={hospitals}
            contacts={contacts}
            onMarkTaken={handleMarkTaken}
            onSnooze={handleSnooze}
            onNavigate={navigateTo}
          />
        )}

        {activeSection === 'medicines' && (
          <MedicinesView
            medications={medications}
            contacts={contacts}
            onMarkTaken={handleMarkTaken}
            onAddMedication={handleAddMedication}
            onUpdateMedication={handleUpdateMedication}
            onRequestRefill={handleRequestRefill}
          />
        )}

        {activeSection === 'doctors' && (
          <DoctorsView
            doctors={INITIAL_DOCTORS}
            bookedAppointments={appointments}
            onBookAppointment={handleBookAppointment}
          />
        )}

        {activeSection === 'emergency' && (
          <EmergencyView
            hospitals={hospitals}
            contacts={contacts}
            onSendTestSms={handleSendTestSms}
            onAddContact={handleAddContact}
            onNavigate={navigateTo}
          />
        )}

        {activeSection === 'federated' && (
          <FederatedPortalView
            datasets={datasets}
            accounts={directoryAccounts}
            activeRole={activeRole}
            onUploadDataset={handleUploadDataset}
            onToggleAccountStatus={handleToggleAccountStatus}
          />
        )}

        {activeSection === 'contacts' && (
          <ContactsView
            contacts={contacts}
            smsLogs={smsLogs}
            onAddContact={handleAddContact}
            onToggleContactRule={handleToggleContactRule}
            onSendTestSms={handleSendTestSms}
            onRemoveContact={handleRemoveContact}
          />
        )}
      </AppShell>

      {/* Quick Add Medicine Modal */}
      {showAddMedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-med-modal-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitQuickMedModal}
            className="w-full max-w-md rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="add-med-modal-title"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Add medicine to schedule
                </h2>
                <p className="text-body-sm text-light-on-surface-variant">
                  Saved locally on Node #104 with Fast2SMS reminder support.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMedModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">Medicine name &amp; strength</span>
              <input
                type="text"
                required
                value={modalMedName}
                onChange={(e) => setModalMedName(e.target.value)}
                placeholder="e.g. Amoxicillin 500 mg"
                className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Dose quantity</span>
                <input
                  type="text"
                  value={modalMedQty}
                  onChange={(e) => setModalMedQty(e.target.value)}
                  placeholder="1 tablet"
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Reminder time</span>
                <input
                  type="time"
                  value={modalMedTime}
                  onChange={(e) => setModalMedTime(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">Instructions (optional)</span>
              <input
                type="text"
                value={modalMedNotes}
                onChange={(e) => setModalMedNotes(e.target.value)}
                placeholder="Take after meal with water"
                className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
              />
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddMedModal(false)}
                className="min-h-[44px] px-4 py-2 rounded text-light-on-surface-variant hover:bg-light-surface-container text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-lg"
              >
                Save medicine
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Emergency SOS Modal */}
      {showSosModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest border border-light-error p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[24px] text-light-error" aria-hidden="true">
                  emergency_share
                </span>
                <h2 id="sos-modal-title" className="font-headline text-headline-sm text-light-on-surface">
                  Emergency SOS dispatch
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSosModal(false)}
                aria-label="Close SOS dialog"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="text-body-md text-light-on-surface-variant">
              Sending an emergency alert shares your live GPS coordinates and active medication list
              with Ambulance Unit #4 (St. Jude General) and your Fast2SMS trusted contacts.
            </p>

            <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">GPS Coordinates</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {sosCoords}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">Nearest ICU</span>
                <span className="text-body-sm text-light-on-surface">
                  St. Jude General (14 open · 2.4 km)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">SMS Recipients</span>
                <span className="text-body-sm text-light-on-surface">
                  {contacts.filter((c) => c.sosEnabled).map((c) => c.name).join(', ')}
                </span>
              </div>
            </div>

            {sosSent ? (
              <div
                role="status"
                className="p-3.5 rounded-md bg-success text-on-success text-body-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  check_circle
                </span>
                <span>
                  SOS alert dispatched via Fast2SMS. Ambulance Unit #4 ETA: 6 minutes.
                </span>
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSosModal(false)}
                className="min-h-[44px] px-4 py-2 rounded text-light-on-surface-variant hover:bg-light-surface-container text-label-lg"
              >
                Close
              </button>
              {!sosSent && (
                <button
                  type="button"
                  onClick={handleDispatchSos}
                  className="min-h-[44px] px-5 py-2.5 rounded bg-light-error text-light-on-error hover:opacity-90 text-label-lg"
                >
                  Confirm &amp; send SOS
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
