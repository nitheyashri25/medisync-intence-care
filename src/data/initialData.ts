import {
  AdrInteractionResult,
  Appointment,
  DirectoryAccount,
  Doctor,
  HospitalCapacity,
  HospitalDataset,
  Medication,
  TrustedContact,
  UserRole,
} from '../types';

export interface RoleProfile {
  role: UserRole;
  displayName: string;
  initials: string;
  subtitle: string;
  emailPlaceholder: string;
  emailLabel: string;
  emailHint: string;
  icon: string;
}

export const ROLE_PROFILES: Record<UserRole, RoleProfile> = {
  Patient: {
    role: 'Patient',
    displayName: 'Ananya Sharma',
    initials: 'AS',
    subtitle: 'Patient · Node #104',
    emailPlaceholder: 'ananya.sharma@node104.care',
    emailLabel: 'Patient email or node ID',
    emailHint: 'Scoped to personal medication schedule, ADR checks, and SOS alerts',
    icon: 'person',
  },
  Doctor: {
    role: 'Doctor',
    displayName: 'Dr. Priya Nair',
    initials: 'PN',
    subtitle: 'Doctor · St. Jude General',
    emailPlaceholder: 'priya.nair@stjude-general.org',
    emailLabel: 'Clinician email or license ID',
    emailHint: 'Scoped to patient consultations, Rx reviews, and ADR alert escalation',
    icon: 'stethoscope',
  },
  Hospital: {
    role: 'Hospital',
    displayName: 'St. Jude General',
    initials: 'SJ',
    subtitle: 'Hospital Role · Hub #02',
    emailPlaceholder: 'coordinator@stjude-general.org',
    emailLabel: 'Hospital email or node ID',
    emailHint: 'Scoped to Hospital Hub permissions and local dataset uploads',
    icon: 'local_hospital',
  },
  Admin: {
    role: 'Admin',
    displayName: 'Kavita Rao',
    initials: 'KR',
    subtitle: 'Admin · Hub #00',
    emailPlaceholder: 'kavita.rao@fedcare-admin.org',
    emailLabel: 'Administrator email or key ID',
    emailHint: 'Scoped to federation governance, role directory, and audit logs',
    icon: 'admin_panel_settings',
  },
};

export const INITIAL_MEDICATIONS: Medication[] = [
  {
    id: 'med-1',
    name: 'Atorvastatin 20 mg',
    doseQuantity: '1 tablet after dinner',
    timeOfDay: 'Evening',
    scheduledTime: '8:00 PM',
    time24: '20:00',
    instructions: 'Take with a full glass of water. Avoid grapefruit juice while on this prescription.',
    smsNote: 'Fast2SMS reminder at 7:45 PM',
    status: 'due',
    rxId: 'RX-2026-0842',
    prescriber: 'Dr. Priya Nair',
    tabletsRemaining: 4,
  },
  {
    id: 'med-2',
    name: 'Metformin 500 mg',
    doseQuantity: '1 tablet with lunch',
    timeOfDay: 'Afternoon',
    scheduledTime: '1:00 PM',
    time24: '13:00',
    instructions: 'Take with lunch to support steady glycemic control and reduce stomach upset.',
    smsNote: 'Logged at 1:15 PM',
    status: 'taken',
    loggedAt: '1:15 PM',
    rxId: 'RX-2026-0719',
    prescriber: 'Dr. Elena Rostova',
    tabletsRemaining: 18,
  },
  {
    id: 'med-3',
    name: 'Lisinopril 10 mg',
    doseQuantity: '1 tablet before breakfast',
    timeOfDay: 'Morning',
    scheduledTime: '8:00 AM',
    time24: '08:00',
    instructions: 'Take at the same time each morning. Monitor blood pressure weekly.',
    smsNote: 'Logged at 8:05 AM',
    status: 'taken',
    loggedAt: '8:05 AM',
    rxId: 'RX-2026-0604',
    prescriber: 'Dr. Priya Nair',
    tabletsRemaining: 22,
  },
  {
    id: 'med-4',
    name: 'Vitamin D3 1000 IU',
    doseQuantity: '1 softgel with breakfast',
    timeOfDay: 'Morning',
    scheduledTime: '8:00 AM',
    time24: '08:00',
    instructions: 'Take with morning meal for optimal fat-soluble absorption.',
    smsNote: 'Logged at 8:05 AM',
    status: 'taken',
    loggedAt: '8:05 AM',
    rxId: 'RX-2026-0511',
    prescriber: 'Dr. Priya Nair',
    tabletsRemaining: 45,
  },
];

