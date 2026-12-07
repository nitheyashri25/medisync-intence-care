import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';

dotenv.config();

type UserRole = 'Patient' | 'Doctor' | 'Hospital' | 'Admin';

interface StoredUser {
  id: string;
  role: UserRole;
  email: string;
  displayName: string;
  nodeLabel: string;
  passwordHash: string;
  status: 'Active' | 'Verified' | 'Admin' | 'Pending' | 'Suspended';
  permissions: string;
}

interface AuthClaims {
  jti: string;
  sub: string;
  role: UserRole;
  email: string;
  name: string;
  nodeLabel: string;
  iat: number;
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: AuthClaims;
}

interface SecurityAuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole | 'Anonymous';
  action: string;
  resource: string;
  outcome: 'Allowed' | 'Blocked' | 'AuthFailed';
  detail: string;
}

const VALID_ROLES: UserRole[] = ['Patient', 'Doctor', 'Hospital', 'Admin'];
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (process.env.VERCEL
    ? (() => {
        throw new Error('SESSION_SECRET must be configured in the Vercel environment.');
      })()
    : crypto.randomBytes(32).toString('hex'));
const TOKEN_TTL_SECONDS = 60 * 60 * 2; // 2 hours

// Rate limiting store: key -> { count, resetAt }
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 12;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

function signSessionToken(user: StoredUser): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: AuthClaims = {
    jti: crypto.randomUUID(),
    sub: user.id,
    role: user.role,
    email: user.email,
    name: user.displayName,
    nodeLabel: user.nodeLabel,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const payload = base64UrlEncode(JSON.stringify(claims));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest()
  );
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): AuthClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(payload).toString('utf8')) as AuthClaims;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) return null;
    if (!VALID_ROLES.includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeText(val: unknown, maxLen = 180): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 140;
}

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// ============================================================================
// In-Memory Server-Authoritative Clinical & Security Store
// ============================================================================
const usersById = new Map<string, StoredUser>();
const revokedTokenIds = new Set<string>();
const claimedRoles: Record<UserRole, boolean> = {
  Patient: false,
  Doctor: false,
  Hospital: false,
  Admin: false,
};

const auditLogs: SecurityAuditEvent[] = [
  {
    id: 'aud-init',
    timestamp: formatNow(),
    actor: 'Federation Core',
    role: 'Admin',
    action: 'BOOT_SECURITY_POLICY',
    resource: 'RBAC / Scrypt / Bearer',
    outcome: 'Allowed',
    detail: 'Server initialized with scrypt password hashing and role-scoped API enforcement.',
  },
];

function recordAudit(event: Omit<SecurityAuditEvent, 'id' | 'timestamp'>) {
  auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: formatNow(),
    ...event,
  });
  if (auditLogs.length > 100) {
    auditLogs.length = 100;
  }
}

// Clinical Domain State (server-authoritative)
interface ServerMedication {
  id: string;
  name: string;
  doseQuantity: string;
  timeOfDay: 'Morning' | 'Afternoon' | 'Evening';
  scheduledTime: string;
  time24: string;
  instructions: string;
  smsNote: string;
  status: 'due' | 'taken' | 'snoozed';
  loggedAt?: string;
  snoozedUntil?: string;
  rxId: string;
  prescriber: string;
  tabletsRemaining: number;
  refillRequested: boolean;
}

const medications: ServerMedication[] = [
  {
    id: 'med-1',
    name: 'Atorvastatin 20 mg',
    doseQuantity: '1 tablet after dinner',
    timeOfDay: 'Evening',
    scheduledTime: '8:00 PM',
    time24: '20:00',
    instructions:
      'Take with a full glass of water. Avoid grapefruit juice while on this prescription.',
    smsNote: 'Fast2SMS reminder at 7:45 PM',
    status: 'due',
    rxId: 'RX-2026-0842',
    prescriber: 'Dr. Priya Nair',
    tabletsRemaining: 4,
    refillRequested: false,
  },
  {
    id: 'med-2',
    name: 'Metformin 500 mg',
    doseQuantity: '1 tablet with lunch',
    timeOfDay: 'Afternoon',
    scheduledTime: '1:00 PM',
    time24: '13:00',
    instructions:
      'Take with lunch to support steady glycemic control and reduce stomach upset.',
    smsNote: 'Logged at 1:15 PM',
    status: 'taken',
    loggedAt: '1:15 PM',
    rxId: 'RX-2026-0719',
    prescriber: 'Dr. Elena Rostova',
    tabletsRemaining: 18,
    refillRequested: false,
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
    refillRequested: false,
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
    refillRequested: false,
  },
];

