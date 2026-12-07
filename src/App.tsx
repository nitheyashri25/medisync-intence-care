import React, { useCallback, useState } from 'react';
import { AdminPortalViews } from './components/AdminPortalViews';
import { AppShell } from './components/AppShell';
import { ContactsView } from './components/ContactsView';
import { DoctorPortalViews } from './components/DoctorPortalViews';
import { DoctorsView } from './components/DoctorsView';
import { EmergencyView } from './components/EmergencyView';
import { HospitalPortalViews } from './components/HospitalPortalViews';
import { MedicinesView } from './components/MedicinesView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { RoleAuthPortal } from './components/RoleAuthPortal';
import {
  INITIAL_APPOINTMENT,
  INITIAL_DOCTORS,
} from './data/initialData';
import { ApiError, apiRequest, setSessionToken } from './lib/api';
import {
  AdminSection,
  AmbulanceUnit,
  Appointment,
  AuthenticatedUser,
  DirectoryAccount,
  Doctor,
  DoctorAdrReview,
  DoctorSection,
  HospitalCapacity,
  HospitalDataset,
  HospitalSection,
  HospitalWard,
  Medication,
  NavSection,
  SecurityAuditEvent,
  SmsDispatchLog,
  TimeOfDay,
  TrustedContact,
  UserRole,
} from './types';

const SECTION_META: Record<
  Exclude<NavSection, 'auth'>,
  { title: string; mobileTitle: string; subtitle: string; badge: string }
> = {
  // Patient screens
  overview: {
    title: 'Care overview',
    mobileTitle: 'Care overview',
    subtitle: 'Dec 7, 2026 · Patient medication reminders and privacy-preserving care insights',
    badge: 'Patient Node #104 · FL Round #14',
  },
  medicines: {
    title: 'Medication schedule & ADR',
    mobileTitle: 'Medicines & ADR',
    subtitle: 'Dec 7, 2026 · Daily dosage planner, SMS reminders, and local FedADR screening',
    badge: 'Patient Node #104 · FL Round #14',
  },
  doctors: {
    title: 'Doctors & appointments',
    mobileTitle: 'Doctors & visits',
    subtitle: 'Dec 7, 2026 · Browse verified specialists, book visits, and attach lab files',
    badge: 'Patient Node #104 · FL Round #14',
  },
  emergency: {
    title: 'Emergency & bed availability',
    mobileTitle: 'Emergency & beds',
    subtitle: 'Dec 7, 2026 · Live ICU capacity, ambulance tracking, and Fast2SMS SOS dispatch',
    badge: 'Patient Node #104 · GPS Ready',
  },
  contacts: {
    title: 'Trusted contacts & SMS',
    mobileTitle: 'Trusted contacts',
    subtitle: 'Dec 7, 2026 · Care circle alerts, missed-dose escalation, and Fast2SMS logs',
    badge: 'Patient Node #104 · Fast2SMS',
  },

  // Doctor screens
  doc_queue: {
    title: 'Doctor clinical queue',
    mobileTitle: 'Clinical queue',
    subtitle: 'Dec 7, 2026 · Scheduled patient consultations, attached labs, and visit notes',
    badge: 'Doctor Scope · St. Jude General',
  },
  doc_adr: {
    title: 'Patient ADR reviews',
    mobileTitle: 'ADR reviews',
    subtitle: 'Dec 7, 2026 · Clinician sign-off on federated drug-interaction alerts',
    badge: 'Doctor Scope · FedADR v2.4',
  },
  doc_rx: {
    title: 'Prescription orders & refills',
    mobileTitle: 'Rx orders',
    subtitle: 'Dec 7, 2026 · Active patient regimens and renewal approvals',
    badge: 'Doctor Scope · Verified Rx',
  },
  doc_emergency: {
    title: 'Network ICU triage',
    mobileTitle: 'ICU triage',
    subtitle: 'Dec 7, 2026 · Read-only regional bed capacity and ALS ambulance ETAs',
    badge: 'Doctor Scope · Read-Only',
  },

  // Hospital screens
  hosp_uploads: {
    title: 'Hospital data upload',
    mobileTitle: 'Hospital upload',
    subtitle: 'Dec 7, 2026 · CSV/FHIR dataset ingestion, schema checks, and local FL training',
    badge: 'Hospital Hub #02 · FL Round #15',
  },
  hosp_wards: {
    title: 'Ward & ICU bed capacity',
    mobileTitle: 'Ward capacity',
    subtitle: 'Dec 7, 2026 · Real-time ICU and general bed telemetry for St. Jude General',
    badge: 'Hospital Hub #02 · Live Beds',
  },
  hosp_dispatch: {
    title: 'Ambulance fleet dispatch',
    mobileTitle: 'Fleet dispatch',
    subtitle: 'Dec 7, 2026 · Manage ALS response units, sectors, and standby status',
    badge: 'Hospital Hub #02 · Dispatch',
  },

  // Admin screens
  admin_governance: {
    title: 'Federation governance',
    mobileTitle: 'Governance',
    subtitle: 'Dec 7, 2026 · Network health, differential privacy budget, and system safeguards',
    badge: 'Admin Hub #00 · FL Round #15',
  },
  admin_directory: {
    title: 'Role & access directory',
    mobileTitle: 'Role directory',
    subtitle: 'Dec 7, 2026 · Manage account permissions, verification, and suspension controls',
    badge: 'Admin Hub #00 · Strict RBAC',
  },
  admin_audit: {
    title: 'Security & RBAC audit log',
    mobileTitle: 'Audit log',
    subtitle: 'Dec 7, 2026 · Immutable log of logins, blocked requests, and clinical mutations',
    badge: 'Admin Hub #00 · Audit Active',
  },
};

