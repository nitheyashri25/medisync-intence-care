export type UserRole = 'Patient' | 'Doctor' | 'Hospital' | 'Admin';

export type PatientSection =
  | 'overview'
  | 'medicines'
  | 'doctors'
  | 'emergency'
  | 'contacts';

export type DoctorSection =
  | 'doc_queue'
  | 'doc_adr'
  | 'doc_rx'
  | 'doc_emergency';

export type HospitalSection =
  | 'hosp_uploads'
  | 'hosp_wards'
  | 'hosp_dispatch';

export type AdminSection =
  | 'admin_governance'
  | 'admin_directory'
  | 'admin_audit';

export type NavSection =
  | PatientSection
  | DoctorSection
  | HospitalSection
  | AdminSection
  | 'auth';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export type DoseStatus = 'due' | 'snoozed' | 'taken';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  email: string;
  displayName: string;
  nodeLabel: string;
}

export interface BootstrapStatus {
  claimedRoles: Record<UserRole, boolean>;
  envAdminConfigured: boolean;
}

export interface Medication {
  id: string;
  name: string;
  doseQuantity: string;
  timeOfDay: TimeOfDay;
  scheduledTime: string;
  time24: string;
  instructions: string;
  smsNote: string;
  status: DoseStatus;
  loggedAt?: string;
  snoozedUntil?: string;
  rxId: string;
  prescriber: string;
  tabletsRemaining: number;
  refillRequested?: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: 'Internal Medicine' | 'Cardiology' | 'Endocrinology';
  hospital: string;
  visitMode: 'Remote & In-clinic' | 'In-clinic' | 'Remote video';
  nextSlot: string;
  nextSlotFull: string;
  summary: string;
  credentials: string;
  languages: string;
}

export interface Appointment {
  id: string;
  patientName?: string;
  patientNode?: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  visitFormat: string;
  dateTime: string;
  reason: string;
  attachmentName?: string;
  status?: 'Scheduled' | 'In Review' | 'Completed';
  clinicianNote?: string;
  createdAt: string;
}

export interface DoctorAdrReview {
  id: string;
  patientName: string;
  patientNode: string;
  pairTitle: string;
  severity: 'High' | 'Moderate' | 'Low';
  probabilityPct: number;
  egfr: string;
  recommendation: string;
  decision: 'Pending' | 'Approved' | 'Hold Rx' | 'Dose Adjusted';
  clinicianNote: string;
}

export interface HospitalCapacity {
  id: string;
  name: string;
  unitTag: string;
  icuOpen: number;
  generalOpen: number;
  distanceKm: number;
}

export interface HospitalWard {
  id: string;
  name: string;
  totalBeds: number;
  occupiedBeds: number;
  unitType: 'ICU' | 'General';
}

export interface AmbulanceUnit {
  id: string;
  unitName: string;
  level: string;
  sector: string;
  etaMinutes: number;
  status: 'Standby' | 'En Route' | 'On Scene';
}

export interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  priority: 'Primary' | 'Secondary';
  phone: string;
  missedDoseEscalation: boolean;
  sosEnabled: boolean;
}

export interface HospitalDataset {
  id: string;
  filename: string;
  category: string;
  department: string;
  rowsLabel: string;
  uploadedAt: string;
  status: 'Published' | 'Training' | 'Synced';
}

export interface DirectoryAccount {
  id: string;
  name: string;
  subtitle: string;
  role: UserRole;
  permissions: string;
  status: 'Active' | 'Verified' | 'Admin' | 'Pending' | 'Suspended';
}

export interface SecurityAuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole | 'Anonymous';
  action: string;
  resource: string;
  outcome: 'Allowed' | 'Blocked' | 'AuthFailed';
  detail: string;
}

export interface AdrInteractionResult {
  id: string;
  pairTitle: string;
  severity: 'High' | 'Moderate' | 'Low' | 'None';
  probabilityPct: number;
  explanation: string;
}

export interface SmsDispatchLog {
  id: string;
  recipient: string;
  phone: string;
  message: string;
  timestamp: string;
  kind: 'test' | 'sos' | 'reminder' | 'booking';
}