const doctors = [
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

const appointments = [
  {
    id: 'appt-1',
    patientName: 'Ananya Sharma',
    patientNode: 'Node #104',
    doctorId: 'doc-1',
    doctorName: 'Dr. Priya Nair',
    specialty: 'Internal Medicine',
    hospital: 'St. Jude General Hospital',
    visitFormat: 'Remote video consultation',
    dateTime: 'Dec 8 · 10:30 AM',
    reason: 'Review Lisinopril + pain relief options',
    attachmentName: 'cmp-labs-dec05.pdf',
    status: 'Scheduled' as 'Scheduled' | 'In Review' | 'Completed',
    clinicianNote: '',
    createdAt: 'Dec 7, 2026',
  },
];

const doctorAdrReviews = [
  {
    id: 'rev-1',
    patientName: 'Ananya Sharma',
    patientNode: 'Node #104',
    pairTitle: 'Lisinopril 10 mg + Ibuprofen 400 mg',
    severity: 'Moderate' as 'High' | 'Moderate' | 'Low',
    probabilityPct: 68,
    egfr: '78 mL/min',
    recommendation:
      'NSAIDs can blunt ACE-inhibitor blood-pressure lowering and increase acute kidney strain.',
    decision: 'Pending' as 'Pending' | 'Approved' | 'Hold Rx' | 'Dose Adjusted',
    clinicianNote: '',
  },
  {
    id: 'rev-2',
    patientName: 'Ananya Sharma',
    patientNode: 'Node #104',
    pairTitle: 'Atorvastatin 20 mg + Ibuprofen 400 mg',
    severity: 'Low' as 'High' | 'Moderate' | 'Low',
    probabilityPct: 22,
    egfr: '78 mL/min',
    recommendation:
      'Monitor for mild stomach discomfort; consider acetaminophen alternative if approved.',
    decision: 'Pending' as 'Pending' | 'Approved' | 'Hold Rx' | 'Dose Adjusted',
    clinicianNote: '',
  },
];

const hospitals = [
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

const hospitalWards = [
  { id: 'ward-1', name: 'ICU-North', totalBeds: 22, occupiedBeds: 18, unitType: 'ICU' },
  { id: 'ward-2', name: 'Cardiology', totalBeds: 20, occupiedBeds: 15, unitType: 'ICU' },
  { id: 'ward-3', name: 'General Medical', totalBeds: 48, occupiedBeds: 29, unitType: 'General' },
];

const ambulances = [
  {
    id: 'amb-4',
    unitName: 'Ambulance Unit #4',
    level: 'ALS · St. Jude Dispatch',
    sector: 'Oak Ave & 14th St',
    etaMinutes: 6,
    status: 'Standby' as 'Standby' | 'En Route' | 'On Scene',
  },
  {
    id: 'amb-7',
    unitName: 'Ambulance Unit #7',
    level: 'BLS · North Hub',
    sector: 'Parkview & 3rd Ave',
    etaMinutes: 9,
    status: 'En Route' as 'Standby' | 'En Route' | 'On Scene',
  },
];

const contacts = [
  {
    id: 'ct-1',
    name: 'Rohan Sharma',
    relation: 'Spouse',
    priority: 'Primary' as 'Primary' | 'Secondary',
    phone: '+1 (555) 234-8910',
    missedDoseEscalation: true,
    sosEnabled: true,
  },
  {
    id: 'ct-2',
    name: 'Meera Sharma',
    relation: 'Sister',
    priority: 'Secondary' as 'Primary' | 'Secondary',
    phone: '+1 (555) 812-4409',
    missedDoseEscalation: true,
    sosEnabled: true,
  },
];

const datasets = [
  {
    id: 'ds-1',
    filename: 'icu-beds-dec07.csv',
    category: 'Bed availability & ICU',
    department: 'ICU-North · Cardiology',
    rowsLabel: '142 rows',
    uploadedAt: '4m ago',
    status: 'Published' as 'Published' | 'Training' | 'Synced',
  },
  {
    id: 'ds-2',
    filename: 'adherence-cohort-q4.json',
    category: 'Medication adherence',
    department: 'Outpatient Chronic Care',
    rowsLabel: '1,280 rows',
    uploadedAt: '18m ago',
    status: 'Training' as 'Published' | 'Training' | 'Synced',
  },
  {
    id: 'ds-3',
    filename: 'rx-adr-signals.csv',
    category: 'Prescription & ADR logs',
    department: 'Clinical Pharmacology',
    rowsLabel: '640 rows',
    uploadedAt: '2h ago',
    status: 'Synced' as 'Published' | 'Training' | 'Synced',
  },
];

const smsLogs = [
  {
    id: 'sms-1',
    recipient: 'Rohan Sharma',
    phone: '+1 (555) 234-8910',
    message: 'Queued 7:45 PM reminder for Atorvastatin 20 mg.',
    timestamp: '7:45 PM',
    kind: 'reminder',
  },
];

const directoryAccounts: {
  id: string;
  userId?: string;
  name: string;
  subtitle: string;
  role: UserRole;
  permissions: string;
  status: 'Active' | 'Verified' | 'Admin' | 'Pending' | 'Suspended';
}[] = [
  {
    id: 'dir-1',
    name: 'Ananya Sharma',
    subtitle: 'Patient · Node #104',
    role: 'Patient',
    permissions: 'Medicines, SOS, Contacts',
    status: 'Active',
  },
  {
    id: 'dir-2',
    name: 'Dr. Priya Nair',
    subtitle: 'Doctor · St. Jude General',
    role: 'Doctor',
    permissions: 'Visits, Rx, ADR Review',
    status: 'Verified',
  },
  {
    id: 'dir-3',
    name: 'St. Jude General',
    subtitle: 'Hospital Role · Hub #02',
    role: 'Hospital',
    permissions: 'Datasets, Wards, Dispatch',
    status: 'Verified',
  },
  {
    id: 'dir-4',
    name: 'Kavita Rao',
    subtitle: 'Admin · Hub #00',
    role: 'Admin',
    permissions: 'Governance, Roles, Audit',
    status: 'Admin',
  },
];

function evaluateAdrServer(candidateInput: string) {
  const candidate = sanitizeText(candidateInput, 80);
  const normalized = candidate.toLowerCase();
  if (!normalized) return { alertSummary: null, results: [] };

  const results: {
    id: string;
    pairTitle: string;
    severity: 'High' | 'Moderate' | 'Low' | 'None';
    probabilityPct: number;
    explanation: string;
  }[] = [];

  const hasLisinopril = medications.some((m) => m.name.toLowerCase().includes('lisinopril'));
  const hasAtorvastatin = medications.some((m) => m.name.toLowerCase().includes('atorvastatin'));
  const hasMetformin = medications.some((m) => m.name.toLowerCase().includes('metformin'));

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

  medications.slice(0, 2).forEach((med, idx) => {
    results.push({
      id: `adr-clear-${med.id}`,
      pairTitle: `${med.name} + ${candidate}`,
      severity: 'Low',
      probabilityPct: idx === 0 ? 12 : 8,
      explanation:
        'No significant CYP or renal interaction detected on local FedADR v2.4 weights. Confirm with prescribing doctor.',
    });
  });

  return { alertSummary: null, results };
}

// ============================================================================
// Express App & Security Middleware
// ============================================================================
const app = express();
export default app;
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '256kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=()');
  next();
});

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice(7).trim();
  const claims = verifySessionToken(token);
  if (!claims || revokedTokenIds.has(claims.jti)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = usersById.get(claims.sub);
  if (user && user.status === 'Suspended') {
    res.status(403).json({ error: 'Account access has been suspended by an administrator.' });
    return;
  }
  req.auth = claims;
  next();
}