export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Priya Nair, MD',
    specialty: 'Internal Medicine',
    hospital: 'St. Jude General Hospital',
    visitMode: 'Remote & In-clinic',
    nextSlot: 'Dec 8 at 10:30 AM',
    nextSlotFull: 'Dec 8, 2026 · 10:30 AM',
    summary: 'Reviews chronic prescriptions and federated ADR alerts.',
    credentials: '14 years experience · Board Certified Internal Medicine · Hub #02 Lead',
    languages: 'English, Hindi, Malayalam',
  },
  {
    id: 'doc-2',
    name: 'Dr. Arjun Mehta, DM',
    specialty: 'Cardiology',
    hospital: 'City Care Center',
    visitMode: 'In-clinic',
    nextSlot: 'Dec 8 at 2:00 PM',
    nextSlotFull: 'Dec 8, 2026 · 2:00 PM',
    summary: 'Specializes in hypertension and statin management.',
    credentials: '11 years experience · DM Cardiology · Lipid & BP Clinic',
    languages: 'English, Hindi, Gujarati',
  },
  {
    id: 'doc-3',
    name: 'Dr. Elena Rostova, MD',
    specialty: 'Endocrinology',
    hospital: 'Mercy Regional Clinic',
    visitMode: 'Remote video',
    nextSlot: 'Dec 9 at 11:15 AM',
    nextSlotFull: 'Dec 9, 2026 · 11:15 AM',
    summary: 'Diabetes care and Metformin dosage adjustments.',
    credentials: '9 years experience · Fellow in Clinical Endocrinology',
    languages: 'English, Russian',
  },
];

export const INITIAL_APPOINTMENT: Appointment = {
  id: 'appt-1',
  doctorId: 'doc-1',
  doctorName: 'Dr. Priya Nair',
  specialty: 'Internal Medicine',
  hospital: 'St. Jude General Hospital',
  visitFormat: 'Remote video consultation',
  dateTime: 'Dec 8 · 10:30 AM',
  reason: 'Prescription upload ready',
  createdAt: 'Dec 7, 2026',
};

export const INITIAL_HOSPITALS: HospitalCapacity[] = [
  {
    id: 'hosp-1',
    name: 'St. Jude General',
    unitTag: 'Cardiac & Trauma · Hub #02',
    icuOpen: 14,
    generalOpen: 32,
    distanceKm: 2.4,
  },
  {
    id: 'hosp-2',
    name: 'City Care Center',
    unitTag: 'Emergency & Stroke',
    icuOpen: 6,
    generalOpen: 18,
    distanceKm: 4.1,
  },
  {
    id: 'hosp-3',
    name: 'Mercy Regional Clinic',
    unitTag: 'General & Pediatrics',
    icuOpen: 9,
    generalOpen: 24,
    distanceKm: 6.8,
  },
];

export const INITIAL_CONTACTS: TrustedContact[] = [
  {
    id: 'ct-1',
    name: 'Rohan Sharma',
    relation: 'Spouse',
    priority: 'Primary',
    phone: '+1 (555) 234-8910',
    missedDoseEscalation: true,
    sosEnabled: true,
  },
  {
    id: 'ct-2',
    name: 'Meera Sharma',
    relation: 'Sister',
    priority: 'Secondary',
    phone: '+1 (555) 812-4409',
    missedDoseEscalation: true,
    sosEnabled: true,
  },
];

export const INITIAL_DATASETS: HospitalDataset[] = [
  {
    id: 'ds-1',
    filename: 'icu-beds-dec07.csv',
    category: 'Bed availability & ICU',
    department: 'ICU-North · Cardiology',
    rowsLabel: '142 rows',
    uploadedAt: '4m ago',
    status: 'Published',
  },
  {
    id: 'ds-2',
    filename: 'adherence-cohort-q4.json',
    category: 'Medication adherence',
    department: 'Outpatient Chronic Care',
    rowsLabel: '1,280 rows',
    uploadedAt: '18m ago',
    status: 'Training',
  },
  {
    id: 'ds-3',
    filename: 'rx-adr-signals.csv',
    category: 'Prescription & ADR logs',
    department: 'Clinical Pharmacology',
    rowsLabel: '640 rows',
    uploadedAt: '2h ago',
    status: 'Synced',
  },
];

export const INITIAL_DIRECTORY_ACCOUNTS: DirectoryAccount[] = [
  {
    id: 'acc-1',
    name: 'Ananya Sharma',
    subtitle: 'Patient · Node #104',
    role: 'Patient',
    permissions: 'Medicines, SOS, Contacts',
    status: 'Active',
  },
  {
    id: 'acc-2',
    name: 'Dr. Priya Nair',
    subtitle: 'Doctor · St. Jude General',
    role: 'Doctor',
    permissions: 'Visits, Rx, ADR Review',
    status: 'Verified',
  },
  {
    id: 'acc-3',
    name: 'Kavita Rao',
    subtitle: 'Admin · Hub #00',
    role: 'Admin',
    permissions: 'Config, Roles, Audit',
    status: 'Admin',
  },
];