const ROLE_DEFAULT_SECTION: Record<UserRole, Exclude<NavSection, 'auth'>> = {
  Patient: 'overview',
  Doctor: 'doc_queue',
  Hospital: 'hosp_uploads',
  Admin: 'admin_governance',
};

const ROLE_ALLOWED_SECTIONS: Record<UserRole, Exclude<NavSection, 'auth'>[]> = {
  Patient: ['overview', 'medicines', 'doctors', 'emergency', 'contacts'],
  Doctor: ['doc_queue', 'doc_adr', 'doc_rx', 'doc_emergency'],
  Hospital: ['hosp_uploads', 'hosp_wards', 'hosp_dispatch'],
  Admin: ['admin_governance', 'admin_directory', 'admin_audit'],
};

export default function App() {
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [preferredRole, setPreferredRole] = useState<UserRole>('Patient');
  const [activeSection, setActiveSection] = useState<NavSection>('auth');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  // Patient state
  const [medications, setMedications] = useState<Medication[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([INITIAL_APPOINTMENT]);
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [hospitals, setHospitals] = useState<HospitalCapacity[]>([]);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsDispatchLog[]>([]);

  // Doctor state
  const [doctorAdrReviews, setDoctorAdrReviews] = useState<DoctorAdrReview[]>([]);
  const [ambulances, setAmbulances] = useState<AmbulanceUnit[]>([]);

  // Hospital state
  const [datasets, setDatasets] = useState<HospitalDataset[]>([]);
  const [wards, setWards] = useState<HospitalWard[]>([]);

  // Admin state
  const [adminMetrics, setAdminMetrics] = useState({
    icuOccupancyPct: 76,
    occupiedBeds: 49,
    totalBeds: 64,
    avgAmbulanceEta: '6.4 min',
    activeUnits: 8,
    smsDeliveryPct: '99.4%',
    alertsSent: 1420,
    flRound: 15,
    privacyBudget: 'ε = 1.20',
  });
  const [directoryAccounts, setDirectoryAccounts] = useState<DirectoryAccount[]>([]);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditEvent[]>([]);

  // Global Patient Modals
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [modalMedName, setModalMedName] = useState('');
  const [modalMedQty, setModalMedQty] = useState('1 tablet');
  const [modalMedTime, setModalMedTime] = useState('20:00');
  const [modalMedNotes, setModalMedNotes] = useState('');

  const [showSosModal, setShowSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sosCoords, setSosCoords] = useState('12.9716° N, 77.5946° E');

  const loadRoleWorkspace = useCallback(async (role: UserRole) => {
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      if (role === 'Patient') {
        const data = await apiRequest<{
          medications: Medication[];
          appointments: Appointment[];
          hospitals: HospitalCapacity[];
          doctors: Doctor[];
          contacts: TrustedContact[];
          smsLogs: SmsDispatchLog[];
        }>('/api/patient/workspace');
        setMedications(data.medications);
        setAppointments(data.appointments);
        setHospitals(data.hospitals);
        setDoctors(data.doctors);
        setContacts(data.contacts);
        setSmsLogs(data.smsLogs);
      } else if (role === 'Doctor') {
        const data = await apiRequest<{
          appointments: Appointment[];
          adrReviews: DoctorAdrReview[];
          prescriptions: Medication[];
          hospitals: HospitalCapacity[];
          ambulances: AmbulanceUnit[];
        }>('/api/doctor/workspace');
        setAppointments(data.appointments);
        setDoctorAdrReviews(data.adrReviews);
        setMedications(data.prescriptions);
        setHospitals(data.hospitals);
        setAmbulances(data.ambulances);
      } else if (role === 'Hospital') {
        const data = await apiRequest<{
          datasets: HospitalDataset[];
          wards: HospitalWard[];
          ambulances: AmbulanceUnit[];
          hospitals: HospitalCapacity[];
        }>('/api/hospital/workspace');
        setDatasets(data.datasets);
        setWards(data.wards);
        setAmbulances(data.ambulances);
        setHospitals(data.hospitals);
      } else if (role === 'Admin') {
        const data = await apiRequest<{
          metrics: typeof adminMetrics;
          accounts: DirectoryAccount[];
          wards: HospitalWard[];
          auditLogs: SecurityAuditEvent[];
        }>('/api/admin/workspace');
        setAdminMetrics(data.metrics);
        setDirectoryAccounts(data.accounts);
        setWards(data.wards);
        setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setSessionToken(null);
        setAuthUser(null);
        setActiveSection('auth');
      }
      setWorkspaceError(err instanceof Error ? err.message : 'Failed to load workspace.');
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const handleAuthenticated = async ({
    token,
    user,
  }: {
    token: string;
    user: AuthenticatedUser;
  }) => {
    setSessionToken(token);
    setAuthUser(user);
    setPreferredRole(user.role);
    setActiveSection(ROLE_DEFAULT_SECTION[user.role]);
    await loadRoleWorkspace(user.role);
  };

  const handleSignOut = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore if already expired
    }
    setSessionToken(null);
    setAuthUser(null);
    setActiveSection('auth');
  };

  const handleNavigate = (section: NavSection) => {
    if (!authUser || section === 'auth') {
      setActiveSection('auth');
      return;
    }
    if (!ROLE_ALLOWED_SECTIONS[authUser.role].includes(section)) {
      return;
    }
    setActiveSection(section);
  };

  // Patient Mutation Handlers (server-backed)
  const handleMarkTaken = async (id: string) => {
    const res = await apiRequest<{ medication: Medication }>(
      `/api/patient/medications/${id}`,
      { method: 'PATCH', body: JSON.stringify({ action: 'mark_taken' }) }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.medication : m)));
  };

  const handleSnooze = async (id: string) => {
    const res = await apiRequest<{ medication: Medication }>(
      `/api/patient/medications/${id}`,
      { method: 'PATCH', body: JSON.stringify({ action: 'snooze' }) }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.medication : m)));
  };

  const handleAddMedication = async (
    med: Omit<Medication, 'id' | 'rxId' | 'status' | 'prescriber' | 'tabletsRemaining'>
  ) => {
    const res = await apiRequest<{ medication: Medication }>('/api/patient/medications', {
      method: 'POST',
      body: JSON.stringify(med),
    });
    setMedications((prev) => [res.medication, ...prev]);
  };

  const handleUpdateMedication = async (id: string, updates: Partial<Medication>) => {
    const res = await apiRequest<{ medication: Medication }>(
      `/api/patient/medications/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'edit',
          doseQuantity: updates.doseQuantity,
          instructions: updates.instructions,
        }),
      }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.medication : m)));
  };

  const handleRequestRefill = async (id: string) => {
    const res = await apiRequest<{ medication: Medication }>(
      `/api/patient/medications/${id}`,
      { method: 'PATCH', body: JSON.stringify({ action: 'request_refill' }) }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.medication : m)));
  };

  const handleBookAppointment = async (appt: Omit<Appointment, 'id' | 'createdAt'>) => {
    const res = await apiRequest<{ appointment: Appointment }>('/api/patient/appointments', {
      method: 'POST',
      body: JSON.stringify(appt),
    });
    setAppointments((prev) => [res.appointment, ...prev]);
  };

  const handleAddContact = async (contact: Omit<TrustedContact, 'id'>) => {
    const res = await apiRequest<{ contact: TrustedContact }>('/api/patient/contacts', {
      method: 'POST',
      body: JSON.stringify(contact),
    });
    setContacts((prev) => [...prev, res.contact]);
  };

  const handleToggleContactRule = async (
    id: string,
    field: 'missedDoseEscalation' | 'sosEnabled'
  ) => {
    const res = await apiRequest<{ contact: TrustedContact }>(
      `/api/patient/contacts/${id}`,
      { method: 'PATCH', body: JSON.stringify({ field }) }
    );
    setContacts((prev) => prev.map((c) => (c.id === id ? res.contact : c)));
  };

  const handleRemoveContact = async (id: string) => {
    await apiRequest(`/api/patient/contacts/${id}`, { method: 'DELETE' });
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSendTestSms = async (contact: TrustedContact) => {
    const res = await apiRequest<{ log: SmsDispatchLog }>('/api/patient/sms-test', {
      method: 'POST',
      body: JSON.stringify({ contactId: contact.id }),
    });
    setSmsLogs((prev) => [res.log, ...prev]);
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

  const handleDispatchSos = async () => {
    const res = await apiRequest<{ log: SmsDispatchLog }>('/api/patient/sos', {
      method: 'POST',
      body: JSON.stringify({ coords: sosCoords }),
    });
    setSosSent(true);
    setSmsLogs((prev) => [res.log, ...prev]);
  };

  const handleSubmitQuickMedModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMedName.trim()) return;
    const [hStr, mStr] = modalMedTime.split(':');
    const h = parseInt(hStr || '20', 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const period: TimeOfDay = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';

    await handleAddMedication({
      name: modalMedName.trim(),
      doseQuantity: modalMedQty.trim() || '1 tablet',
      timeOfDay: period,
      scheduledTime: `${h12}:${m} ${ampm}`,
      time24: modalMedTime,
      instructions: modalMedNotes.trim() || 'Take as scheduled. Local ADR check cleared.',
      smsNote: 'Fast2SMS reminder queued',
    });
    setModalMedName('');
    setModalMedQty('1 tablet');
    setModalMedNotes('');
    setShowAddMedModal(false);
  };

  // Doctor Mutation Handlers
  const handleDoctorUpdateAppointment = async (
    id: string,
    status: 'Scheduled' | 'In Review' | 'Completed',
    clinicianNote?: string
  ) => {
    const res = await apiRequest<{ appointment: Appointment }>(
      `/api/doctor/appointments/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status, clinicianNote }) }
    );
    setAppointments((prev) => prev.map((a) => (a.id === id ? res.appointment : a)));
  };

  const handleDoctorUpdateAdr = async (
    id: string,
    decision: 'Approved' | 'Hold Rx' | 'Dose Adjusted',
    clinicianNote?: string
  ) => {
    const res = await apiRequest<{ review: DoctorAdrReview }>(
      `/api/doctor/adr-reviews/${id}`,
      { method: 'PATCH', body: JSON.stringify({ decision, clinicianNote }) }
    );
    setDoctorAdrReviews((prev) => prev.map((r) => (r.id === id ? res.review : r)));
  };

  const handleDoctorApproveRefill = async (id: string) => {
    const res = await apiRequest<{ prescription: Medication }>(
      `/api/doctor/prescriptions/${id}`,
      { method: 'PATCH', body: JSON.stringify({ action: 'approve_refill' }) }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.prescription : m)));
  };

  const handleDoctorUpdateRx = async (
    id: string,
    doseQuantity: string,
    instructions: string
  ) => {
    const res = await apiRequest<{ prescription: Medication }>(
      `/api/doctor/prescriptions/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action: 'update_instructions', doseQuantity, instructions }),
      }
    );
    setMedications((prev) => prev.map((m) => (m.id === id ? res.prescription : m)));
  };

  // Hospital Mutation Handlers
  const handleHospitalUploadDataset = async (payload: {
    filename: string;
    category: string;
    department: string;
    rowsLabel: string;
  }) => {
    const res = await apiRequest<{ dataset: HospitalDataset }>('/api/hospital/datasets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setDatasets((prev) => [res.dataset, ...prev]);
    setTimeout(() => {
      setDatasets((prev) =>
        prev.map((d) => (d.id === res.dataset.id ? { ...d, status: 'Synced' } : d))
      );
    }, 1900);
  };

  const handleHospitalAdjustWard = async (id: string, delta: number) => {
    const res = await apiRequest<{ ward: HospitalWard; hospitals: HospitalCapacity[] }>(
      `/api/hospital/wards/${id}`,
      { method: 'PATCH', body: JSON.stringify({ delta }) }
    );
    setWards((prev) => prev.map((w) => (w.id === id ? res.ward : w)));
    setHospitals(res.hospitals);
  };

  const handleHospitalUpdateAmbulance = async (
    id: string,
    status: 'Standby' | 'En Route' | 'On Scene',
    sector?: string
  ) => {
    const res = await apiRequest<{ ambulance: AmbulanceUnit }>(
      `/api/hospital/ambulances/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status, sector }) }
    );
    setAmbulances((prev) => prev.map((a) => (a.id === id ? res.ambulance : a)));
  };

  // Admin Mutation Handlers
  const handleAdminUpdateAccount = async (
    id: string,
    status: DirectoryAccount['status']
  ) => {
    const res = await apiRequest<{ account: DirectoryAccount; auditLogs: SecurityAuditEvent[] }>(
      `/api/admin/accounts/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
    setDirectoryAccounts((prev) => prev.map((a) => (a.id === id ? res.account : a)));
    setAuditLogs(res.auditLogs);
  };

  // Unauthenticated gate: always show Role-Based Auth Portal
  if (!authUser || activeSection === 'auth') {
    return (
      <RoleAuthPortal
        initialRole={preferredRole}
        canReturnToWorkspace={Boolean(authUser)}
        onAuthenticated={handleAuthenticated}
        onCancelBack={() => {
          if (authUser) setActiveSection(ROLE_DEFAULT_SECTION[authUser.role]);
        }}
      />
    );
  }

  const currentSection = ROLE_ALLOWED_SECTIONS[authUser.role].includes(activeSection)
    ? activeSection
    : ROLE_DEFAULT_SECTION[authUser.role];

  const meta = SECTION_META[currentSection];

  return (
    <>
      <AppShell
        activeSection={currentSection}
        onNavigate={handleNavigate}
        user={authUser}
        pageTitle={meta.title}
        mobileTitle={meta.mobileTitle}
        pageSubtitle={meta.subtitle}
        flBadgeText={meta.badge}
        onOpenAddMedicine={authUser.role === 'Patient' ? () => setShowAddMedModal(true) : undefined}
        onOpenEmergencyModal={authUser.role === 'Patient' ? handleOpenSos : undefined}
        onSignOut={handleSignOut}
      >
        {workspaceError && (
          <div
            role="alert"
            className="p-4 rounded-md bg-light-error-container text-light-on-error-container border border-light-error text-body-md"
          >
            {workspaceError}
          </div>
        )}

        {workspaceLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-36 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Dedicated Patient Portal Screens */}
            {authUser.role === 'Patient' && (
              <>
                {currentSection === 'overview' && (
                  <OverviewDashboard
                    medications={medications}
                    nextAppointment={appointments[0] ?? INITIAL_APPOINTMENT}
                    hospitals={hospitals}
                    contacts={contacts}
                    onMarkTaken={handleMarkTaken}
                    onSnooze={handleSnooze}
                    onNavigate={handleNavigate}
                  />
                )}
                {currentSection === 'medicines' && (
                  <MedicinesView
                    medications={medications}
                    contacts={contacts}
                    onMarkTaken={handleMarkTaken}
                    onAddMedication={handleAddMedication}
                    onUpdateMedication={handleUpdateMedication}
                    onRequestRefill={handleRequestRefill}
                  />
                )}
                {currentSection === 'doctors' && (
                  <DoctorsView
                    doctors={doctors}
                    bookedAppointments={appointments}
                    onBookAppointment={handleBookAppointment}
                  />
                )}
                {currentSection === 'emergency' && (
                  <EmergencyView
                    hospitals={hospitals}
                    contacts={contacts}
                    onSendTestSms={handleSendTestSms}
                    onAddContact={handleAddContact}
                    onNavigate={handleNavigate}
                  />
                )}
                {currentSection === 'contacts' && (
                  <ContactsView
                    contacts={contacts}
                    smsLogs={smsLogs}
                    onAddContact={handleAddContact}
                    onToggleContactRule={handleToggleContactRule}
                    onSendTestSms={handleSendTestSms}
                    onRemoveContact={handleRemoveContact}
                  />
                )}
              </>
            )}

            {/* Dedicated Doctor Portal Screens */}
            {authUser.role === 'Doctor' && (
              <DoctorPortalViews
                section={currentSection as DoctorSection}
                appointments={appointments}
                adrReviews={doctorAdrReviews}
                prescriptions={medications}
                hospitals={hospitals}
                ambulances={ambulances}
                onUpdateAppointmentStatus={handleDoctorUpdateAppointment}
                onUpdateAdrDecision={handleDoctorUpdateAdr}
                onApproveRefill={handleDoctorApproveRefill}
                onUpdatePrescription={handleDoctorUpdateRx}
              />
            )}

            {/* Dedicated Hospital Portal Screens */}
            {authUser.role === 'Hospital' && (
              <HospitalPortalViews
                section={currentSection as HospitalSection}
                datasets={datasets}
                wards={wards}
                ambulances={ambulances}
                hospitals={hospitals}
                onUploadDataset={handleHospitalUploadDataset}
                onAdjustWard={handleHospitalAdjustWard}
                onUpdateAmbulance={handleHospitalUpdateAmbulance}
              />
            )}

            {/* Dedicated Admin Portal Screens */}
            {authUser.role === 'Admin' && (
              <AdminPortalViews
                section={currentSection as AdminSection}
                metrics={adminMetrics}
                accounts={directoryAccounts}
                wards={wards}
                auditLogs={auditLogs}
                onUpdateAccountStatus={handleAdminUpdateAccount}
              />
            )}
          </>
        )}
      </AppShell>

      {/* Patient-Only Quick Add Medicine Modal */}
      {authUser.role === 'Patient' && showAddMedModal && (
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

      {/* Patient-Only Emergency SOS Modal */}
      {authUser.role === 'Patient' && showSosModal && (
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
                  St. Jude General ({hospitals[0]?.icuOpen ?? 14} open · 2.4 km)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">SMS Recipients</span>
                <span className="text-body-sm text-light-on-surface">
                  {contacts.filter((c) => c.sosEnabled).map((c) => c.name).join(', ')}
                </span>
              </div>
            </div>

            {sosSent && (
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
            )}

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