function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      recordAudit({
        actor: req.auth.name,
        role: req.auth.role,
        action: 'RBAC_ACCESS_DENIED',
        resource: req.originalUrl,
        outcome: 'Blocked',
        detail: `Role ${req.auth.role} attempted unauthorized access to ${req.originalUrl}.`,
      });
      res.status(403).json({
        error: `Access denied: ${req.auth.role} role cannot access this resource.`,
      });
      return;
    }
    next();
  };
}

// ============================================================================
// Auth Routes
// ============================================================================
const ROLE_DEFAULTS: Record<
  UserRole,
  { name: string; nodeLabel: string; permissions: string; status: StoredUser['status'] }
> = {
  Patient: {
    name: 'Ananya Sharma',
    nodeLabel: 'Patient · Node #104',
    permissions: 'Medicines, SOS, Contacts',
    status: 'Active',
  },
  Doctor: {
    name: 'Dr. Priya Nair',
    nodeLabel: 'Doctor · St. Jude General',
    permissions: 'Visits, Rx, ADR Review',
    status: 'Verified',
  },
  Hospital: {
    name: 'St. Jude General',
    nodeLabel: 'Hospital Role · Hub #02',
    permissions: 'Datasets, Wards, Dispatch',
    status: 'Verified',
  },
  Admin: {
    name: 'Kavita Rao',
    nodeLabel: 'Admin · Hub #00',
    permissions: 'Governance, Roles, Audit',
    status: 'Admin',
  },
};

app.get('/api/auth/bootstrap-status', (_req, res) => {
  const envAdminConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  res.json({
    claimedRoles: {
      ...claimedRoles,
      Admin: envAdminConfigured || claimedRoles.Admin,
    },
    envAdminConfigured,
  });
});

app.post('/api/auth/claim', (req, res) => {
  const role = req.body?.role as UserRole;
  const email = sanitizeText(req.body?.email, 140).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fullName = sanitizeText(req.body?.fullName, 100);
  const nodeLabel = sanitizeText(req.body?.nodeLabel, 100);

  if (!VALID_ROLES.includes(role)) {
    res.status(400).json({ error: 'Invalid role selected.' });
    return;
  }
  const envAdminConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  if ((role === 'Admin' && envAdminConfigured) || claimedRoles[role]) {
    res.status(409).json({
      error: `${role} role has already been set up. Please sign in with your credentials.`,
    });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const defaults = ROLE_DEFAULTS[role];
  const user: StoredUser = {
    id: `usr-${role.toLowerCase()}-1`,
    role,
    email,
    displayName: fullName || defaults.name,
    nodeLabel: nodeLabel || defaults.nodeLabel,
    passwordHash: hashPassword(password),
    status: defaults.status,
    permissions: defaults.permissions,
  };
  usersById.set(user.id, user);
  claimedRoles[role] = true;

  const existingDir = directoryAccounts.find((d) => d.role === role);
  if (existingDir) {
    existingDir.userId = user.id;
    existingDir.name = user.displayName;
    existingDir.subtitle = user.nodeLabel;
  }

  const token = signSessionToken(user);
  recordAudit({
    actor: user.displayName,
    role: user.role,
    action: 'ROLE_CLAIMED',
    resource: `/api/auth/claim (${role})`,
    outcome: 'Allowed',
    detail: `First-run ${role} credential initialized with scrypt hash.`,
  });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      role: user.role,
      email: user.email,
      displayName: user.displayName,
      nodeLabel: user.nodeLabel,
    },
  });
});