export function evaluateLocalAdrRisk(
  candidateInput: string,
  activeMeds: Medication[]
): { alertSummary: string | null; results: AdrInteractionResult[] } {
  const candidate = candidateInput.trim();
  const normalized = candidate.toLowerCase();

  if (!normalized) {
    return {
      alertSummary: null,
      results: [],
    };
  }

  const results: AdrInteractionResult[] = [];
  const hasLisinopril = activeMeds.some((m) => m.name.toLowerCase().includes('lisinopril'));
  const hasAtorvastatin = activeMeds.some((m) => m.name.toLowerCase().includes('atorvastatin'));
  const hasMetformin = activeMeds.some((m) => m.name.toLowerCase().includes('metformin'));

  if (
    normalized.includes('ibuprofen') ||
    normalized.includes('naproxen') ||
    normalized.includes('diclofenac') ||
    normalized.includes('nsaid')
  ) {
    if (hasLisinopril) {
      results.push({
        id: 'adr-nsaid-ace',
        pairTitle: `Lisinopril 10 mg + ${candidate}`,
        severity: 'Moderate',
        probabilityPct: 68,
        explanation:
          'NSAIDs can blunt ACE-inhibitor blood-pressure lowering and increase acute kidney strain.',
      });
    }
    if (hasAtorvastatin) {
      results.push({
        id: 'adr-nsaid-statin',
        pairTitle: `Atorvastatin 20 mg + ${candidate}`,
        severity: 'Low',
        probabilityPct: 22,
        explanation:
          'Monitor for mild stomach discomfort; take with food if approved by your doctor.',
      });
    }
    return {
      alertSummary: hasLisinopril
        ? `Moderate interaction flagged: Lisinopril 10 mg + ${candidate} may reduce blood-pressure control and strain kidney function.`
        : null,
      results,
    };
  }

  if (
    normalized.includes('clarithromycin') ||
    normalized.includes('erythromycin') ||
    normalized.includes('itraconazole') ||
    normalized.includes('grapefruit')
  ) {
    if (hasAtorvastatin) {
      results.push({
        id: 'adr-cyp3a4-statin',
        pairTitle: `Atorvastatin 20 mg + ${candidate}`,
        severity: 'High',
        probabilityPct: 84,
        explanation:
          'Strong CYP3A4 inhibition significantly elevates statin serum exposure and myopathy risk.',
      });
    }
    if (hasMetformin) {
      results.push({
        id: 'adr-cyp3a4-metformin',
        pairTitle: `Metformin 500 mg + ${candidate}`,
        severity: 'Low',
        probabilityPct: 18,
        explanation:
          'Minor GI overlap possible; monitor digestive tolerance during co-administration.',
      });
    }
    return {
      alertSummary: hasAtorvastatin
        ? `High interaction flagged: Atorvastatin 20 mg + ${candidate} raises systemic statin concentration.`
        : null,
      results,
    };
  }

  if (
    normalized.includes('spironolactone') ||
    normalized.includes('potassium') ||
    normalized.includes('losartan')
  ) {
    if (hasLisinopril) {
      results.push({
        id: 'adr-k-ace',
        pairTitle: `Lisinopril 10 mg + ${candidate}`,
        severity: 'High',
        probabilityPct: 79,
        explanation:
          'Combined potassium retention increases hyperkalemia risk; lab monitoring required.',
      });
    }
    return {
      alertSummary: hasLisinopril
        ? `High interaction flagged: Lisinopril 10 mg + ${candidate} may elevate serum potassium.`
        : null,
      results,
    };
  }

  if (normalized.includes('contrast') || normalized.includes('cimetidine')) {
    if (hasMetformin) {
      results.push({
        id: 'adr-renal-metformin',
        pairTitle: `Metformin 500 mg + ${candidate}`,
        severity: 'Moderate',
        probabilityPct: 61,
        explanation:
          'Reduced renal clearance can raise metformin levels; review eGFR (78 mL/min) with clinician.',
      });
    }
    return {
      alertSummary: hasMetformin
        ? `Moderate interaction flagged: Metformin 500 mg + ${candidate} requires renal clearance review.`
        : null,
      results,
    };
  }

  // Default low/clear screening across active meds
  activeMeds.slice(0, 2).forEach((med, idx) => {
    results.push({
      id: `adr-clear-${med.id}`,
      pairTitle: `${med.name} + ${candidate}`,
      severity: 'Low',
      probabilityPct: idx === 0 ? 12 : 8,
      explanation:
        'No significant CYP or renal interaction detected on local FedADR v2.4 weights. Confirm with prescribing doctor.',
    });
  });

  return {
    alertSummary: null,
    results,
  };
}
