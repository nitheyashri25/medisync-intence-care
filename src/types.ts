export type UserRole = 'Patient' | 'Doctor' | 'Hospital' | 'Admin';

export type NavSection =
  | 'overview'
  | 'medicines'
  | 'doctors'
  | 'emergency'
  | 'federated'
  | 'contacts'
  | 'auth';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening';

export type DoseStatus = 'due' | 'snoozed' | 'taken';

export interface Medication {
  id: string;
  name: string;
  doseQuantity: string;
  timeOfDay: TimeOfDay;
  scheduledTime: string; // e.g., "8:00 PM"
  time24: string; // e.g., "20:00"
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
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  visitFormat: string;
  dateTime: string;
  reason: string;
  attachmentName?: string;
  createdAt: string;
}

export interface HospitalCapacity {
  id: string;
  name: string;
  unitTag: string;
  icuOpen: number;
  generalOpen: number;
  distanceKm: number;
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
  status: 'Active' | 'Verified' | 'Admin' | 'Pending';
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