app.post('/api/auth/register', (req, res) => {
  const role = req.body?.role as UserRole;
  const email = sanitizeText(req.body?.email, 140).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fullName = sanitizeText(req.body?.fullName, 100);
  const nodeLabel = sanitizeText(req.body?.nodeLabel, 100);

  if (!VALID_ROLES.includes(role) || role === 'Admin') {
    res.status(403).json({
      error: 'Admin accounts cannot be self-registered. Use Admin setup or configured credentials.',
    });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }
  const duplicate = Array.from(usersById.values()).find(
    (u) => u.email === email && u.role === role
  );
  if (duplicate) {
    res.status(409).json({ error: 'An account with this email and role already exists.' });
    return;
  }

  const defaults = ROLE_DEFAULTS[role];
  const user: StoredUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    role,
    email,
    displayName: fullName || defaults.name,
    nodeLabel: nodeLabel || defaults.nodeLabel,
    passwordHash: hashPassword(password),
    status: defaults.status,
    permissions: defaults.permissions,
  };
  usersById.set(user.id, user);
  claimedRoles[role] = true;

  directoryAccounts.push({
    id: `dir-${crypto.randomUUID().slice(0, 6)}`,
    userId: user.id,
    name: user.displayName,
    subtitle: user.nodeLabel,
    role: user.role,
    permissions: user.permissions,
    status: user.status === 'Suspended' ? 'Suspended' : user.status,
  });

  const token = signSessionToken(user);
  recordAudit({
    actor: user.displayName,
    role: user.role,
    action: 'ACCOUNT_REGISTERED',
    resource: `/api/auth/register (${role})`,
    outcome: 'Allowed',
    detail: `New ${role} account registered and verified.`,
  });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      role: user.role,
      email: user.email,
      displayName: user.displayName,
      nodeLabel: user.nodeLabel,
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const role = req.body?.role as UserRole;
  const email = sanitizeText(req.body?.email, 140).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const clientKey = `${req.ip || 'unknown'}:${role}`;

  if (!checkRateLimit(clientKey)) {
    recordAudit({
      actor: email || 'Unknown',
      role: VALID_ROLES.includes(role) ? role : 'Anonymous',
      action: 'LOGIN_RATE_LIMITED',
      resource: '/api/auth/login',
      outcome: 'AuthFailed',
      detail: 'Too many failed login attempts.',
    });
    res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
    return;
  }

  if (!VALID_ROLES.includes(role) || !isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Role, valid email, and password are required.' });
    return;
  }

  const envAdminPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (role === 'Admin' && envAdminPasscode) {
    if (!timingSafeCompareStrings(password, envAdminPasscode)) {
      recordAudit({
        actor: email,
        role: 'Admin',
        action: 'ADMIN_LOGIN_FAILED',
        resource: '/api/auth/login',
        outcome: 'AuthFailed',
        detail: 'Invalid administrator credentials.',
      });
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    const adminUser: StoredUser = {
      id: 'usr-admin-env',
      role: 'Admin',
      email,
      displayName: ROLE_DEFAULTS.Admin.name,
      nodeLabel: ROLE_DEFAULTS.Admin.nodeLabel,
      passwordHash: '',
      status: 'Admin',
      permissions: ROLE_DEFAULTS.Admin.permissions,
    };
    usersById.set(adminUser.id, adminUser);
    const token = signSessionToken(adminUser);
    recordAudit({
      actor: adminUser.displayName,
      role: 'Admin',
      action: 'ADMIN_LOGIN',
      resource: '/api/auth/login',
      outcome: 'Allowed',
      detail: 'Administrator authenticated via server secret.',
    });
    res.json({
      token,
      user: {
        id: adminUser.id,
        role: adminUser.role,
        email: adminUser.email,
        displayName: adminUser.displayName,
        nodeLabel: adminUser.nodeLabel,
      },
    });
    return;
  }

  const user = Array.from(usersById.values()).find(
    (u) => u.role === role && u.email === email
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    recordAudit({
      actor: email,
      role,
      action: 'LOGIN_FAILED',
      resource: '/api/auth/login',
      outcome: 'AuthFailed',
      detail: `Failed sign-in attempt for ${role} role.`,
    });
    res.status(401).json({ error: 'Invalid email or password for this role.' });
    return;
  }

  if (user.status === 'Suspended') {
    recordAudit({
      actor: user.displayName,
      role: user.role,
      action: 'SUSPENDED_LOGIN_BLOCKED',
      resource: '/api/auth/login',
      outcome: 'Blocked',
      detail: 'Suspended account attempted sign-in.',
    });
    res.status(403).json({ error: 'This account is suspended. Contact an administrator.' });
    return;
  }

  const token = signSessionToken(user);
  recordAudit({
    actor: user.displayName,
    role: user.role,
    action: 'LOGIN_SUCCESS',
    resource: '/api/auth/login',
    outcome: 'Allowed',
    detail: `Signed in as ${user.role}.`,
  });

  res.json({
    token,
    user: {
      id: user.id,
      role: user.role,
      email: user.email,
      displayName: user.displayName,
      nodeLabel: user.nodeLabel,
    },
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.auth) {
    revokedTokenIds.add(req.auth.jti);
    recordAudit({
      actor: req.auth.name,
      role: req.auth.role,
      action: 'LOGOUT',
      resource: '/api/auth/logout',
      outcome: 'Allowed',
      detail: 'Session token revoked cleanly.',
    });
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.auth });
});

// ============================================================================
// Shared Authenticated Read Routes
// ============================================================================
app.get('/api/shared/hospitals', requireAuth, (_req, res) => {
  res.json({ hospitals });
});

app.get('/api/shared/doctors', requireAuth, (_req, res) => {
  res.json({ doctors });
});

// ============================================================================
// Patient Role Routes (Strict RBAC: Patient only)
// ============================================================================
app.get('/api/patient/workspace', requireAuth, requireRole('Patient'), (_req, res) => {
  res.json({
    medications,
    appointments,
    hospitals,
    doctors,
    contacts,
    smsLogs,
  });
});

app.post('/api/patient/medications', requireAuth, requireRole('Patient'), (req: AuthedRequest, res) => {
  const name = sanitizeText(req.body?.name, 100);
  const doseQuantity = sanitizeText(req.body?.doseQuantity, 80) || '1 tablet';
  const timeOfDay = req.body?.timeOfDay;
  const scheduledTime = sanitizeText(req.body?.scheduledTime, 24) || '8:00 PM';
  const time24 = sanitizeText(req.body?.time24, 10) || '20:00';
  const instructions =
    sanitizeText(req.body?.instructions, 220) || 'Take as scheduled. Local ADR check cleared.';
  const smsNote = sanitizeText(req.body?.smsNote, 120) || 'Fast2SMS reminder queued';

  if (!name || !['Morning', 'Afternoon', 'Evening'].includes(timeOfDay)) {
    res.status(400).json({ error: 'Valid medicine name and time of day are required.' });
    return;
  }

  const newMed: ServerMedication = {
    id: `med-${crypto.randomUUID().slice(0, 8)}`,
    name,
    doseQuantity,
    timeOfDay,
    scheduledTime,
    time24,
    instructions,
    smsNote,
    status: 'due',
    rxId: `RX-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    prescriber: 'Dr. Priya Nair',
    tabletsRemaining: 30,
    refillRequested: false,
  };
  medications.unshift(newMed);
  recordAudit({
    actor: req.auth!.name,
    role: 'Patient',
    action: 'MEDICATION_ADDED',
    resource: '/api/patient/medications',
    outcome: 'Allowed',
    detail: `Added ${name} to local schedule.`,
  });
  res.status(201).json({ medication: newMed });
});

app.patch(
  '/api/patient/medications/:id',
  requireAuth,
  requireRole('Patient'),
  (req: AuthedRequest, res) => {
    const med = medications.find((m) => m.id === req.params.id);
    if (!med) {
      res.status(404).json({ error: 'Medication not found.' });
      return;
    }
    const action = req.body?.action;
    if (action === 'mark_taken') {
      med.status = 'taken';
      med.loggedAt = formatNow();
      med.tabletsRemaining = Math.max(0, med.tabletsRemaining - 1);
    } else if (action === 'snooze') {
      med.status = 'snoozed';
      med.snoozedUntil = '8:15 PM';
      med.smsNote = 'Snoozed +15 min (8:15 PM)';
    } else if (action === 'request_refill') {
      med.refillRequested = true;
    } else if (action === 'edit') {
      if (typeof req.body?.doseQuantity === 'string' && req.body.doseQuantity.trim()) {
        med.doseQuantity = sanitizeText(req.body.doseQuantity, 80);
      }
      if (typeof req.body?.instructions === 'string') {
        med.instructions = sanitizeText(req.body.instructions, 220);
      }
    } else {
      res.status(400).json({ error: 'Unsupported medication update action.' });
      return;
    }
    res.json({ medication: med });
  }
);

app.post('/api/patient/adr-check', requireAuth, requireRole('Patient'), (req, res) => {
  const candidate = sanitizeText(req.body?.candidateDrug, 80);
  if (!candidate) {
    res.status(400).json({ error: 'Candidate medicine name is required.' });
    return;
  }
  res.json(evaluateAdrServer(candidate));
});

app.post('/api/patient/appointments', requireAuth, requireRole('Patient'), (req: AuthedRequest, res) => {
  const doctorId = sanitizeText(req.body?.doctorId, 40);
  const doctor = doctors.find((d) => d.id === doctorId);
  if (!doctor) {
    res.status(400).json({ error: 'Valid specialist must be selected.' });
    return;
  }
  const visitFormat = sanitizeText(req.body?.visitFormat, 80) || 'Remote video consultation';
  const dateTime = sanitizeText(req.body?.dateTime, 60) || doctor.nextSlot;
  const reason = sanitizeText(req.body?.reason, 180) || 'Medication review';
  const attachmentName = req.body?.attachmentName
    ? path.basename(sanitizeText(req.body.attachmentName, 100))
    : '';

  const newAppt = {
    id: `appt-${crypto.randomUUID().slice(0, 8)}`,
    patientName: req.auth!.name,
    patientNode: req.auth!.nodeLabel,
    doctorId: doctor.id,
    doctorName: doctor.name.replace(/,.*$/, ''),
    specialty: doctor.specialty,
    hospital: doctor.hospital,
    visitFormat,
    dateTime,
    reason,
    attachmentName,
    status: 'Scheduled' as const,
    clinicianNote: '',
    createdAt: 'Dec 7, 2026',
  };
  appointments.unshift(newAppt);

  const primary = contacts.find((c) => c.priority === 'Primary') ?? contacts[0];
  if (primary) {
    smsLogs.unshift({
      id: `sms-${crypto.randomUUID().slice(0, 8)}`,
      recipient: primary.name,
      phone: primary.phone,
      message: `Appointment booked with ${newAppt.doctorName} (${dateTime}).`,
      timestamp: formatNow(),
      kind: 'booking',
    });
  }

  recordAudit({
    actor: req.auth!.name,
    role: 'Patient',
    action: 'APPOINTMENT_BOOKED',
    resource: '/api/patient/appointments',
    outcome: 'Allowed',
    detail: `Booked visit with ${newAppt.doctorName} (${visitFormat}).`,
  });
  res.status(201).json({ appointment: newAppt });
});

app.post('/api/patient/contacts', requireAuth, requireRole('Patient'), (req, res) => {
  const name = sanitizeText(req.body?.name, 80);
  const relation = sanitizeText(req.body?.relation, 40) || 'Caregiver';
  const phone = sanitizeText(req.body?.phone, 32);
  const priority = req.body?.priority === 'Primary' ? 'Primary' : 'Secondary';

  if (!name || !phone || phone.length < 7) {
    res.status(400).json({ error: 'Contact name and valid phone number are required.' });
    return;
  }
  const newContact = {
    id: `ct-${crypto.randomUUID().slice(0, 8)}`,
    name,
    relation,
    priority: priority as 'Primary' | 'Secondary',
    phone,
    missedDoseEscalation: true,
    sosEnabled: true,
  };
  contacts.push(newContact);
  res.status(201).json({ contact: newContact });
});

app.patch('/api/patient/contacts/:id', requireAuth, requireRole('Patient'), (req, res) => {
  const contact = contacts.find((c) => c.id === req.params.id);
  if (!contact) {
    res.status(404).json({ error: 'Contact not found.' });
    return;
  }
  const field = req.body?.field;
  if (field === 'missedDoseEscalation') {
    contact.missedDoseEscalation = !contact.missedDoseEscalation;
  } else if (field === 'sosEnabled') {
    contact.sosEnabled = !contact.sosEnabled;
  } else {
    res.status(400).json({ error: 'Invalid contact toggle field.' });
    return;
  }
  res.json({ contact });
});

app.delete('/api/patient/contacts/:id', requireAuth, requireRole('Patient'), (req, res) => {
  if (contacts.length <= 1) {
    res.status(400).json({ error: 'At least one trusted emergency contact is required.' });
    return;
  }
  const idx = contacts.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Contact not found.' });
    return;
  }
  contacts.splice(idx, 1);
  res.json({ ok: true });
});

app.post('/api/patient/sms-test', requireAuth, requireRole('Patient'), (req, res) => {
  const contactId = sanitizeText(req.body?.contactId, 40);
  const contact = contacts.find((c) => c.id === contactId) ?? contacts[0];
  if (!contact) {
    res.status(404).json({ error: 'No contact found.' });
    return;
  }
  const log = {
    id: `sms-${crypto.randomUUID().slice(0, 8)}`,
    recipient: contact.name,
    phone: contact.phone,
    message: 'Fast2SMS verification check delivered.',
    timestamp: formatNow(),
    kind: 'test',
  };
  smsLogs.unshift(log);
  res.json({ log });
});

app.post('/api/patient/sos', requireAuth, requireRole('Patient'), (req: AuthedRequest, res) => {
  const coords = sanitizeText(req.body?.coords, 60) || '12.9716° N, 77.5946° E';
  const sosRecipients = contacts.filter((c) => c.sosEnabled);
  const primary = sosRecipients[0] ?? contacts[0];
  const log = {
    id: `sms-${crypto.randomUUID().slice(0, 8)}`,
    recipient: `${primary?.name ?? 'Trusted Contact'} & St. Jude Dispatch`,
    phone: primary?.phone ?? '+1 (555) 234-8910',
    message: `SOS GPS alert dispatched (${coords}). Ambulance Unit #4 notified.`,
    timestamp: formatNow(),
    kind: 'sos',
  };
  smsLogs.unshift(log);
  recordAudit({
    actor: req.auth!.name,
    role: 'Patient',
    action: 'EMERGENCY_SOS_DISPATCHED',
    resource: '/api/patient/sos',
    outcome: 'Allowed',
    detail: `Emergency SOS dispatched with coordinates ${coords}.`,
  });
  res.json({ log });
});

// ============================================================================
// Doctor Role Routes (Strict RBAC: Doctor only)
// ============================================================================
app.get('/api/doctor/workspace', requireAuth, requireRole('Doctor'), (_req, res) => {
  res.json({
    appointments,
    adrReviews: doctorAdrReviews,
    prescriptions: medications,
    hospitals,
    ambulances,
  });
});

app.patch(
  '/api/doctor/appointments/:id',
  requireAuth,
  requireRole('Doctor'),
  (req: AuthedRequest, res) => {
    const appt = appointments.find((a) => a.id === req.params.id);
    if (!appt) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    const status = req.body?.status;
    if (!['Scheduled', 'In Review', 'Completed'].includes(status)) {
      res.status(400).json({ error: 'Invalid appointment status.' });
      return;
    }
    appt.status = status;
    if (typeof req.body?.clinicianNote === 'string') {
      appt.clinicianNote = sanitizeText(req.body.clinicianNote, 240);
    }
    recordAudit({
      actor: req.auth!.name,
      role: 'Doctor',
      action: 'VISIT_STATUS_UPDATED',
      resource: `/api/doctor/appointments/${appt.id}`,
      outcome: 'Allowed',
      detail: `Marked ${appt.patientName} visit as ${status}.`,
    });
    res.json({ appointment: appt });
  }
);

app.patch(
  '/api/doctor/adr-reviews/:id',
  requireAuth,
  requireRole('Doctor'),
  (req: AuthedRequest, res) => {
    const rev = doctorAdrReviews.find((r) => r.id === req.params.id);
    if (!rev) {
      res.status(404).json({ error: 'ADR review item not found.' });
      return;
    }
    const decision = req.body?.decision;
    if (!['Approved', 'Hold Rx', 'Dose Adjusted', 'Pending'].includes(decision)) {
      res.status(400).json({ error: 'Invalid clinical decision.' });
      return;
    }
    rev.decision = decision;
    if (typeof req.body?.clinicianNote === 'string') {
      rev.clinicianNote = sanitizeText(req.body.clinicianNote, 240);
    }
    recordAudit({
      actor: req.auth!.name,
      role: 'Doctor',
      action: 'ADR_CLINICAL_DECISION',
      resource: `/api/doctor/adr-reviews/${rev.id}`,
      outcome: 'Allowed',
      detail: `Signed off ${rev.pairTitle} as ${decision}.`,
    });
    res.json({ review: rev });
  }
);

app.patch(
  '/api/doctor/prescriptions/:id',
  requireAuth,
  requireRole('Doctor'),
  (req: AuthedRequest, res) => {
    const med = medications.find((m) => m.id === req.params.id);
    if (!med) {
      res.status(404).json({ error: 'Prescription not found.' });
      return;
    }
    const action = req.body?.action;
    if (action === 'approve_refill') {
      med.refillRequested = false;
      med.tabletsRemaining = 30;
    } else if (action === 'update_instructions') {
      med.instructions = sanitizeText(req.body?.instructions, 220) || med.instructions;
      if (typeof req.body?.doseQuantity === 'string' && req.body.doseQuantity.trim()) {
        med.doseQuantity = sanitizeText(req.body.doseQuantity, 80);
      }
    } else {
      res.status(400).json({ error: 'Invalid prescription order action.' });
      return;
    }
    recordAudit({
      actor: req.auth!.name,
      role: 'Doctor',
      action: 'PRESCRIPTION_UPDATED',
      resource: `/api/doctor/prescriptions/${med.rxId}`,
      outcome: 'Allowed',
      detail: `Updated prescription ${med.name} (${action}).`,
    });
    res.json({ prescription: med });
  }
);

// ============================================================================
// Hospital Role Routes (Strict RBAC: Hospital only)
// ============================================================================
app.get('/api/hospital/workspace', requireAuth, requireRole('Hospital'), (_req, res) => {
  res.json({
    datasets,
    wards: hospitalWards,
    ambulances,
    hospitals,
  });
});

app.post(
  '/api/hospital/datasets',
  requireAuth,
  requireRole('Hospital'),
  (req: AuthedRequest, res) => {
    const rawName = sanitizeText(req.body?.filename, 100);
    const safeName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '-');
    const ext = path.extname(safeName).toLowerCase();
    if (!safeName || (ext !== '.csv' && ext !== '.json')) {
      res.status(400).json({ error: 'Only .csv or .json dataset files are permitted.' });
      return;
    }

    const category = sanitizeText(req.body?.category, 80) || 'Bed availability & ICU';
    const department = sanitizeText(req.body?.department, 80) || 'ICU-North · Cardiology';
    const rowsLabel = sanitizeText(req.body?.rowsLabel, 32) || '320 rows';

    const newDataset = {
      id: `ds-${crypto.randomUUID().slice(0, 8)}`,
      filename: safeName,
      category,
      department,
      rowsLabel,
      uploadedAt: 'Just now',
      status: 'Training' as 'Published' | 'Training' | 'Synced',
    };
    datasets.unshift(newDataset);

    setTimeout(() => {
      newDataset.status = 'Synced';
    }, 1800);

    recordAudit({
      actor: req.auth!.name,
      role: 'Hospital',
      action: 'DATASET_INGESTED_LOCALLY',
      resource: '/api/hospital/datasets',
      outcome: 'Allowed',
      detail: `Validated ${safeName} locally on Hub #02 for ${department}.`,
    });

    res.status(201).json({ dataset: newDataset });
  }
);

app.patch(
  '/api/hospital/wards/:id',
  requireAuth,
  requireRole('Hospital'),
  (req: AuthedRequest, res) => {
    const ward = hospitalWards.find((w) => w.id === req.params.id);
    if (!ward) {
      res.status(404).json({ error: 'Ward not found.' });
      return;
    }
    const delta = Number(req.body?.delta);
    if (!Number.isFinite(delta) || Math.abs(delta) > 10) {
      res.status(400).json({ error: 'Invalid bed adjustment delta.' });
      return;
    }
    ward.occupiedBeds = Math.min(ward.totalBeds, Math.max(0, ward.occupiedBeds + delta));

    // Sync St. Jude General open beds with ward capacities
    const stJude = hospitals.find((h) => h.id === 'hosp-1');
    if (stJude) {
      const icuOpen = hospitalWards
        .filter((w) => w.unitType === 'ICU')
        .reduce((acc, w) => acc + (w.totalBeds - w.occupiedBeds), 0);
      const genOpen = hospitalWards
        .filter((w) => w.unitType === 'General')
        .reduce((acc, w) => acc + (w.totalBeds - w.occupiedBeds), 0);
      stJude.icuOpen = icuOpen + 5; // keep baseline parity
      stJude.generalOpen = genOpen + 13;
    }

    recordAudit({
      actor: req.auth!.name,
      role: 'Hospital',
      action: 'WARD_CAPACITY_UPDATED',
      resource: `/api/hospital/wards/${ward.id}`,
      outcome: 'Allowed',
      detail: `${ward.name} occupancy set to ${ward.occupiedBeds}/${ward.totalBeds} beds.`,
    });

    res.json({ ward, hospitals });
  }
);

app.patch(
  '/api/hospital/ambulances/:id',
  requireAuth,
  requireRole('Hospital'),
  (req: AuthedRequest, res) => {
    const unit = ambulances.find((a) => a.id === req.params.id);
    if (!unit) {
      res.status(404).json({ error: 'Ambulance unit not found.' });
      return;
    }
    const status = req.body?.status;
    if (!['Standby', 'En Route', 'On Scene'].includes(status)) {
      res.status(400).json({ error: 'Invalid ambulance dispatch status.' });
      return;
    }
    unit.status = status;
    if (typeof req.body?.sector === 'string' && req.body.sector.trim()) {
      unit.sector = sanitizeText(req.body.sector, 80);
    }
    res.json({ ambulance: unit });
  }
);

// ============================================================================
// Admin Role Routes (Strict RBAC: Admin only)
// ============================================================================
app.get('/api/admin/workspace', requireAuth, requireRole('Admin'), (_req, res) => {
  const totalBeds = hospitalWards.reduce((sum, w) => sum + w.totalBeds, 0);
  const occupiedBeds = hospitalWards.reduce((sum, w) => sum + w.occupiedBeds, 0);

  res.json({
    metrics: {
      icuOccupancyPct: Math.round((occupiedBeds / totalBeds) * 100),
      occupiedBeds,
      totalBeds,
      avgAmbulanceEta: '6.4 min',
      activeUnits: 8,
      smsDeliveryPct: '99.4%',
      alertsSent: 1420 + smsLogs.length,
      flRound: 15,
      privacyBudget: 'ε = 1.20',
    },
    accounts: directoryAccounts.map(({ id, name, subtitle, role, permissions, status }) => ({
      id,
      name,
      subtitle,
      role,
      permissions,
      status,
    })),
    wards: hospitalWards,
    auditLogs,
  });
});

app.patch(
  '/api/admin/accounts/:id',
  requireAuth,
  requireRole('Admin'),
  (req: AuthedRequest, res) => {
    const acc = directoryAccounts.find((a) => a.id === req.params.id);
    if (!acc) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const status = req.body?.status;
    if (!['Active', 'Verified', 'Admin', 'Pending', 'Suspended'].includes(status)) {
      res.status(400).json({ error: 'Invalid account status.' });
      return;
    }
    if (acc.role === 'Admin' && status === 'Suspended') {
      res.status(400).json({ error: 'Cannot suspend the primary Admin account.' });
      return;
    }
    acc.status = status;

    // Mirror suspension to live user records so active sessions are blocked immediately
    for (const user of usersById.values()) {
      if (
        (acc.userId && user.id === acc.userId) ||
        (user.role === acc.role && user.displayName === acc.name)
      ) {
        user.status = status;
      }
    }

    recordAudit({
      actor: req.auth!.name,
      role: 'Admin',
      action: 'ROLE_STATUS_UPDATED',
      resource: `/api/admin/accounts/${acc.id}`,
      outcome: 'Allowed',
      detail: `Set ${acc.name} (${acc.role}) status to ${status}.`,
    });

    res.json({
      account: {
        id: acc.id,
        name: acc.name,
        subtitle: acc.subtitle,
        role: acc.role,
        permissions: acc.permissions,
        status: acc.status,
      },
      auditLogs,
    });
  }
);

// Catch-all for unknown /api routes (returns JSON 404, no stack leak)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// JSON parse / server error handler without stack trace exposure
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  res.status(500).json({ error: 'Internal server error.' });
});

// ============================================================================
// Vite Dev Middleware / Production Static Hosting
// ============================================================================
async function startServer() {
  const PORT = 3000;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart-Medication secure server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
