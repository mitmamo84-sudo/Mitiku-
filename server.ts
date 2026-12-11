import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import dotenv from 'dotenv';
import type {
  AcademicEventItem,
  ActivityLogEntry,
  AppEnterAlert,
  AppEnterPenaltyStage,
  AppIdeaUpdateItem,
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  BankAccountItem,
  ChatMessage,
  ClassroomNidAttendanceConfig,
  ConductGrade,
  CustomStudentInfoItem,
  ErrorReport,
  FunnyConfig,
  FunnyPlatformCategory,
  FunnyPlatformItem,
  GeneratedCredential,
  GeneratedTeacherCredential,
  LibraryItem,
  LibraryMediaType,
  LoginSecurityState,
  NeteColorTheme,
  NeteNoteItem,
  PaymentConfig,
  PaymentRecord,
  PaymentServiceKey,
  ProtocolLogEntry,
  QaccessaConfig,
  RecordEventItem,
  RecordEventScope,
  RecordEventType,
  RegistrationCustomField,
  RegistrationUploadFile,
  RoleUseEntry,
  SavedLinkItem,
  SemesterComponentDef,
  SemesterControlConfig,
  SemesterScores,
  ServerHealthMetrics,
  StoreUserSummary,
  StudentGender,
  StudentRecord,
  StudentRegistrationRecord,
  StudentStory,
  SufficientWorkCategory,
  SufficientWorkLog,
  TeacherConductRecord,
  TeacherRecord,
  UserBalanceStatus,
  UserRole,
} from './src/types.ts';
import {
  DEFAULT_LIBRARY_CATEGORIES,
  SEMESTER_COMPONENTS,
  SERVICE_FEES,
  computeAllStudents,
  detectBadChatContent,
  getDefaultFunnyConfig,
  getDefaultLibraryItems,
  getDefaultPaymentConfig,
  getDefaultQaccessaConfig,
  getDefaultRoleUseMatrix,
  getDefaultSemesterControl,
  getDefaultSubjectsByStream,
} from './src/types.ts';
import type { GradeStreamKey, SubjectItem } from './src/utils/curriculum.ts';
import type { CustomLanguage } from './src/utils/i18n.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LIBRARY_FILES_DIR = path.resolve(DATA_DIR, 'library_files');
const DB_FILE = path.join(DATA_DIR, 'qabxii-db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ALL_GRADE_STREAMS: GradeStreamKey[] = [
  'kg',
  'primary_1_4',
  'primary_5_6',
  'middle_7_8',
  'grade9',
  'grade10',
  'grade11_natural',
  'grade11_social',
  'grade12_natural',
  'grade12_social',
  'tvet_certificate',
  'diploma',
  'degree',
  'masters',
  'doctorate',
];

function sanitizeSafeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 500);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

interface StoredAdmin {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  updatedAt: string;
}

interface StoredTeacher extends TeacherRecord {
  passwordHash: string;
}

interface StoredStudent extends StudentRecord {
  passwordHash: string;
  parentPasswordHash: string;
}

interface DatabaseSchema {
  admin: StoredAdmin | null;
  settings: AppSettings;
  teachers: StoredTeacher[];
  students: StoredStudent[];
  attendance: AttendanceRecord[];
  activities: ActivityLogEntry[];
  errorReports: ErrorReport[];
  chatMessages: ChatMessage[];
  stories: StudentStory[];
  teacherConducts: TeacherConductRecord[];
  registrations: StudentRegistrationRecord[];
  payments: PaymentRecord[];
  libraryItems: LibraryItem[];
  protocolLogs: ProtocolLogEntry[];
  recordEvents: RecordEventItem[];
  appEnterAlerts: AppEnterAlert[];
  neteNotes: NeteNoteItem[];
  loginSecurityStates: Record<string, LoginSecurityState>;
  sufficientLogs: SufficientWorkLog[];
}

const DEFAULT_SETTINGS: AppSettings = {
  schoolName: 'Mana Barumsaa Sadarkaa 2ffaa',
  teacherName: 'Barsiisaa / Admin',
  reportDate: new Date().toISOString().slice(0, 10),
  subjectName: 'Herrega (Mathematics)',
  gradeLevel: 'Kutaa 10ffaa',
  academicYear: '2019 / 2026',
  activeStream: 'grade10',
  activeSemester: 'sem1',
  subjectsByStream: getDefaultSubjectsByStream(),
  academicEvents: [
    {
      id: 'evt-sem1-assessment',
      title: 'Xumura Madaallii Walitti Fufaa (60%) — Semestera 1ffaa',
      category: 'exam',
      eventDate: '2026-01-25',
      targetStream: 'Kutaa 1–12 Hunda',
      description: 'Class work, Homework, Group work, Practical, Project & Med Exam (20%) galmaa\'ee xumuramuu qaba.',
      issuedBy: 'Bulchaa Mana Barumsaa (Admin)',
      isUrgent: true,
      createdAt: '2026-01-05T08:00:00.000Z',
    },
    {
      id: 'evt-sem1-final',
      title: 'Qormaata Xumuraa (Final 40%) & Roster Mirkaneeffannaa',
      category: 'certificate',
      eventDate: '2026-02-05',
      targetStream: 'Kutaa 9–12 (Natural & Social)',
      description: 'Qormaanni xumuraa hojjetamee Transfer Sheet fi Roster irratti haala protocol Finfinneetiin mallatteeffama.',
      issuedBy: 'Waajjira Qormaataa & Registrar',
      isUrgent: false,
      createdAt: '2026-01-05T08:00:00.000Z',
    },
  ],
  principalName: 'Bulchaa Mana Barumsaa (Principal)',
  registrarName: 'Itti Gaafatamaa Galmee (Registrar)',
  columns: [
    { id: 'c1', name: 'Qormaata 1', maxScore: 5 },
    { id: 'c2', name: 'Hojii Manaa', maxScore: 5 },
    { id: 'c3', name: 'Walakkaa', maxScore: 10 },
    { id: 'c4', name: 'Xumuraa', maxScore: 10 },
  ],
  semesterComponents: SEMESTER_COMPONENTS.map((c) => ({ ...c })),
  thresholds: {
    lowMax: 9,
    midMin: 10,
    highMin: 15,
    basis: 'total',
  },
  showRankToStudents: true,
  allowStudentChat: true,
  allowErrorReports: true,
  allowStudentPasswordChange: true,
  requireNationalIdForScores: true,
  autoSaveEnabled: true,
  autoSyncOnOnline: true,
  autoUpdateIntervalMin: 5,
  appOwnerName: 'Mitiku Mamo',
  ownerEmail: 'mitmamo84@gmail.com',
  appIdeas: [
    {
      id: 'idea-initial-1',
      title: 'Winner Country Global Auto-Update Engine',
      description: 'Yaada haaraa itti dabalamu ofumaan galmaa\'ee version sarvaraa haaromsa.',
      priority: 'high',
      status: 'applied',
      addedBy: 'Mitiku Mamo',
      createdAt: '2026-12-11T00:00:00.000Z',
      updatedAt: '2026-12-11T00:00:00.000Z',
    },
  ],
  walletCredits: {},
  customLanguages: [],
  paymentConfig: getDefaultPaymentConfig(),
  semesterControl: getDefaultSemesterControl(),
  rolePermissions: getDefaultRoleUseMatrix(),
  libraryCategories: [...DEFAULT_LIBRARY_CATEGORIES],
  qaccessaConfig: getDefaultQaccessaConfig(),
  chatBannedWords: [],
  funnyConfig: getDefaultFunnyConfig(),
  nidConfig: {
    roomName: 'Daree 10A (Main Classroom)',
    maxDistanceMeters: 2,
    autoMarkAbsent: true,
  },
  savedLinks: [
    {
      id: 'miteeco0949060556',
      title: 'miteeco0949060556',
      url: 'https://ais-pre-uprv3tl2ao3c5eubk62dcv-726675182457.europe-west3.run.app',
      category: 'App Link',
      note: 'miteeco0949060556',
    },
  ],
};

function ensureDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LIBRARY_FILES_DIR)) {
    fs.mkdirSync(LIBRARY_FILES_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = {
      admin: null,
      settings: structuredClone(DEFAULT_SETTINGS),
      teachers: [],
      students: [],
      attendance: [],
      activities: [],
      errorReports: [],
      chatMessages: [],
      stories: [],
      teacherConducts: [],
      registrations: [],
      payments: [],
      libraryItems: getDefaultLibraryItems(),
      protocolLogs: [],
      recordEvents: [],
      appEnterAlerts: [],
      neteNotes: [],
      loginSecurityStates: {},
      sufficientLogs: [],
    };
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const rawStudents = Array.isArray(parsed.students) ? parsed.students : [];
    const migratedStudents: StoredStudent[] = rawStudents.map((s, idx) => ({
      ...s,
      gender: s.gender === 'F' ? 'F' : 'M',
      nationalId: s.nationalId || `NID-${String(1001 + idx)}`,
      parentUsername: s.parentUsername || `maatii.${s.username}`,
      parentPasswordHash: s.parentPasswordHash || s.passwordHash,
      subjectScores: s.subjectScores || {},
      semester1: s.semester1 || { components: {}, scale52To60: false },
      semester2: s.semester2 || { components: {}, scale52To60: false },
      conduct: s.conduct || "Baay'ee Gaarii / Very Good",
      conductSem1: s.conductSem1 || 'A',
      conductSem2: s.conductSem2 || '',
      absencesSem1: typeof s.absencesSem1 === 'number' ? s.absencesSem1 : 0,
      absencesSem2: typeof s.absencesSem2 === 'number' ? s.absencesSem2 : 0,
      rosterNotes: Array.isArray(s.rosterNotes) ? s.rosterNotes : [],
    }));

    const defaultSubjects = getDefaultSubjectsByStream();
    const parsedSubjects = parsed.settings?.subjectsByStream;
    const mergedSubjects = { ...defaultSubjects } as Record<GradeStreamKey, SubjectItem[]>;
    for (const key of ALL_GRADE_STREAMS) {
      if (Array.isArray(parsedSubjects?.[key]) && parsedSubjects[key].length > 0) {
        mergedSubjects[key] = parsedSubjects[key];
      }
    }

    const defaultPaymentCfg = getDefaultPaymentConfig();
    const parsedPaymentCfg = parsed.settings?.paymentConfig;

    return {
      admin: parsed.admin ?? null,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        teacherName: parsed.settings?.teacherName ?? DEFAULT_SETTINGS.teacherName,
        reportDate: parsed.settings?.reportDate ?? DEFAULT_SETTINGS.reportDate,
        activeStream: parsed.settings?.activeStream || DEFAULT_SETTINGS.activeStream,
        subjectsByStream: mergedSubjects,
        customLanguages: Array.isArray(parsed.settings?.customLanguages)
          ? parsed.settings.customLanguages
          : [],
        thresholds: {
          ...DEFAULT_SETTINGS.thresholds,
          ...(parsed.settings?.thresholds || {}),
        },
        columns:
          Array.isArray(parsed.settings?.columns) && parsed.settings.columns.length > 0
            ? parsed.settings.columns
            : structuredClone(DEFAULT_SETTINGS.columns),
        paymentConfig: {
          ...defaultPaymentCfg,
          ...(parsedPaymentCfg || {}),
          bankAccounts:
            Array.isArray(parsedPaymentCfg?.bankAccounts) && parsedPaymentCfg.bankAccounts.length > 0
              ? parsedPaymentCfg.bankAccounts
              : defaultPaymentCfg.bankAccounts,
        },
        semesterControl: {
          ...getDefaultSemesterControl(),
          ...(parsed.settings?.semesterControl || {}),
        },
        rolePermissions:
          Array.isArray(parsed.settings?.rolePermissions) && parsed.settings.rolePermissions.length > 0
            ? parsed.settings.rolePermissions
            : getDefaultRoleUseMatrix(),
        libraryCategories:
          Array.isArray(parsed.settings?.libraryCategories) && parsed.settings.libraryCategories.length > 0
            ? parsed.settings.libraryCategories
            : [...DEFAULT_LIBRARY_CATEGORIES],
        qaccessaConfig: {
          ...getDefaultQaccessaConfig(),
          ...(parsed.settings?.qaccessaConfig || {}),
        },
        chatBannedWords: Array.isArray(parsed.settings?.chatBannedWords)
          ? parsed.settings.chatBannedWords
          : [],
        semesterComponents:
          Array.isArray(parsed.settings?.semesterComponents) &&
          parsed.settings.semesterComponents.length > 0
            ? parsed.settings.semesterComponents
            : SEMESTER_COMPONENTS.map((c) => ({ ...c })),
        autoSaveEnabled:
          typeof parsed.settings?.autoSaveEnabled === 'boolean'
            ? parsed.settings.autoSaveEnabled
            : true,
        autoSyncOnOnline:
          typeof parsed.settings?.autoSyncOnOnline === 'boolean'
            ? parsed.settings.autoSyncOnOnline
            : true,
        autoUpdateIntervalMin:
          typeof parsed.settings?.autoUpdateIntervalMin === 'number' &&
          parsed.settings.autoUpdateIntervalMin >= 0
            ? parsed.settings.autoUpdateIntervalMin
            : 5,
        appOwnerName:
          typeof parsed.settings?.appOwnerName === 'string' && parsed.settings.appOwnerName.trim()
            ? parsed.settings.appOwnerName
            : 'Mitiku Mamo',
        ownerEmail:
          typeof parsed.settings?.ownerEmail === 'string' && parsed.settings.ownerEmail.trim()
            ? parsed.settings.ownerEmail
            : 'mitmamo84@gmail.com',
        ownerRecoveryCode:
          typeof parsed.settings?.ownerRecoveryCode === 'string'
            ? parsed.settings.ownerRecoveryCode
            : '',
        appIdeas: Array.isArray(parsed.settings?.appIdeas)
          ? parsed.settings.appIdeas
          : DEFAULT_SETTINGS.appIdeas,
        walletCredits:
          parsed.settings?.walletCredits && typeof parsed.settings.walletCredits === 'object'
            ? parsed.settings.walletCredits
            : {},
        funnyConfig: parsed.settings?.funnyConfig
          ? {
              ...getDefaultFunnyConfig(),
              ...parsed.settings.funnyConfig,
              platforms:
                Array.isArray(parsed.settings.funnyConfig.platforms) &&
                parsed.settings.funnyConfig.platforms.length > 0
                  ? parsed.settings.funnyConfig.platforms
                  : getDefaultFunnyConfig().platforms,
            }
          : getDefaultFunnyConfig(),
        customMenuTitles:
          parsed.settings?.customMenuTitles && typeof parsed.settings.customMenuTitles === 'object'
            ? Object.fromEntries(
                Object.entries(parsed.settings.customMenuTitles)
                  .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v.trim())
                  .map(([k, v]) => [k.slice(0, 40), String(v).trim().slice(0, 40)])
              )
            : {},
        nidConfig: parsed.settings?.nidConfig
          ? {
              roomName: parsed.settings.nidConfig.roomName || 'Daree 10A (Main Classroom)',
              maxDistanceMeters: Number(parsed.settings.nidConfig.maxDistanceMeters) || 50,
              centerLat: parsed.settings.nidConfig.centerLat,
              centerLng: parsed.settings.nidConfig.centerLng,
              autoMarkAbsent: parsed.settings.nidConfig.autoMarkAbsent !== false,
              lastOpenedAt: parsed.settings.nidConfig.lastOpenedAt,
            }
          : {
              roomName: 'Daree 10A (Main Classroom)',
              maxDistanceMeters: 50,
              autoMarkAbsent: true,
            },
      },
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      students: migratedStudents,
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      errorReports: Array.isArray(parsed.errorReports) ? parsed.errorReports : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      stories: Array.isArray(parsed.stories) ? parsed.stories : [],
      teacherConducts: Array.isArray(parsed.teacherConducts) ? parsed.teacherConducts : [],
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      libraryItems:
        Array.isArray(parsed.libraryItems) && parsed.libraryItems.length > 0
          ? parsed.libraryItems
          : getDefaultLibraryItems(),
      protocolLogs: Array.isArray(parsed.protocolLogs) ? parsed.protocolLogs : [],
      recordEvents: Array.isArray(parsed.recordEvents) ? parsed.recordEvents : [],
      appEnterAlerts: Array.isArray(parsed.appEnterAlerts) ? parsed.appEnterAlerts : [],
      neteNotes: Array.isArray(parsed.neteNotes) ? parsed.neteNotes : [],
      loginSecurityStates:
        parsed.loginSecurityStates && typeof parsed.loginSecurityStates === 'object'
          ? parsed.loginSecurityStates
          : {},
      sufficientLogs: Array.isArray(parsed.sufficientLogs) ? parsed.sufficientLogs : [],
    };
  } catch {
    const fallback: DatabaseSchema = {
      admin: null,
      settings: structuredClone(DEFAULT_SETTINGS),
      teachers: [],
      students: [],
      attendance: [],
      activities: [],
      errorReports: [],
      chatMessages: [],
      stories: [],
      teacherConducts: [],
      registrations: [],
      payments: [],
      libraryItems: getDefaultLibraryItems(),
      protocolLogs: [],
      recordEvents: [],
      appEnterAlerts: [],
      neteNotes: [],
      loginSecurityStates: {},
      sufficientLogs: [],
    };
    saveDb(fallback);
    return fallback;
  }
}

const serverTelemetry = {
  requestsServed: 0,
  totalResponseMs: 0,
  compressedResponses: 0,
  dbSizeKb: 0,
  lastFlushAt: new Date().toISOString(),
};

let dbWriteInFlight = false;
let dbWriteQueued: DatabaseSchema | null = null;

function flushDbSync(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const serialized = JSON.stringify(db);
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, serialized, 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  serverTelemetry.dbSizeKb = Math.round(Buffer.byteLength(serialized, 'utf-8') / 1024);
  serverTelemetry.lastFlushAt = new Date().toISOString();
}

async function runAsyncDbFlush(): Promise<void> {
  if (dbWriteInFlight) return;
  dbWriteInFlight = true;
  try {
    while (dbWriteQueued) {
      const snapshot = dbWriteQueued;
      dbWriteQueued = null;
      if (!fs.existsSync(DATA_DIR)) {
        await fs.promises.mkdir(DATA_DIR, { recursive: true });
      }
      const serialized = JSON.stringify(snapshot);
      const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpFile, serialized, 'utf-8');
      await fs.promises.rename(tmpFile, DB_FILE);
      serverTelemetry.dbSizeKb = Math.round(Buffer.byteLength(serialized, 'utf-8') / 1024);
      serverTelemetry.lastFlushAt = new Date().toISOString();
    }
  } catch (err) {
    console.error('Async DB flush error:', err);
  } finally {
    dbWriteInFlight = false;
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DB_FILE)) {
    flushDbSync(db);
    return;
  }
  dbWriteQueued = db;
  void runAsyncDbFlush();
}

let dbState: DatabaseSchema = ensureDb();

process.once('SIGINT', () => {
  try {
    flushDbSync(dbState);
  } catch {
    // ignore
  }
  process.exit(0);
});

process.once('SIGTERM', () => {
  try {
    flushDbSync(dbState);
  } catch {
    // ignore
  }
  process.exit(0);
});

function recordProtocolEvent(
  module: string,
  action: string,
  summary: string,
  actorName: string,
  actorRole: UserRole,
  mode: 'online' | 'offline' = 'online'
): ProtocolLogEntry {
  const entry: ProtocolLogEntry = {
    id: crypto.randomUUID(),
    protocolCode: `PR-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`,
    module: module.slice(0, 60),
    action: action.slice(0, 80),
    summary: summary.slice(0, 320),
    actorName: actorName.slice(0, 100),
    actorRole,
    mode,
    createdAt: new Date().toISOString(),
  };
  dbState.protocolLogs = [entry, ...(dbState.protocolLogs || [])].slice(0, 400);
  return entry;
}

function computeSufficientHash(payload: {
  id: string;
  teacherUsername: string;
  teacherName: string;
  category: SufficientWorkCategory;
  title: string;
  beforeSnapshot: string;
  afterSnapshot: string;
  prevHash: string;
  createdAt: string;
}): string {
  const canonical = [
    payload.id,
    payload.teacherUsername,
    payload.teacherName,
    payload.category,
    payload.title,
    payload.beforeSnapshot,
    payload.afterSnapshot,
    payload.prevHash,
    payload.createdAt,
  ].join('|');
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function getCategoryPoints(category: SufficientWorkCategory, studentsAffected: number): number {
  const base =
    category === 'lesson_delivery'
      ? 15
      : category === 'score_entry'
        ? 12
        : category === 'conduct_eval'
          ? 10
          : category === 'online_attendance'
            ? 8
            : category === 'assessment_audit'
              ? 14
              : 10;
  return base + Math.min(20, Math.floor(studentsAffected / 5) * 2);
}

function recordSufficientWork(params: {
  actor: AuthUser;
  category: SufficientWorkCategory;
  actionTitle: string;
  details: string;
  subject?: string;
  classStream?: string;
  targetStudentId?: string;
  targetStudentName?: string;
  studentsAffected?: number;
  beforeValue?: string;
  afterValue?: string;
  flagReasons?: string[];
  evidenceNote?: string;
}): SufficientWorkLog {
  if (!Array.isArray(dbState.sufficientLogs)) {
    dbState.sufficientLogs = [];
  }
  const prevHash =
    dbState.sufficientLogs.length > 0 ? dbState.sufficientLogs[0].entryHash : 'GENESIS-MITE-ECO';
  const id = crypto.randomUUID();
  const now = new Date();
  const createdAt = now.toISOString();
  const exactTime = getExactTimeStr(now);
  const beforeSnapshot = sanitizeText(params.beforeValue || '-', 160) || '-';
  const afterSnapshot = sanitizeText(params.afterValue || '-', 160) || '-';
  const flagReasons = (params.flagReasons || []).map((r) => sanitizeText(r, 120)).filter(Boolean);
  const studentsAffected = Math.max(1, Math.min(2000, Number(params.studentsAffected) || 1));
  const title = sanitizeText(params.actionTitle, 120);
  const teacherName = sanitizeText(params.actor.fullName, 100);
  const teacherUsername = sanitizeText(params.actor.username, 60);
  const corruptionFlag = flagReasons.length > 0;
  const pointsEarned = corruptionFlag ? 0 : getCategoryPoints(params.category, studentsAffected);

  const entryHash = computeSufficientHash({
    id,
    teacherUsername,
    teacherName,
    category: params.category,
    title,
    beforeSnapshot,
    afterSnapshot,
    prevHash,
    createdAt,
  });

  const entry: SufficientWorkLog = {
    id,
    teacherId: params.actor.teacherId || params.actor.id,
    teacherName,
    teacherUsername,
    actorRole: params.actor.role === 'teacher' ? 'teacher' : 'admin',
    category: params.category,
    title,
    description: sanitizeText(params.details, 400),
    subject: sanitizeText(params.subject || dbState.settings.subjectName, 80),
    gradeStream: sanitizeText(params.classStream || dbState.settings.gradeLevel, 60),
    studentsAffected,
    pointsEarned,
    beforeSnapshot,
    afterSnapshot,
    evidenceRef: params.evidenceNote ? sanitizeText(params.evidenceNote, 240) : undefined,
    verificationStatus: corruptionFlag ? 'flagged' : 'pending',
    corruptionFlag,
    corruptionReason: corruptionFlag ? flagReasons.join('; ') : undefined,
    prevHash,
    entryHash,
    exactTime,
    createdAt,
  };

  dbState.sufficientLogs = [entry, ...dbState.sufficientLogs].slice(0, 1500);
  return entry;
}

function verifySufficientChain(): { intact: boolean; totalEntries: number; brokenIds: string[] } {
  const logs = dbState.sufficientLogs || [];
  if (logs.length === 0) {
    return { intact: true, totalEntries: 0, brokenIds: [] };
  }
  const brokenIds: string[] = [];
  for (let i = 0; i < logs.length; i++) {
    const cur = logs[i];
    const expectedPrev = i === logs.length - 1 ? 'GENESIS-MITE-ECO' : logs[i + 1].entryHash;
    const expectedHash = computeSufficientHash({
      id: cur.id,
      teacherUsername: cur.teacherUsername,
      teacherName: cur.teacherName,
      category: cur.category,
      title: cur.title,
      beforeSnapshot: cur.beforeSnapshot || '-',
      afterSnapshot: cur.afterSnapshot || '-',
      prevHash: expectedPrev,
      createdAt: cur.createdAt,
    });
    if (cur.prevHash !== expectedPrev || cur.entryHash !== expectedHash) {
      brokenIds.push(cur.id);
    }
  }
  return {
    intact: brokenIds.length === 0,
    totalEntries: logs.length,
    brokenIds,
  };
}

const APP_BUILD_VERSION = '2026.12.11-winner-country-v7';
let dynamicIdeasRevision = 0;
function getEffectiveBuildVersion(): string {
  const ideaCount = (dbState.settings.appIdeas || []).length;
  return `${APP_BUILD_VERSION}.i${ideaCount}.r${dynamicIdeasRevision}`;
}
const SERVER_BOOT_AT = new Date().toISOString();

function getExactTimeStr(date = new Date()): string {
  return date.toTimeString().slice(0, 8);
}

function getClientNetworkInfo(req: Request, clientHintLocation?: unknown): {
  ipAddress: string;
  userAgent: string;
  locationInfo: string;
} {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(fwd)
    ? fwd[0]
    : typeof fwd === 'string'
      ? fwd.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  const ipAddress = sanitizeText(rawIp || 'unknown', 80);
  const userAgent = sanitizeText(String(req.headers['user-agent'] || 'Unknown Device'), 200);
  const country = sanitizeText(String(req.headers['cf-ipcountry'] || req.headers['x-country-code'] || ''), 40);
  const city = sanitizeText(String(req.headers['x-appengine-city'] || req.headers['x-geo-city'] || ''), 60);
  const hint = sanitizeText(clientHintLocation, 100);
  const locationInfo =
    [city, country].filter(Boolean).join(', ') ||
    hint ||
    `Network IP: ${ipAddress}`;
  return { ipAddress, userAgent, locationInfo };
}

function findMatchedAccountContext(usernameOrNid: string): {
  matchedName: string;
  matchedRole: string;
  matchedNationalId?: string;
  matchedHistory: string[];
} {
  const clean = usernameOrNid.trim().toLowerCase();
  if (!clean) {
    return {
      matchedName: 'Nama Hin Beekamne (Unknown)',
      matchedRole: 'Unknown',
      matchedHistory: ['Maqaa fayyadamaa duwwaa galchee yaale.'],
    };
  }
  if (dbState.admin && dbState.admin.username.toLowerCase() === clean) {
    return {
      matchedName: dbState.admin.fullName,
      matchedRole: 'Bulchaa (Admin)',
      matchedHistory: ['Akkaawuntii Bulchaa (Admin) irratti yaaliin seensaa godhame.'],
    };
  }
  const teacher = dbState.teachers.find((t) => t.username.toLowerCase() === clean);
  if (teacher) {
    const tConducts = dbState.teacherConducts
      .filter((tc) => tc.teacherId === teacher.id || tc.username.toLowerCase() === clean)
      .slice(0, 5)
      .map((tc) => `${tc.incidentDate}: ${tc.title} - ${tc.description}`);
    return {
      matchedName: teacher.fullName,
      matchedRole: `Barsiisaa (${teacher.subject})`,
      matchedHistory: tConducts.length > 0 ? tConducts : [`Barsiisaa (${teacher.teacherCode}) gosa barnootaa ${teacher.subject}.`],
    };
  }
  const student = dbState.students.find(
    (s) =>
      s.username.toLowerCase() === clean ||
      s.nationalId.trim().toLowerCase() === clean ||
      s.parentUsername.toLowerCase() === clean
  );
  if (student) {
    const isParent = student.parentUsername.toLowerCase() === clean;
    const stuStories = dbState.stories
      .filter(
        (st) =>
          st.studentId === student.id ||
          st.nationalId.trim().toLowerCase() === student.nationalId.trim().toLowerCase()
      )
      .slice(0, 6)
      .map((st) => `[${st.type.toUpperCase()}] ${st.incidentDate}: ${st.title} (${st.description})`);
    const stuActs = dbState.activities
      .filter((a) => a.studentId === student.id)
      .slice(0, 3)
      .map((a) => `${a.createdAt.slice(0, 10)}: ${a.summary}`);
    return {
      matchedName: isParent ? `Maatii ${student.fullName}` : student.fullName,
      matchedRole: isParent ? 'Maatii Barataa (Parent)' : 'Barataa (Student)',
      matchedNationalId: student.nationalId,
      matchedHistory: [...stuStories, ...stuActs].slice(0, 8),
    };
  }
  return {
    matchedName: `Hin Galmoofne (${usernameOrNid})`,
    matchedRole: 'Nama Alaa / Unknown User',
    matchedHistory: ['Maqaan fayyadamaa kun galmee Winner Country keessa hin jiru.'],
  };
}

function logRecordEvent(params: {
  scope: RecordEventScope;
  eventType: RecordEventType;
  studentId?: string;
  nationalId?: string;
  personName: string;
  title: string;
  description: string;
  location: string;
  recordedBy: string;
  eventDate?: string;
  exactTime?: string;
}): RecordEventItem {
  const now = new Date();
  const entry: RecordEventItem = {
    id: crypto.randomUUID(),
    scope: params.scope,
    eventType: params.eventType,
    studentId: params.studentId,
    nationalId: params.nationalId,
    personName: sanitizeText(params.personName, 120) || 'Unknown',
    title: sanitizeText(params.title, 140),
    description: sanitizeText(params.description, 600),
    location: sanitizeText(params.location, 120) || 'Winner Country Campus',
    eventDate: sanitizeText(params.eventDate, 24) || now.toISOString().slice(0, 10),
    exactTime: sanitizeText(params.exactTime, 20) || getExactTimeStr(now),
    recordedBy: sanitizeText(params.recordedBy, 100) || 'System',
    createdAt: now.toISOString(),
  };
  dbState.recordEvents = [entry, ...(dbState.recordEvents || [])].slice(0, 600);
  return entry;
}

function logAppEnterAlert(params: {
  alertMessage: string;
  enteredUsername: string;
  ipAddress: string;
  userAgent: string;
  locationInfo: string;
  attemptsCount: number;
  penaltyStage: AppEnterPenaltyStage;
  penaltyUntil?: string;
  blocked: boolean;
}): AppEnterAlert {
  const ctx = findMatchedAccountContext(params.enteredUsername);
  const now = new Date();
  const exactTimestamp = `${now.toISOString().slice(0, 10)} ${getExactTimeStr(now)}`;
  const alert: AppEnterAlert = {
    id: crypto.randomUUID(),
    alertMessage: sanitizeText(params.alertMessage, 240),
    enteredUsername: sanitizeText(params.enteredUsername, 80) || 'unknown',
    matchedName: ctx.matchedName,
    matchedRole: ctx.matchedRole,
    matchedNationalId: ctx.matchedNationalId,
    matchedHistory: ctx.matchedHistory,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    locationInfo: params.locationInfo,
    attemptsCount: params.attemptsCount,
    penaltyStage: params.penaltyStage,
    penaltyUntil: params.penaltyUntil,
    blocked: params.blocked,
    resolved: false,
    exactTimestamp,
    createdAt: now.toISOString(),
  };
  dbState.appEnterAlerts = [alert, ...(dbState.appEnterAlerts || [])].slice(0, 300);

  logRecordEvent({
    scope: 'security',
    eventType: 'security_attempt',
    nationalId: ctx.matchedNationalId,
    personName: `${ctx.matchedName} (${params.enteredUsername})`,
    title: `App Enter Security Alert: ${params.penaltyStage.toUpperCase()}`,
    description: `${params.alertMessage} | Bakka: ${params.locationInfo} | IP: ${params.ipAddress} | Sa'aa: ${exactTimestamp}`,
    location: params.locationInfo,
    recordedBy: 'Winner Country App Enter Guard',
    eventDate: now.toISOString().slice(0, 10),
    exactTime: getExactTimeStr(now),
  });

  return alert;
}

function sanitizeAudioDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1_500_000) return undefined;
  const ok = /^data:audio\/(webm|ogg|mp4|mpeg|wav|aac)(;codecs=[^;]+)?;base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  return ok ? trimmed : undefined;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface TokenPayload {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
  teacherId?: string;
  jti: string;
  exp: number;
}

const revokedTokens = new Map<string, number>();

function revokeToken(jti: string | undefined, exp: number): void {
  if (!jti) return;
  const now = Date.now();
  for (const [k, expiry] of revokedTokens.entries()) {
    if (expiry < now) revokedTokens.delete(k);
  }
  revokedTokens.set(jti, exp);
}

function signToken(payload: Omit<TokenPayload, 'exp' | 'jti'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.jti && revokedTokens.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function stripStudentHash(s: StoredStudent): StudentRecord {
  const { passwordHash: _p1, parentPasswordHash: _p2, ...rest } = s;
  return rest;
}

function stripTeacherHash(t: StoredTeacher): TeacherRecord {
  const { passwordHash: _p, ...rest } = t;
  return rest;
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function collectAllUsernames(): Set<string> {
  const set = new Set<string>();
  if (dbState.admin) set.add(dbState.admin.username.toLowerCase());
  dbState.teachers.forEach((t) => set.add(t.username.toLowerCase()));
  dbState.students.forEach((s) => {
    set.add(s.username.toLowerCase());
    set.add(s.parentUsername.toLowerCase());
  });
  return set;
}

function makeUniqueUsername(prefix: string, fullName: string, existingUsernames: Set<string>): string {
  const ascii = fullName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let base = ascii.slice(0, 2).join('.');
  if (!base || base.length < 3) {
    base = 'user';
  }
  const fullBase = prefix ? `${prefix}.${base}` : base;
  let candidate = fullBase.slice(0, 24);
  let counter = 1;
  while (existingUsernames.has(candidate)) {
    candidate = `${fullBase.slice(0, 20)}${counter}`;
    counter++;
  }
  existingUsernames.add(candidate);
  return candidate;
}

function generateReadablePassword(): string {
  const num = crypto.randomInt(1000, 9999);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c1 = chars[crypto.randomInt(0, chars.length)];
  const c2 = chars[crypto.randomInt(0, chars.length)];
  return `${c1}${c2}${num}`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

const ALL_SERVICE_KEYS: PaymentServiceKey[] = [
  'assessment',
  'med_exam',
  'final_exam',
  'roster',
  'edit_access',
];

function getUserBalanceStatus(user: AuthUser): UserBalanceStatus {
  if (user.role === 'admin') {
    return {
      isOwnerFree: true,
      balanceEtb: 0,
      hasRequiredBalance: true,
      requireBalanceGate: false,
      activeServicesCount: ALL_SERVICE_KEYS.length,
    };
  }
  const requireBalanceGate = Boolean(dbState.settings.paymentConfig.requirePaymentForUsers);
  const creditsMap = dbState.settings.walletCredits || {};
  const walletCredit = Number(creditsMap[user.username.toLowerCase()] || 0);
  const paidEtb = dbState.payments
    .filter(
      (p) =>
        p.status === 'active' &&
        (p.userId === user.id || p.username.toLowerCase() === user.username.toLowerCase())
    )
    .reduce((sum, p) => sum + (Number(p.amountEtb) || 0), 0);
  const balanceEtb = Math.round((paidEtb + walletCredit) * 100) / 100;
  const activeServices = getUserActiveServices(user);
  const hasRequiredBalance = !requireBalanceGate || balanceEtb > 0 || activeServices.length > 0;
  return {
    isOwnerFree: false,
    balanceEtb,
    hasRequiredBalance,
    requireBalanceGate,
    activeServicesCount: activeServices.length,
  };
}

function getUserActiveServices(user: AuthUser): PaymentServiceKey[] {
  if (user.role === 'admin' || !dbState.settings.paymentConfig.requirePaymentForUsers) {
    return [...ALL_SERVICE_KEYS];
  }
  const creditsMap = dbState.settings.walletCredits || {};
  const walletCredit = Number(creditsMap[user.username.toLowerCase()] || 0);
  if (walletCredit > 0) {
    return [...ALL_SERVICE_KEYS];
  }
  const unlocked = new Set<PaymentServiceKey>();
  for (const p of dbState.payments) {
    if (
      p.status === 'active' &&
      (p.userId === user.id || p.username.toLowerCase() === user.username.toLowerCase())
    ) {
      p.services.forEach((s) => unlocked.add(s));
    }
  }
  return Array.from(unlocked);
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
}

function requireEditAccess(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Dura seeni.' });
    return;
  }
  if (user.role === 'admin' || !dbState.settings.paymentConfig.requirePaymentForUsers) {
    next();
    return;
  }
  const bal = getUserBalanceStatus(user);
  const services = getUserActiveServices(user);
  if (!bal.hasRequiredBalance || !services.includes('edit_access')) {
    res.status(403).json({
      error:
        'Abbaa Appilikeeshinii (Mitiku Mamo) qofatu zero balance dhaan hojjeta; namni biraan ayyama argachuuf dura Bank Account ykn TeleBirr irratti balance qabaachuu qaba.',
      requiredFeeEtb: 200,
      balanceEtb: bal.balanceEtb,
    });
    return;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Hayyama seensaa hin qabdu. Maaloo dura seeni.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Yeroon seensaa dhumateera. Maaloo irra deebi\'ii seeni.' });
    return;
  }
  if (payload.role === 'student' || payload.role === 'parent') {
    const exists = dbState.students.some((s) => s.id === payload.studentId);
    if (!exists) {
      res.status(401).json({ error: 'Eenyummaan barataa hin argamne.' });
      return;
    }
  } else if (payload.role === 'teacher') {
    const exists = dbState.teachers.some((t) => t.id === payload.teacherId);
    if (!exists) {
      res.status(401).json({ error: 'Eenyummaan barsiisaa hin argamne.' });
      return;
    }
  }
  req.authUser = {
    id: payload.id,
    username: payload.username,
    fullName: payload.fullName,
    role: payload.role,
    studentId: payload.studentId,
    teacherId: payload.teacherId,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    const net = getClientNetworkInfo(req);
    logAppEnterAlert({
      alertMessage: 'Namni hayyama Bulchaa (Admin) hin qabne aangoo Admin seenuu ykn jijjiiruu yaaleera!',
      enteredUsername: req.authUser?.username || 'anonymous',
      ipAddress: net.ipAddress,
      userAgent: net.userAgent,
      locationInfo: net.locationInfo,
      attemptsCount: 1,
      penaltyStage: 'tamper_attempt',
      blocked: false,
    });
    saveDb(dbState);
    res.status(403).json({ error: 'Tajaajila kanaaf aangoon Bulchaa (Admin) barbaachisa.' });
    return;
  }
  next();
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || (req.authUser.role !== 'admin' && req.authUser.role !== 'teacher')) {
    const net = getClientNetworkInfo(req);
    logAppEnterAlert({
      alertMessage: 'Fayyadamaan staff hin taane daangaa Barsiisaa/Bulchaa cabsee seenuu yaaleera!',
      enteredUsername: req.authUser?.username || 'anonymous',
      ipAddress: net.ipAddress,
      userAgent: net.userAgent,
      locationInfo: net.locationInfo,
      attemptsCount: 1,
      penaltyStage: 'tamper_attempt',
      blocked: false,
    });
    saveDb(dbState);
    res.status(403).json({ error: 'Aangoon Bulchaa yookaan Barsiisaa barbaachisa.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.set('etag', 'strong');
  app.disable('x-powered-by');

  // Cross-device CORS, Preflight, security headers, latency telemetry & native gzip compression
  app.use((req, res, next) => {
    const startNs = process.hrtime.bigint();
    const requestOrigin = req.headers.origin;
    res.setHeader('Access-Control-Allow-Origin', requestOrigin || '*');
    res.setHeader('Vary', 'Origin, Accept-Encoding');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Max-Age', '86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    const originalJson = res.json.bind(res);
    if (acceptEncoding.includes('gzip')) {
      res.json = ((body: unknown) => {
        const jsonStr = JSON.stringify(body);
        const buf = Buffer.from(jsonStr, 'utf-8');
        if (buf.length >= 1024 && !res.headersSent) {
          const gz = zlib.gzipSync(buf, { level: 6 });
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Content-Length', String(gz.length));
          serverTelemetry.compressedResponses += 1;
          return res.send(gz);
        }
        return originalJson(body);
      }) as typeof res.json;
    }

    res.on('finish', () => {
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      serverTelemetry.requestsServed += 1;
      serverTelemetry.totalResponseMs += elapsedMs;
    });
    next();
  });

  app.use(express.json({ limit: '15mb' }));

  app.get('/miteeco0949060556', (_req, res) => {
    res.redirect(302, '/');
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const today = new Date().toISOString().slice(0, 10);
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${baseUrl}/</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>daily</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`
    );
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      status: 'active',
      appName: 'Winner Country',
      creatorName: 'Mitiku Mamo',
      host: '0.0.0.0',
      port: PORT,
      devices: ['desktop', 'mobile', 'tablet'],
      version: getEffectiveBuildVersion(),
      uptimeSeconds: Math.round(process.uptime()),
      serverTime: new Date().toISOString(),
    });
  });

  app.get('/api/app/version', (_req, res) => {
    res.json({
      version: getEffectiveBuildVersion(),
      startedAt: SERVER_BOOT_AT,
      serverTime: new Date().toISOString(),
      ideasCount: (dbState.settings.appIdeas || []).length,
    });
  });

  app.get('/api/public/about', (_req, res) => {
    res.json({
      appName: 'Winner Country',
      creatorName: 'Mitiku Mamo',
      appOwnerName:
        dbState.settings.appOwnerName?.trim() ||
        dbState.admin?.fullName ||
        'Mitiku Mamo',
      schoolName: dbState.settings.schoolName,
      subjectName: dbState.settings.subjectName,
      academicYear: dbState.settings.academicYear,
      version: getEffectiveBuildVersion(),
      startedAt: SERVER_BOOT_AT,
    });
  });

  app.get('/api/public/funny', (_req, res) => {
    res.json({
      funnyConfig: dbState.settings.funnyConfig || getDefaultFunnyConfig(),
    });
  });

  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const envConfigured = isEnvAdminConfigured();
    const needsAdminSetup = !envConfigured && dbState.admin === null;
    res.json({
      needsAdminSetup,
      canClaimOwner: dbState.admin === null,
      schoolName: dbState.settings.schoolName,
      subjectName: dbState.settings.subjectName,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    if (dbState.admin !== null) {
      res.status(409).json({ error: 'Bulchaan (Admin) duraanuu qophaa\'eera.' });
      return;
    }
    const username = sanitizeText(req.body?.username, 40).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = sanitizeText(req.body?.fullName, 80) || 'Mitiku Mamo';

    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      res.status(400).json({ error: 'Maqaan fayyadamaa yoo xiqqaate qubee 3 ta\'uu qaba.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Jechi darbii yoo xiqqaate qubee 6 ta\'uu qaba.' });
      return;
    }

    const adminRecord: StoredAdmin = {
      id: 'admin-owner',
      username,
      fullName,
      passwordHash: hashPassword(password),
      updatedAt: new Date().toISOString(),
    };
    dbState.admin = adminRecord;
    saveDb(dbState);

    const user: AuthUser = {
      id: adminRecord.id,
      username: adminRecord.username,
      fullName: adminRecord.fullName,
      role: 'admin',
    };
    res.status(201).json({ token: signToken(user), user, settings: dbState.settings });
  });

  app.post('/api/auth/login', (req, res) => {
    const usernameInput = sanitizeText(req.body?.username, 60).toLowerCase();
    const passwordInput = typeof req.body?.password === 'string' ? req.body.password : '';
    const net = getClientNetworkInfo(req, req.body?.locationHint);

    if (!usernameInput || !passwordInput) {
      res.status(400).json({ error: 'Maaloo maqaa fayyadamaa fi jecha darbii galchi.' });
      return;
    }

    if (!dbState.loginSecurityStates) dbState.loginSecurityStates = {};
    const stateKey = usernameInput;
    const secState: LoginSecurityState = dbState.loginSecurityStates[stateKey] || {
      key: stateKey,
      username: usernameInput,
      failPhaseCount: 0,
      penaltyTier: 0,
      blocked: false,
      lastIp: net.ipAddress,
      lastUserAgent: net.userAgent,
      lastLocation: net.locationInfo,
      updatedAt: new Date().toISOString(),
    };

    const nowMs = Date.now();
    secState.lastIp = net.ipAddress;
    secState.lastUserAgent = net.userAgent;
    secState.lastLocation = net.locationInfo;

    const clearLockoutState = () => {
      if (dbState.loginSecurityStates[stateKey]) {
        dbState.loginSecurityStates[stateKey] = {
          ...dbState.loginSecurityStates[stateKey],
          failPhaseCount: 0,
          penaltyTier: 0,
          penaltyUntil: undefined,
          blocked: false,
          updatedAt: new Date().toISOString(),
        };
        saveDb(dbState);
      }
    };

    // 0. Always allow App Owner (Admin) in if their genuine password matches, even if brute-force attempts previously triggered a lockout
    if (dbState.admin) {
      if (
        timingSafeStringMatch(usernameInput, dbState.admin.username.toLowerCase()) &&
        verifyPassword(passwordInput, dbState.admin.passwordHash)
      ) {
        clearLockoutState();
        const user: AuthUser = {
          id: dbState.admin.id,
          username: dbState.admin.username,
          fullName: dbState.admin.fullName || 'Mitiku Mamo',
          role: 'admin',
        };
        res.json({
          token: signToken(user),
          user,
          settings: dbState.settings,
          balanceStatus: getUserBalanceStatus(user),
          activeServices: getUserActiveServices(user),
        });
        return;
      }
    }
    if (isEnvAdminConfigured()) {
      const envUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
      const envPass = process.env.ADMIN_PASSWORD || '';
      if (timingSafeStringMatch(usernameInput, envUser) && timingSafeStringMatch(passwordInput, envPass)) {
        clearLockoutState();
        const user: AuthUser = {
          id: 'admin-owner',
          username: envUser,
          fullName: dbState.admin?.fullName || dbState.settings.appOwnerName || 'Mitiku Mamo',
          role: 'admin',
        };
        res.json({
          token: signToken(user),
          user,
          settings: dbState.settings,
          balanceStatus: getUserBalanceStatus(user),
          activeServices: getUserActiveServices(user),
        });
        return;
      }
    }

    if (secState.blocked) {
      logAppEnterAlert({
        alertMessage: 'Namni akkaawuntiin isaa cufame (BLOCKED) irra deebi\'ee seenuu yaalaa jira!',
        enteredUsername: usernameInput,
        ipAddress: net.ipAddress,
        userAgent: net.userAgent,
        locationInfo: net.locationInfo,
        attemptsCount: secState.failPhaseCount,
        penaltyStage: 'blocked',
        blocked: true,
      });
      dbState.loginSecurityStates[stateKey] = secState;
      saveDb(dbState);
      res.status(403).json({
        error:
          'Akkaawuntiin kun sababa irra deddeebiin dogoggoraatiin cufameera (BLOCKED). Bulchaan (Admin) App Enter keessaa hanga banutti seenuun hin danda\'amu.',
        blocked: true,
      });
      return;
    }

    if (secState.penaltyUntil) {
      const untilMs = new Date(secState.penaltyUntil).getTime();
      if (untilMs > nowMs) {
        const remSec = Math.ceil((untilMs - nowMs) / 1000);
        const remMin = Math.floor(remSec / 60);
        const remSecOnly = remSec % 60;
        const stage: AppEnterPenaltyStage = secState.penaltyTier >= 2 ? 'penalty_2h' : 'penalty_10m';
        logAppEnterAlert({
          alertMessage: `Namni adabbii yeroo keessa jiru (${stage === 'penalty_2h' ? '2:00' : '10m'}) seenuu yaalaa jira!`,
          enteredUsername: usernameInput,
          ipAddress: net.ipAddress,
          userAgent: net.userAgent,
          locationInfo: net.locationInfo,
          attemptsCount: secState.failPhaseCount,
          penaltyStage: stage,
          penaltyUntil: secState.penaltyUntil,
          blocked: false,
        });
        dbState.loginSecurityStates[stateKey] = secState;
        saveDb(dbState);
        res.status(429).json({
          error: `Yeroo adabbii keessa jirta: ${remMin}m ${remSecOnly}s booda irra deebi'ii yaali.`,
          penaltyUntil: secState.penaltyUntil,
          penaltyTier: secState.penaltyTier,
        });
        return;
      }
    }

    // 2. Teacher check
    const teacher = dbState.teachers.find((t) => t.username.toLowerCase() === usernameInput);
    if (teacher && verifyPassword(passwordInput, teacher.passwordHash)) {
      clearLockoutState();
      const user: AuthUser = {
        id: teacher.id,
        username: teacher.username,
        fullName: teacher.fullName,
        role: 'teacher',
        teacherId: teacher.id,
      };
      res.json({ token: signToken(user), user, settings: dbState.settings });
      return;
    }

    // 3. Student check
    const student = dbState.students.find((s) => s.username.toLowerCase() === usernameInput);
    if (student && verifyPassword(passwordInput, student.passwordHash)) {
      clearLockoutState();
      student.lastOnlineAt = new Date().toISOString();
      student.onlineCheckInDate = todayDateStr();
      saveDb(dbState);

      const user: AuthUser = {
        id: student.id,
        username: student.username,
        fullName: student.fullName,
        role: 'student',
        studentId: student.id,
      };
      res.json({ token: signToken(user), user, settings: dbState.settings });
      return;
    }

    // 4. Parent check
    const parentOfStudent = dbState.students.find(
      (s) => s.parentUsername.toLowerCase() === usernameInput
    );
    if (parentOfStudent && verifyPassword(passwordInput, parentOfStudent.parentPasswordHash)) {
      clearLockoutState();
      const user: AuthUser = {
        id: `parent-${parentOfStudent.id}`,
        username: parentOfStudent.parentUsername,
        fullName: `Maatii ${parentOfStudent.fullName}`,
        role: 'parent',
        studentId: parentOfStudent.id,
      };
      res.json({ token: signToken(user), user, settings: dbState.settings });
      return;
    }

    // Wrong credentials -> Progressive Lockout State Machine (4 -> 10m -> 3 -> 2h -> 1 -> Blocked)
    secState.failPhaseCount += 1;
    secState.updatedAt = new Date().toISOString();
    let penaltyStage: AppEnterPenaltyStage = 'warning';
    let clientErrorMsg = 'Maqaan fayyadamaa yookaan jechi darbii sirrii miti.';
    let httpStatus = 401;

    if (secState.penaltyTier === 0) {
      if (secState.failPhaseCount >= 4) {
        secState.penaltyTier = 1;
        secState.failPhaseCount = 0;
        secState.penaltyUntil = new Date(nowMs + 10 * 60 * 1000).toISOString();
        penaltyStage = 'penalty_10m';
        httpStatus = 429;
        clientErrorMsg =
          'Si\'a 4 dogoggorteetta! Sababa nageenyaatiif daqiiqaa 10 (10m) adabamteetta.';
      } else {
        const remaining = 4 - secState.failPhaseCount;
        clientErrorMsg = `Maqaan ykn jechi darbii sirrii miti. Adabbii daqiiqaa 10 dura carraan ${remaining} si hafeera.`;
      }
    } else if (secState.penaltyTier === 1) {
      if (secState.failPhaseCount >= 3) {
        secState.penaltyTier = 2;
        secState.failPhaseCount = 0;
        secState.penaltyUntil = new Date(nowMs + 2 * 60 * 60 * 1000).toISOString();
        penaltyStage = 'penalty_2h';
        httpStatus = 429;
        clientErrorMsg =
          'Daqiiqaa 10 boodas si\'a 3 dogoggorteetta! Sa\'aatii lama (2:00) adabamteetta.';
      } else {
        const remaining = 3 - secState.failPhaseCount;
        clientErrorMsg = `Maqaan ykn jechi darbii sirrii miti. Adabbii sa'aatii 2 dura carraan ${remaining} si hafeera.`;
      }
    } else if (secState.penaltyTier >= 2) {
      secState.penaltyTier = 3;
      secState.failPhaseCount = 0;
      secState.penaltyUntil = undefined;
      secState.blocked = true;
      penaltyStage = 'blocked';
      httpStatus = 403;
      clientErrorMsg =
        'Carraa dhumaa (1) dogoggorteetta! Akkaawuntiin kun guutummaatti cufameera (BLOCKED) hanga Bulchaan (Admin) banutti.';
    }

    dbState.loginSecurityStates[stateKey] = secState;
    logAppEnterAlert({
      alertMessage:
        secState.blocked
          ? 'Namni application kee cabsee seenuuf yaalee guutummaatti BLOCK ta\'eera!'
          : 'Namni application kee seenuuf yaalaa jira (Password / Username dogoggoraa)!',
      enteredUsername: usernameInput,
      ipAddress: net.ipAddress,
      userAgent: net.userAgent,
      locationInfo: net.locationInfo,
      attemptsCount: secState.failPhaseCount,
      penaltyStage,
      penaltyUntil: secState.penaltyUntil,
      blocked: secState.blocked,
    });
    saveDb(dbState);

    res.status(httpStatus).json({
      error: clientErrorMsg,
      penaltyStage,
      penaltyUntil: secState.penaltyUntil,
      blocked: secState.blocked,
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const fullName = sanitizeText(req.body?.fullName, 100);
    const username = sanitizeText(req.body?.username, 40).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const subject = sanitizeText(req.body?.subject, 80) || dbState.settings.subjectName;
    const phone = sanitizeText(req.body?.phone, 40);

    if (!fullName) {
      res.status(400).json({ error: 'Maqaa guutuu galchi.' });
      return;
    }
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      res.status(400).json({ error: 'Username yoo xiqqaate qubee 3 (a-z, 0-9, ., _) ta\'uu qaba.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Jechi darbii yoo xiqqaate qubee 6 ta\'uu qaba.' });
      return;
    }
    const existing = collectAllUsernames();
    if (existing.has(username)) {
      res.status(409).json({ error: 'Username kun duraan qabameera. Kan biraa filadhu.' });
      return;
    }

    const now = new Date().toISOString();
    const teacherCode = `USR-${String(dbState.teachers.length + 1).padStart(3, '0')}`;
    const stored: StoredTeacher = {
      id: crypto.randomUUID(),
      teacherCode,
      fullName,
      subject,
      phone,
      username,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now,
    };
    dbState.teachers.push(stored);
    saveDb(dbState);

    const user: AuthUser = {
      id: stored.id,
      username: stored.username,
      fullName: stored.fullName,
      role: 'teacher',
      teacherId: stored.id,
    };
    res.status(201).json({ token: signToken(user), user, settings: dbState.settings });
  });

  app.post('/api/auth/logout', (req, res) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const payload = verifyToken(token);
      if (payload) {
        revokeToken(payload.jti, payload.exp);
      }
    }
    res.json({ ok: true, loggedOutAt: new Date().toISOString() });
  });

  // Verify App Owner (Mitiku Mamo) if logged in under a non-admin session and grant 0 ETB Free Owner Permissions
  app.post('/api/auth/verify-owner-access', requireAuth, (req: AuthedRequest, res) => {
    const currentUser = req.authUser!;
    const verificationKey = sanitizeText(req.body?.verificationKey, 120).toLowerCase();
    const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';

    if (!verificationKey) {
      res.status(400).json({ error: 'Maaloo Email Abbaa Appilikeeshinii (mitmamo84@gmail.com) galchi.' });
      return;
    }

    const ownerEmail = (dbState.settings.ownerEmail || 'mitmamo84@gmail.com').trim().toLowerCase();
    const customRecovery = (dbState.settings.ownerRecoveryCode || '').trim().toLowerCase();
    const emailMatched =
      verificationKey === ownerEmail ||
      verificationKey === 'mitmamo84@gmail.com' ||
      (customRecovery.length >= 3 && verificationKey === customRecovery);

    if (!emailMatched) {
      res.status(403).json({ error: 'Email ykn Recovery Code Abbaa Appilikeeshinii sirrii miti.' });
      return;
    }

    if (dbState.admin !== null) {
      const passwordMatched =
        (adminPassword && verifyPassword(adminPassword, dbState.admin.passwordHash)) ||
        (customRecovery.length >= 3 && verificationKey === customRecovery);
      if (!passwordMatched) {
        res.status(403).json({
          error: 'Password Bulchaa (Admin) sirrii galchi ykn tab Login -> Forgot Pass/User fayyadami.',
        });
        return;
      }
    } else if (!isEnvAdminConfigured()) {
      // First-time claim directly for the verified owner
      dbState.admin = {
        id: 'admin-owner',
        username: currentUser.username,
        fullName: dbState.settings.appOwnerName || 'Mitiku Mamo',
        passwordHash: hashPassword(adminPassword && adminPassword.length >= 6 ? adminPassword : crypto.randomUUID()),
        updatedAt: new Date().toISOString(),
      };
      saveDb(dbState);
    }

    const ownerUser: AuthUser = {
      id: dbState.admin?.id || 'admin-owner',
      username: dbState.admin?.username || currentUser.username,
      fullName: dbState.admin?.fullName || 'Mitiku Mamo',
      role: 'admin',
    };

    res.json({
      ok: true,
      token: signToken(ownerUser),
      user: ownerUser,
      settings: dbState.settings,
      balanceStatus: getUserBalanceStatus(ownerUser),
      activeServices: getUserActiveServices(ownerUser),
    });
  });

  // Pre-Login Forgot Password & Username recovery + credential reset
  app.post('/api/auth/forgot-reset', (req, res) => {
    const role = (sanitizeText(req.body?.role, 20) || 'admin') as UserRole;
    const verificationKey = sanitizeText(req.body?.verificationKey, 120);
    const oldIdentifier = sanitizeText(req.body?.oldIdentifier, 100).toLowerCase();
    const newUsername = sanitizeText(req.body?.newUsername, 40).toLowerCase();
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verificationKey) {
      res.status(400).json({ error: 'Maaloo ragaa mirkaneessaa (Email/Recovery Code/National ID) galchi.' });
      return;
    }
    if (newUsername.length < 3 || !/^[a-z0-9._-]+$/.test(newUsername)) {
      res.status(400).json({ error: 'Username haaraan yoo xiqqaate qubee 3 (a-z, 0-9, ., _) ta\'uu qaba.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password haaraan yoo xiqqaate qubee 6 ta\'uu qaba.' });
      return;
    }

    const vLower = verificationKey.trim().toLowerCase();
    const allNames = collectAllUsernames();

    if (role === 'admin') {
      const ownerEmail = (dbState.settings.ownerEmail || 'mitmamo84@gmail.com').trim().toLowerCase();
      const customRecovery = (dbState.settings.ownerRecoveryCode || '').trim().toLowerCase();
      const adminFullName = (dbState.admin?.fullName || 'Mitiku Mamo').trim().toLowerCase();
      const verified =
        vLower === ownerEmail ||
        vLower === 'mitmamo84@gmail.com' ||
        vLower === 'mitiku mamo' ||
        vLower === adminFullName ||
        (customRecovery.length >= 3 && vLower === customRecovery);

      if (!verified) {
        res.status(403).json({
          error: 'Mirkaneessi Abbaa Appilikeeshinii (Email ykn Recovery Code) hin mirkanoofne.',
        });
        return;
      }

      const oldUser = dbState.admin?.username?.toLowerCase();
      if (newUsername !== oldUser && allNames.has(newUsername)) {
        res.status(409).json({ error: 'Username haaraan kun fayyadamaa biraan qabameera.' });
        return;
      }

      const now = new Date().toISOString();
      if (!dbState.admin) {
        dbState.admin = {
          id: 'admin-owner',
          username: newUsername,
          fullName: dbState.settings.appOwnerName?.trim() || 'Mitiku Mamo',
          passwordHash: hashPassword(newPassword),
          updatedAt: now,
        };
      } else {
        dbState.admin.username = newUsername;
        dbState.admin.passwordHash = hashPassword(newPassword);
        dbState.admin.updatedAt = now;
      }
      if (dbState.loginSecurityStates) {
        if (oldUser) delete dbState.loginSecurityStates[oldUser];
        delete dbState.loginSecurityStates[newUsername];
      }
      recordProtocolEvent(
        'Pre-Login Recovery',
        'OWNER_FORGOT_RESET',
        `Abbaan Appilikeeshinii (${dbState.admin.fullName}) Forgot Password & Username fayyadamuun credential haaraa qopheesse.`,
        dbState.admin.fullName,
        'admin'
      );
      saveDb(dbState);

      const authUser: AuthUser = {
        id: dbState.admin.id,
        username: dbState.admin.username,
        fullName: dbState.admin.fullName,
        role: 'admin',
      };
      res.json({
        ok: true,
        token: signToken(authUser),
        user: authUser,
        settings: dbState.settings,
      });
      return;
    }

    if (role === 'teacher') {
      const teacher = dbState.teachers.find(
        (t) =>
          (oldIdentifier &&
            (t.username.toLowerCase() === oldIdentifier ||
              t.teacherCode.toLowerCase() === oldIdentifier ||
              t.fullName.toLowerCase() === oldIdentifier)) ||
          t.teacherCode.toLowerCase() === vLower ||
          (t.phone && t.phone.trim().toLowerCase() === vLower)
      );
      const valid =
        teacher &&
        (teacher.teacherCode.toLowerCase() === vLower ||
          (teacher.phone && teacher.phone.trim().toLowerCase() === vLower) ||
          teacher.fullName.trim().toLowerCase() === vLower);
      if (!teacher || !valid) {
        res.status(403).json({
          error: 'Mirkaneessi barsiisaa hin milkoofne (Teacher Code ykn Lakkoofsa Bilbilaa sirrii galchi).',
        });
        return;
      }
      if (newUsername !== teacher.username.toLowerCase() && allNames.has(newUsername)) {
        res.status(409).json({ error: 'Username haaraan kun fayyadamaa biraan qabameera.' });
        return;
      }
      const oldU = teacher.username.toLowerCase();
      teacher.username = newUsername;
      teacher.passwordHash = hashPassword(newPassword);
      teacher.updatedAt = new Date().toISOString();
      if (dbState.loginSecurityStates) {
        delete dbState.loginSecurityStates[oldU];
        delete dbState.loginSecurityStates[newUsername];
      }
      saveDb(dbState);
      const authUser: AuthUser = {
        id: teacher.id,
        username: teacher.username,
        fullName: teacher.fullName,
        role: 'teacher',
        teacherId: teacher.id,
      };
      res.json({ ok: true, token: signToken(authUser), user: authUser, settings: dbState.settings });
      return;
    }

    // student or parent recovery via National ID / Student Code
    const student = dbState.students.find(
      (s) =>
        s.nationalId.trim().toLowerCase() === vLower ||
        s.studentCode.trim().toLowerCase() === vLower ||
        (oldIdentifier &&
          (s.username.toLowerCase() === oldIdentifier ||
            s.parentUsername.toLowerCase() === oldIdentifier ||
            s.nationalId.trim().toLowerCase() === oldIdentifier))
    );
    const verifiedStu =
      student &&
      (student.nationalId.trim().toLowerCase() === vLower ||
        student.studentCode.trim().toLowerCase() === vLower);
    if (!student || !verifiedStu) {
      res.status(403).json({
        error: 'National ID ykn Student Code sirrii galchuun mirkaneessi.',
      });
      return;
    }

    const isParentRole = role === 'parent';
    const currentU = (isParentRole ? student.parentUsername : student.username).toLowerCase();
    if (newUsername !== currentU && allNames.has(newUsername)) {
      res.status(409).json({ error: 'Username haaraan kun fayyadamaa biraan qabameera.' });
      return;
    }
    if (isParentRole) {
      student.parentUsername = newUsername;
      student.parentPasswordHash = hashPassword(newPassword);
    } else {
      student.username = newUsername;
      student.passwordHash = hashPassword(newPassword);
    }
    student.updatedAt = new Date().toISOString();
    if (dbState.loginSecurityStates) {
      delete dbState.loginSecurityStates[currentU];
      delete dbState.loginSecurityStates[newUsername];
    }
    saveDb(dbState);
    const authUser: AuthUser = {
      id: isParentRole ? `parent-${student.id}` : student.id,
      username: newUsername,
      fullName: isParentRole ? `Maatii ${student.fullName}` : student.fullName,
      role: isParentRole ? 'parent' : 'student',
      studentId: student.id,
    };
    res.json({ ok: true, token: signToken(authUser), user: authUser, settings: dbState.settings });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.authUser, settings: dbState.settings });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const newUsername = sanitizeText(req.body?.newUsername, 40).toLowerCase();

    if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
      res.status(400).json({ error: 'Jechi darbii haaraan yoo xiqqaate qubee 6 ta\'uu qaba.' });
      return;
    }

    const user = req.authUser!;
    if (user.role === 'admin') {
      if (isEnvAdminConfigured()) {
        res.status(400).json({ error: 'Jechi darbii bulchaa Secrets/Env keessaa to\'atama.' });
        return;
      }
      if (!dbState.admin || !verifyPassword(currentPassword, dbState.admin.passwordHash)) {
        res.status(401).json({ error: 'Jechi darbii ammaa sirrii miti.' });
        return;
      }
      if (newUsername) {
        if (newUsername.length < 3 || !/^[a-z0-9._-]+$/.test(newUsername)) {
          res.status(400).json({ error: 'Maqaan fayyadamaa sirrii miti.' });
          return;
        }
        dbState.admin.username = newUsername;
      }
      if (newPassword) {
        dbState.admin.passwordHash = hashPassword(newPassword);
      }
      dbState.admin.updatedAt = new Date().toISOString();
      saveDb(dbState);
      const updatedUser: AuthUser = {
        id: dbState.admin.id,
        username: dbState.admin.username,
        fullName: dbState.admin.fullName,
        role: 'admin',
      };
      res.json({ ok: true, user: updatedUser, token: signToken(updatedUser) });
      return;
    }

    if (user.role === 'teacher') {
      const teacher = dbState.teachers.find((t) => t.id === user.teacherId);
      if (!teacher || !verifyPassword(currentPassword, teacher.passwordHash)) {
        res.status(401).json({ error: 'Jechi darbii ammaa sirrii miti.' });
        return;
      }
      if (!newPassword) {
        res.status(400).json({ error: 'Jecha darbii haaraa galchi.' });
        return;
      }
      teacher.passwordHash = hashPassword(newPassword);
      teacher.updatedAt = new Date().toISOString();
      saveDb(dbState);
      res.json({ ok: true });
      return;
    }

    if (user.role === 'parent') {
      const student = dbState.students.find((s) => s.id === user.studentId);
      if (!student || !verifyPassword(currentPassword, student.parentPasswordHash)) {
        res.status(401).json({ error: 'Jechi darbii ammaa sirrii miti.' });
        return;
      }
      if (!newPassword) {
        res.status(400).json({ error: 'Jecha darbii haaraa galchi.' });
        return;
      }
      student.parentPasswordHash = hashPassword(newPassword);
      student.updatedAt = new Date().toISOString();
      saveDb(dbState);
      res.json({ ok: true });
      return;
    }

    if (!dbState.settings.allowStudentPasswordChange) {
      res.status(403).json({ error: 'Bulchaan jijjiirraa jecha darbii barataa cufeera.' });
      return;
    }
    const student = dbState.students.find((s) => s.id === user.studentId);
    if (!student || !verifyPassword(currentPassword, student.passwordHash)) {
      res.status(401).json({ error: 'Jechi darbii ammaa sirrii miti.' });
      return;
    }
    if (!newPassword) {
      res.status(400).json({ error: 'Jecha darbii haaraa galchi.' });
      return;
    }
    student.passwordHash = hashPassword(newPassword);
    student.updatedAt = new Date().toISOString();
    saveDb(dbState);
    res.json({ ok: true });
  });

  // ---------------- STAFF (ADMIN + TEACHER) DASHBOARD ----------------

  app.get('/api/admin/dashboard', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const activeServices = getUserActiveServices(user);
    const balanceStatus = getUserBalanceStatus(user);
    const visiblePayments =
      user.role === 'admin'
        ? dbState.payments
        : dbState.payments.filter(
            (p) => p.userId === user.id || p.username.toLowerCase() === user.username.toLowerCase()
          );

    res.json({
      settings: dbState.settings,
      teachers: dbState.teachers.map(stripTeacherHash),
      students: dbState.students.map(stripStudentHash),
      attendance: dbState.attendance,
      activities: dbState.activities,
      errorReports: dbState.errorReports,
      chatMessages: dbState.chatMessages,
      stories: dbState.stories,
      teacherConducts: dbState.teacherConducts,
      registrations: dbState.registrations,
      payments: visiblePayments,
      activeServices,
      balanceStatus,
      libraryItems: dbState.libraryItems,
      protocolLogs: dbState.protocolLogs || [],
      recordEvents: dbState.recordEvents || [],
      appEnterAlerts: user.role === 'admin' ? dbState.appEnterAlerts || [] : [],
      neteNotes: dbState.neteNotes || [],
      loginSecurityStates: user.role === 'admin' ? dbState.loginSecurityStates || {} : {},
      sufficientLogs: dbState.sufficientLogs || [],
    });
  });

  // ---------------- TEACHER MANAGEMENT (ADMIN ONLY) ----------------

  app.post('/api/admin/teachers', requireAuth, requireAdmin, (req, res) => {
    const fullName = sanitizeText(req.body?.fullName, 100);
    const subject = sanitizeText(req.body?.subject, 80) || dbState.settings.subjectName;
    const phone = sanitizeText(req.body?.phone, 40);
    const roleTitle = sanitizeText(req.body?.roleTitle, 80) || 'Barsiisaa';
    const department = sanitizeText(req.body?.department, 80);
    if (!fullName) {
      res.status(400).json({ error: 'Maqaa barsiisaa galchi.' });
      return;
    }

    const existingUsernames = collectAllUsernames();
    const requestedUsername = sanitizeText(req.body?.username, 40).toLowerCase();
    const username =
      requestedUsername && !existingUsernames.has(requestedUsername)
        ? requestedUsername
        : makeUniqueUsername('bars', fullName, existingUsernames);

    const password =
      typeof req.body?.password === 'string' && req.body.password.trim().length >= 4
        ? req.body.password.trim().slice(0, 64)
        : generateReadablePassword();

    const teacherCode = `TCH-${String(dbState.teachers.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const stored: StoredTeacher = {
      id: crypto.randomUUID(),
      teacherCode,
      fullName,
      subject,
      phone,
      roleTitle,
      department,
      status: 'active',
      username,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now,
    };

    dbState.teachers.push(stored);
    saveDb(dbState);

    const credential: GeneratedTeacherCredential = {
      teacherId: stored.id,
      teacherCode: stored.teacherCode,
      fullName: stored.fullName,
      subject: stored.subject,
      username: stored.username,
      temporaryPassword: password,
    };

    res.status(201).json({ teacher: stripTeacherHash(stored), credential });
  });

  app.delete('/api/admin/teachers/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = dbState.teachers.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Barsiisaan hin argamne.' });
      return;
    }
    dbState.teachers.splice(idx, 1);
    saveDb(dbState);
    res.json({ ok: true });
  });

  app.post('/api/admin/teachers/:id/reset-password', requireAuth, requireAdmin, (req, res) => {
    const teacher = dbState.teachers.find((t) => t.id === req.params.id);
    if (!teacher) {
      res.status(404).json({ error: 'Barsiisaan hin argamne.' });
      return;
    }
    const newPass = generateReadablePassword();
    teacher.passwordHash = hashPassword(newPass);
    teacher.updatedAt = new Date().toISOString();
    saveDb(dbState);

    res.json({
      credential: {
        teacherId: teacher.id,
        teacherCode: teacher.teacherCode,
        fullName: teacher.fullName,
        subject: teacher.subject,
        username: teacher.username,
        temporaryPassword: newPass,
      } satisfies GeneratedTeacherCredential,
    });
  });

  // ---------------- STUDENT MANAGEMENT (STAFF) ----------------

  app.post('/api/admin/students/bulk-import', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const targetColumnId = sanitizeText(req.body?.targetColumnId, 40);
    const defaultPassword =
      typeof req.body?.defaultPassword === 'string' && req.body.defaultPassword.trim().length >= 4
        ? req.body.defaultPassword.trim().slice(0, 64)
        : '';

    if (rows.length === 0 || rows.length > 500) {
      res.status(400).json({ error: 'Maaloo maqaa barataa 1 hanga 500 gidduu galchi.' });
      return;
    }

    const existingUsernames = collectAllUsernames();
    const createdStudents: StudentRecord[] = [];
    const credentials: GeneratedCredential[] = [];
    let nextNum = dbState.students.length + 1;

    for (const rawRow of rows) {
      const fullName = sanitizeText(rawRow?.fullName, 100);
      if (!fullName) continue;

      const rawScores: number[] = Array.isArray(rawRow?.parsedScores)
        ? rawRow.parsedScores.map((n: unknown) => Number(n)).filter((n: number) => !Number.isNaN(n) && n >= 0)
        : [];

      const scores: Record<string, number> = {};
      for (const col of dbState.settings.columns) {
        scores[col.id] = 0;
      }

      if (rawScores.length === 1 && targetColumnId && targetColumnId !== 'auto') {
        const col = dbState.settings.columns.find((c) => c.id === targetColumnId);
        if (col) {
          // Verbatim score preservation: never alter or clamp pasted scores
          scores[col.id] = rawScores[0];
        }
      } else if (rawScores.length > 0) {
        dbState.settings.columns.forEach((col, idx) => {
          if (idx < rawScores.length) {
            scores[col.id] = rawScores[idx];
          }
        });
      }

      const studentCode = `STU-${String(nextNum).padStart(3, '0')}`;
      const nationalId =
        sanitizeText(rawRow?.nationalId, 32) || `NID-${String(1000 + nextNum)}`;
      nextNum++;

      const username = makeUniqueUsername('', fullName, existingUsernames);
      const parentUsername = makeUniqueUsername('maatii', fullName, existingUsernames);
      const tempPass = defaultPassword || generateReadablePassword();
      const parentPass = generateReadablePassword();
      const now = new Date().toISOString();
      const id = crypto.randomUUID();

      const genderVal: StudentGender = rawRow?.gender === 'F' ? 'F' : 'M';
      const cond1: ConductGrade | '' =
        rawRow?.conductSem1 && ['A', 'B', 'C', 'D'].includes(String(rawRow.conductSem1))
          ? (String(rawRow.conductSem1) as ConductGrade)
          : 'A';
      const cond2: ConductGrade | '' =
        rawRow?.conductSem2 && ['A', 'B', 'C', 'D'].includes(String(rawRow.conductSem2))
          ? (String(rawRow.conductSem2) as ConductGrade)
          : '';
      const absNum = Number(rawRow?.absences);
      const rosterNoteStr = sanitizeText(rawRow?.rosterNote, 200);

      const stored: StoredStudent = {
        id,
        studentCode,
        nationalId,
        fullName,
        gender: genderVal,
        username,
        parentUsername,
        stream: dbState.settings.activeStream,
        passwordHash: hashPassword(tempPass),
        parentPasswordHash: hashPassword(parentPass),
        scores,
        subjectScores: {},
        conduct: "Baay'ee Gaarii / Very Good",
        conductSem1: cond1,
        conductSem2: cond2,
        absencesSem1: !Number.isNaN(absNum) && absNum >= 0 ? Math.round(absNum) : 0,
        absencesSem2: 0,
        rosterNotes: rosterNoteStr ? [rosterNoteStr] : [],
        createdAt: now,
        updatedAt: now,
      };
      dbState.students.push(stored);
      createdStudents.push(stripStudentHash(stored));
      credentials.push({
        studentId: id,
        studentCode,
        nationalId,
        fullName,
        username,
        temporaryPassword: tempPass,
        parentUsername,
        parentTemporaryPassword: parentPass,
      });
    }

    saveDb(dbState);
    res.status(201).json({
      students: createdStudents,
      credentials,
    });
  });

  app.post('/api/admin/students/seed-demo', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    if (dbState.students.length > 0) {
      res.status(409).json({ error: 'Barattoonni duraanuu galmaa\'aniiru.' });
      return;
    }

    const sampleData = [
      { fullName: 'Caalaa Bultii', gender: 'M' as StudentGender, nationalId: 'ET-104201', scores: [5, 5, 9, 9], att: 'online' as AttendanceStatus },
      { fullName: 'Bontuu Toleeraa', gender: 'F' as StudentGender, nationalId: 'ET-104202', scores: [4, 5, 8, 8], att: 'present' as AttendanceStatus },
      { fullName: 'Dabalaa Guutaa', gender: 'M' as StudentGender, nationalId: 'ET-104203', scores: [4, 4, 7, 7], att: 'online' as AttendanceStatus },
      { fullName: 'Lalistuu Raggaasaa', gender: 'F' as StudentGender, nationalId: 'ET-104204', scores: [4, 4, 5, 6], att: 'present' as AttendanceStatus },
      { fullName: 'Gammachuu Dhaabaa', gender: 'M' as StudentGender, nationalId: 'ET-104205', scores: [3, 4, 4, 4], att: 'online' as AttendanceStatus },
      { fullName: 'Chaltuu Waqjiraa', gender: 'F' as StudentGender, nationalId: 'ET-104206', scores: [3, 3, 4, 4], att: 'late' as AttendanceStatus },
      { fullName: 'Tolasaa Moosisaa', gender: 'M' as StudentGender, nationalId: 'ET-104207', scores: [2, 3, 4, 3], att: 'present' as AttendanceStatus },
      { fullName: 'Sifan Abdataa', gender: 'F' as StudentGender, nationalId: 'ET-104208', scores: [2, 2, 3, 3], att: 'online' as AttendanceStatus },
      { fullName: 'Bilisummaa Fayyisaa', gender: 'F' as StudentGender, nationalId: 'ET-104209', scores: [2, 2, 2, 3], att: 'absent' as AttendanceStatus },
      { fullName: 'Mootii Nagaa', gender: 'M' as StudentGender, nationalId: 'ET-104210', scores: [1, 2, 2, 2], att: 'absent' as AttendanceStatus },
    ];

    const existingUsernames = collectAllUsernames();
    const credentials: GeneratedCredential[] = [];
    const now = new Date().toISOString();
    const today = todayDateStr();

    sampleData.forEach((item, idx) => {
      const studentCode = `STU-${String(idx + 1).padStart(3, '0')}`;
      const username = makeUniqueUsername('', item.fullName, existingUsernames);
      const parentUsername = makeUniqueUsername('maatii', item.fullName, existingUsernames);
      const tempPass = generateReadablePassword();
      const parentPass = generateReadablePassword();
      const id = crypto.randomUUID();
      const scores: Record<string, number> = {};
      dbState.settings.columns.forEach((col, cIdx) => {
        scores[col.id] = item.scores[cIdx] ?? 0;
      });

      const activeStream = dbState.settings.activeStream || 'grade10';
      const streamSubjects = dbState.settings.subjectsByStream?.[activeStream] || [];
      const basePct =
        (item.scores.reduce((a, b) => a + b, 0) /
          Math.max(1, dbState.settings.columns.reduce((a, c) => a + c.maxScore, 0))) *
        100;
      const subjectScores: Record<string, number> = {};
      streamSubjects.forEach((sub, sIdx) => {
        const offset = ((idx + sIdx) % 7) - 3;
        const pct = Math.max(25, Math.min(99, Math.round(basePct + offset)));
        subjectScores[sub.id] = Math.round(((pct / 100) * (sub.maxScore || 100)) * 10) / 10;
      });

      const semester1: SemesterScores = {
        components: {
          classWork: Math.min(3, Math.round((basePct / 100) * 3 * 10) / 10),
          homework: Math.min(3, Math.round((basePct / 100) * 3 * 10) / 10),
          groupWork: Math.min(4, Math.round((basePct / 100) * 4 * 10) / 10),
          classActivity: Math.min(4, Math.round((basePct / 100) * 4 * 10) / 10),
          practicalWork: Math.min(5, Math.round((basePct / 100) * 5 * 10) / 10),
          assignment: Math.min(5, Math.round((basePct / 100) * 5 * 10) / 10),
          projectWork: Math.min(4, Math.round((basePct / 100) * 4 * 10) / 10),
          fieldWork: Math.min(4, Math.round((basePct / 100) * 4 * 10) / 10),
          medExam: Math.min(20, Math.round((basePct / 100) * 20 * 10) / 10),
          finalExam: Math.min(40, Math.round((basePct / 100) * 40 * 10) / 10),
        },
        scale52To60: false,
      };
      const sem2Pct = Math.min(99, Math.max(30, basePct + (idx % 2 === 0 ? 3 : -2)));
      const semester2: SemesterScores = {
        components: {
          classWork: Math.min(3, Math.round((sem2Pct / 100) * 3 * 10) / 10),
          homework: Math.min(3, Math.round((sem2Pct / 100) * 3 * 10) / 10),
          groupWork: Math.min(4, Math.round((sem2Pct / 100) * 4 * 10) / 10),
          classActivity: Math.min(4, Math.round((sem2Pct / 100) * 4 * 10) / 10),
          practicalWork: Math.min(5, Math.round((sem2Pct / 100) * 5 * 10) / 10),
          assignment: Math.min(5, Math.round((sem2Pct / 100) * 5 * 10) / 10),
          projectWork: Math.min(4, Math.round((sem2Pct / 100) * 4 * 10) / 10),
          fieldWork: Math.min(4, Math.round((sem2Pct / 100) * 4 * 10) / 10),
          medExam: Math.min(20, Math.round((sem2Pct / 100) * 20 * 10) / 10),
          finalExam: Math.min(40, Math.round((sem2Pct / 100) * 40 * 10) / 10),
        },
        scale52To60: false,
      };

      const stored: StoredStudent = {
        id,
        studentCode,
        nationalId: item.nationalId,
        fullName: item.fullName,
        gender: item.gender,
        username,
        parentUsername,
        stream: activeStream,
        passwordHash: hashPassword(tempPass),
        parentPasswordHash: hashPassword(parentPass),
        scores,
        subjectScores,
        semester1,
        semester2,
        conduct: basePct >= 75 ? "Baay'ee Gaarii / Excellent" : "Gaarii / Good",
        conductSem1: basePct >= 75 ? 'A' : basePct >= 55 ? 'B' : 'C',
        conductSem2: sem2Pct >= 75 ? 'A' : sem2Pct >= 55 ? 'B' : 'C',
        absencesSem1: item.att === 'absent' ? 3 : item.att === 'late' ? 1 : 0,
        absencesSem2: item.att === 'absent' ? 2 : 0,
        rosterNotes: basePct >= 80 ? ['Dorgommii Saayinsii irratti qooda fudhateera'] : [],
        lastOnlineAt: item.att === 'online' ? now : undefined,
        onlineCheckInDate: item.att === 'online' ? today : undefined,
        createdAt: now,
        updatedAt: now,
      };
      dbState.students.push(stored);

      dbState.attendance.push({
        id: crypto.randomUUID(),
        studentId: id,
        date: today,
        status: item.att,
        markedBy: req.authUser!.fullName,
        note: item.att === 'online' ? 'Barnoota online hordofaa jira' : item.att === 'absent' ? 'Har\'a hafeera' : 'Kutaa keessatti argameera',
        updatedAt: now,
      });

      dbState.activities.push({
        id: crypto.randomUUID(),
        studentId: id,
        studentName: item.fullName,
        authorName: req.authUser!.fullName,
        authorRole: 'admin',
        category: item.att === 'absent' ? 'attendance' : 'academic',
        summary:
          item.att === 'absent'
            ? 'Har\'a barnoota irraa hafeera, maatiin akka hordofu.'
            : 'Hojii daree fi shaakala har\'aa xumureera.',
        createdAt: now,
      });

      credentials.push({
        studentId: id,
        studentCode,
        nationalId: item.nationalId,
        fullName: item.fullName,
        username,
        temporaryPassword: tempPass,
        parentUsername,
        parentTemporaryPassword: parentPass,
      });
    });

    saveDb(dbState);
    res.status(201).json({
      students: dbState.students.map(stripStudentHash),
      attendance: dbState.attendance,
      activities: dbState.activities,
      credentials,
    });
  });

  app.post('/api/admin/students', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const fullName = sanitizeText(req.body?.fullName, 100);
    if (!fullName) {
      res.status(400).json({ error: 'Maqaa barataa galchi.' });
      return;
    }

    const existingUsernames = collectAllUsernames();
    const requestedUsername = sanitizeText(req.body?.username, 40).toLowerCase();
    const username =
      requestedUsername && !existingUsernames.has(requestedUsername)
        ? requestedUsername
        : makeUniqueUsername('', fullName, existingUsernames);

    const parentUsername = makeUniqueUsername('maatii', fullName, existingUsernames);

    const password =
      typeof req.body?.password === 'string' && req.body.password.trim().length >= 4
        ? req.body.password.trim().slice(0, 64)
        : generateReadablePassword();
    const parentPass = generateReadablePassword();

    const scores: Record<string, number> = {};
    for (const col of dbState.settings.columns) {
      const v = Number(req.body?.scores?.[col.id]);
      scores[col.id] = !Number.isNaN(v) && v >= 0 ? v : 0;
    }

    const nextIdx = dbState.students.length + 1;
    const studentCode =
      sanitizeText(req.body?.studentCode, 20) || `STU-${String(nextIdx).padStart(3, '0')}`;
    const nationalId =
      sanitizeText(req.body?.nationalId, 32) || `NID-${String(1000 + nextIdx)}`;

    const now = new Date().toISOString();
    const genderVal: StudentGender = req.body?.gender === 'F' ? 'F' : 'M';
    const stored: StoredStudent = {
      id: crypto.randomUUID(),
      studentCode,
      nationalId,
      fullName,
      gender: genderVal,
      username,
      parentUsername,
      stream: dbState.settings.activeStream,
      passwordHash: hashPassword(password),
      parentPasswordHash: hashPassword(parentPass),
      scores,
      subjectScores: {},
      conduct: "Baay'ee Gaarii / Very Good",
      conductSem1: 'A',
      conductSem2: '',
      absencesSem1: 0,
      absencesSem2: 0,
      rosterNotes: [],
      createdAt: now,
      updatedAt: now,
    };
    dbState.students.push(stored);
    saveDb(dbState);

    res.status(201).json({
      student: stripStudentHash(stored),
      credential: {
        studentId: stored.id,
        studentCode: stored.studentCode,
        nationalId: stored.nationalId,
        fullName: stored.fullName,
        username: stored.username,
        temporaryPassword: password,
        parentUsername: stored.parentUsername,
        parentTemporaryPassword: parentPass,
      } satisfies GeneratedCredential,
    });
  });

  app.patch('/api/admin/students/:id', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const student = dbState.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Barataan kun hin argamne.' });
      return;
    }
    const callerIsAdmin = req.authUser?.role === 'admin';
    const semCtrl = dbState.settings.semesterControl || getDefaultSemesterControl();
    const sem1Locked = !callerIsAdmin && Boolean(semCtrl.sem2Started);
    const sem2Locked =
      !callerIsAdmin &&
      (Boolean(semCtrl.sem2Ended) ||
        (Boolean(semCtrl.sem2DeadlineDate) && todayDateStr() > semCtrl.sem2DeadlineDate));

    if (
      sem1Locked &&
      (req.body?.semester1 !== undefined ||
        req.body?.conductSem1 !== undefined ||
        req.body?.absencesSem1 !== undefined ||
        req.body?.subjectScoresSem1 !== undefined)
    ) {
      res.status(403).json({
        error:
          'Semesterri 2ffaa waan seeneef Amala/Qabxii Semestera 1ffaa hayyama Admin malee edit gochuun hin danda\'amu.',
      });
      return;
    }

    if (
      sem2Locked &&
      (req.body?.semester2 !== undefined ||
        req.body?.conductSem2 !== undefined ||
        req.body?.absencesSem2 !== undefined ||
        req.body?.subjectScoresSem2 !== undefined)
    ) {
      res.status(403).json({
        error:
          'Yeroon baruuf barsiisuu Semestera 2ffaa waan xumurameef hayyama Admin malee edit gochuun hin danda\'amu.',
      });
      return;
    }

    if (typeof req.body?.fullName === 'string' && req.body.fullName.trim()) {
      student.fullName = sanitizeText(req.body.fullName, 100);
    }
    if (req.body?.gender === 'M' || req.body?.gender === 'F') {
      student.gender = req.body.gender;
    }
    if (typeof req.body?.nationalId === 'string' && req.body.nationalId.trim()) {
      student.nationalId = sanitizeText(req.body.nationalId, 32);
    }
    if (typeof req.body?.studentCode === 'string' && req.body.studentCode.trim()) {
      student.studentCode = sanitizeText(req.body.studentCode, 24);
    }
    if (typeof req.body?.section === 'string') {
      student.section = sanitizeText(req.body.section, 30);
    }
    if (typeof req.body?.guardianPhone === 'string') {
      student.guardianPhone = sanitizeText(req.body.guardianPhone, 30);
    }
    if (typeof req.body?.note === 'string') {
      student.note = sanitizeText(req.body.note, 250);
    }
    if (Array.isArray(req.body?.customInfo)) {
      student.customInfo = req.body.customInfo
        .slice(0, 30)
        .map((item: Record<string, unknown>, idx: number): CustomStudentInfoItem => ({
          id: sanitizeText(item.id, 50) || `info-${Date.now()}-${idx}`,
          label: sanitizeText(item.label, 80) || 'Dabalata',
          value: sanitizeText(item.value, 300),
          addedBy: sanitizeText(item.addedBy, 80) || req.authUser?.fullName,
          createdAt: sanitizeText(item.createdAt, 40) || new Date().toISOString(),
        }))
        .filter((x: CustomStudentInfoItem) => x.value.length > 0);
    }
    if (typeof req.body?.conduct === 'string') {
      student.conduct = sanitizeText(req.body.conduct, 80);
    }
    if (
      typeof req.body?.conductSem1 === 'string' &&
      ['A', 'B', 'C', 'D', ''].includes(req.body.conductSem1)
    ) {
      student.conductSem1 = req.body.conductSem1 as ConductGrade | '';
    }
    if (
      typeof req.body?.conductSem2 === 'string' &&
      ['A', 'B', 'C', 'D', ''].includes(req.body.conductSem2)
    ) {
      student.conductSem2 = req.body.conductSem2 as ConductGrade | '';
    }
    if (req.body?.absencesSem1 !== undefined) {
      const n = Number(req.body.absencesSem1);
      if (!Number.isNaN(n) && n >= 0) student.absencesSem1 = Math.round(n);
    }
    if (req.body?.absencesSem2 !== undefined) {
      const n = Number(req.body.absencesSem2);
      if (!Number.isNaN(n) && n >= 0) student.absencesSem2 = Math.round(n);
    }
    if (Array.isArray(req.body?.rosterNotes)) {
      student.rosterNotes = req.body.rosterNotes
        .slice(0, 30)
        .map((n: unknown) => sanitizeText(n, 200))
        .filter(Boolean);
    }
    if (
      typeof req.body?.stream === 'string' &&
      ALL_GRADE_STREAMS.includes(req.body.stream as GradeStreamKey)
    ) {
      student.stream = req.body.stream as GradeStreamKey;
    }
    const beforeScoreSum = Object.values(student.scores || {}).reduce((acc, n) => acc + Number(n || 0), 0);
    const beforeConduct = `${student.conductSem1 || '-'}/${student.conductSem2 || '-'} · ${student.conduct || ''}`;

    if (req.body?.scores && typeof req.body.scores === 'object') {
      for (const col of dbState.settings.columns) {
        if (col.id in req.body.scores) {
          const val = Number(req.body.scores[col.id]);
          if (!Number.isNaN(val) && val >= 0) {
            student.scores[col.id] = Math.round(val * 100) / 100;
          }
        }
      }
    }
    if (req.body?.subjectScores && typeof req.body.subjectScores === 'object') {
      if (!student.subjectScores) student.subjectScores = {};
      for (const [subId, rawVal] of Object.entries(req.body.subjectScores)) {
        const cleanId = sanitizeText(subId, 40);
        const val = Number(rawVal);
        if (cleanId && !Number.isNaN(val) && val >= 0) {
          student.subjectScores[cleanId] = Math.round(val * 100) / 100;
        }
      }
    }
    if (req.body?.subjectScoresSem1 && typeof req.body.subjectScoresSem1 === 'object') {
      if (!student.subjectScoresSem1) student.subjectScoresSem1 = {};
      for (const [subId, rawVal] of Object.entries(req.body.subjectScoresSem1)) {
        const cleanId = sanitizeText(subId, 40);
        const val = Number(rawVal);
        if (cleanId && !Number.isNaN(val) && val >= 0) {
          student.subjectScoresSem1[cleanId] = Math.round(val * 100) / 100;
        }
      }
    }
    if (req.body?.subjectScoresSem2 && typeof req.body.subjectScoresSem2 === 'object') {
      if (!student.subjectScoresSem2) student.subjectScoresSem2 = {};
      for (const [subId, rawVal] of Object.entries(req.body.subjectScoresSem2)) {
        const cleanId = sanitizeText(subId, 40);
        const val = Number(rawVal);
        if (cleanId && !Number.isNaN(val) && val >= 0) {
          student.subjectScoresSem2[cleanId] = Math.round(val * 100) / 100;
        }
      }
    }
    if (req.body?.subjectScoresSem1 || req.body?.subjectScoresSem2) {
      if (!student.subjectScores) student.subjectScores = {};
      const keys = new Set([
        ...Object.keys(student.subjectScoresSem1 || {}),
        ...Object.keys(student.subjectScoresSem2 || {}),
      ]);
      for (const k of keys) {
        const v1 = student.subjectScoresSem1?.[k];
        const v2 = student.subjectScoresSem2?.[k];
        if (v1 !== undefined && v2 !== undefined) {
          student.subjectScores[k] = Math.round(((v1 + v2) / 2) * 100) / 100;
        } else if (v1 !== undefined) {
          student.subjectScores[k] = v1;
        } else if (v2 !== undefined) {
          student.subjectScores[k] = v2;
        }
      }
    }
    const sanitizeSemester = (rawSem: unknown): SemesterScores | undefined => {
      if (!rawSem || typeof rawSem !== 'object') return undefined;
      const obj = rawSem as { components?: Record<string, unknown>; scale52To60?: unknown };
      const components: Record<string, number> = {};
      if (obj.components && typeof obj.components === 'object') {
        for (const [k, v] of Object.entries(obj.components)) {
          const cleanKey = sanitizeText(k, 32);
          const num = Number(v);
          if (cleanKey && !Number.isNaN(num) && num >= 0) {
            components[cleanKey] = Math.round(num * 100) / 100;
          }
        }
      }
      return {
        components,
        scale52To60: Boolean(obj.scale52To60),
      };
    };
    if (req.body?.semester1) {
      const parsedSem1 = sanitizeSemester(req.body.semester1);
      if (parsedSem1) student.semester1 = parsedSem1;
    }
    if (req.body?.semester2) {
      const parsedSem2 = sanitizeSemester(req.body.semester2);
      if (parsedSem2) student.semester2 = parsedSem2;
    }
    student.updatedAt = new Date().toISOString();

    const afterScoreSum = Object.values(student.scores || {}).reduce((acc, n) => acc + Number(n || 0), 0);
    const afterConduct = `${student.conductSem1 || '-'}/${student.conductSem2 || '-'} · ${student.conduct || ''}`;
    const scoreDelta = Math.round((afterScoreSum - beforeScoreSum) * 100) / 100;
    const flagReasons: string[] = [];
    if (Math.abs(scoreDelta) >= 25 && beforeScoreSum > 0) {
      flagReasons.push(`Jijjiirama qabxii guddaa (${scoreDelta > 0 ? '+' : ''}${scoreDelta})`);
    }
    const isConductChange =
      req.body?.conductSem1 !== undefined ||
      req.body?.conductSem2 !== undefined ||
      req.body?.conduct !== undefined;

    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: isConductChange && Math.abs(scoreDelta) < 0.01 ? 'conduct_eval' : 'score_entry',
        actionTitle:
          isConductChange && Math.abs(scoreDelta) < 0.01
            ? `Amala Barataa (${student.fullName})`
            : `Qabxii Barataa Gulaale (${student.fullName})`,
        details: `${student.fullName} (${student.nationalId}) irratti hojii online galmaa'e.`,
        subject: dbState.settings.subjectName,
        classStream: student.stream || dbState.settings.activeStream,
        targetStudentId: student.id,
        targetStudentName: student.fullName,
        studentsAffected: 1,
        beforeValue: `ScoreSum:${Math.round(beforeScoreSum * 10) / 10} | ${beforeConduct.slice(0, 60)}`,
        afterValue: `ScoreSum:${Math.round(afterScoreSum * 10) / 10} | ${afterConduct.slice(0, 60)}`,
        flagReasons,
      });
    }

    saveDb(dbState);
    res.json({ student: stripStudentHash(student), sufficientLogs: dbState.sufficientLogs });
  });

  app.delete('/api/admin/students/:id', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const idx = dbState.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Barataan kun hin argamne.' });
      return;
    }
    const [removed] = dbState.students.splice(idx, 1);
    dbState.errorReports = dbState.errorReports.filter((r) => r.studentId !== removed.id);
    dbState.chatMessages = dbState.chatMessages.filter((m) => m.studentId !== removed.id);
    dbState.attendance = dbState.attendance.filter((a) => a.studentId !== removed.id);
    dbState.activities = dbState.activities.filter((a) => a.studentId !== removed.id);
    saveDb(dbState);
    res.json({ ok: true });
  });

  app.post('/api/admin/students/clear-all', requireAuth, requireAdmin, (_req, res) => {
    dbState.students = [];
    dbState.errorReports = [];
    dbState.attendance = [];
    dbState.activities = [];
    dbState.chatMessages = dbState.chatMessages.filter((m) => m.studentId === 'all');
    saveDb(dbState);
    res.json({ ok: true });
  });

  app.post('/api/admin/students/:id/reset-password', requireAuth, requireStaff, (req, res) => {
    const student = dbState.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }
    const customPass =
      typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length >= 4
        ? req.body.newPassword.trim().slice(0, 64)
        : generateReadablePassword();
    const parentPass = generateReadablePassword();

    student.passwordHash = hashPassword(customPass);
    student.parentPasswordHash = hashPassword(parentPass);
    student.updatedAt = new Date().toISOString();
    saveDb(dbState);

    res.json({
      credential: {
        studentId: student.id,
        studentCode: student.studentCode,
        nationalId: student.nationalId,
        fullName: student.fullName,
        username: student.username,
        temporaryPassword: customPass,
        parentUsername: student.parentUsername,
        parentTemporaryPassword: parentPass,
      } satisfies GeneratedCredential,
    });
  });

  app.post('/api/admin/students/reset-all-passwords', requireAuth, requireAdmin, (_req, res) => {
    const credentials: GeneratedCredential[] = [];
    const now = new Date().toISOString();
    for (const student of dbState.students) {
      const tempPass = generateReadablePassword();
      const parentPass = generateReadablePassword();
      student.passwordHash = hashPassword(tempPass);
      student.parentPasswordHash = hashPassword(parentPass);
      student.updatedAt = now;
      credentials.push({
        studentId: student.id,
        studentCode: student.studentCode,
        nationalId: student.nationalId,
        fullName: student.fullName,
        username: student.username,
        temporaryPassword: tempPass,
        parentUsername: student.parentUsername,
        parentTemporaryPassword: parentPass,
      });
    }
    saveDb(dbState);
    res.json({ credentials });
  });

  // ---------------- ATTENDANCE & ACTIVITY (STAFF) ----------------

  app.post('/api/staff/attendance', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const studentId = sanitizeText(req.body?.studentId, 60);
    const date = sanitizeText(req.body?.date, 20) || todayDateStr();
    const status = req.body?.status as AttendanceStatus;
    const note = sanitizeText(req.body?.note, 250);

    if (!['present', 'online', 'late', 'absent', 'permission'].includes(status)) {
      res.status(400).json({ error: 'Haalli hirmaannaa sirrii miti.' });
      return;
    }
    const student = dbState.students.find((s) => s.id === studentId);
    if (!student) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = dbState.attendance.find(
      (a) => a.studentId === studentId && a.date === date
    );

    if (existing) {
      existing.status = status;
      existing.note = note;
      existing.markedBy = req.authUser!.fullName;
      existing.updatedAt = now;
    } else {
      dbState.attendance.unshift({
        id: crypto.randomUUID(),
        studentId,
        date,
        status,
        markedBy: req.authUser!.fullName,
        note,
        updatedAt: now,
      });
    }

    if (status === 'online') {
      student.lastOnlineAt = now;
      student.onlineCheckInDate = date;
    }

    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'online_attendance',
        actionTitle: `Hirmaannaa (${student.fullName})`,
        details: `${date}: ${status}${note ? ` — ${note}` : ''}`,
        targetStudentId: student.id,
        targetStudentName: student.fullName,
        studentsAffected: 1,
        beforeValue: existing ? existing.status : 'new',
        afterValue: status,
      });
    }

    saveDb(dbState);
    res.json({ attendance: dbState.attendance, sufficientLogs: dbState.sufficientLogs });
  });

  app.post('/api/staff/attendance-bulk', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const date = sanitizeText(req.body?.date, 20) || todayDateStr();
    const status = req.body?.status as AttendanceStatus;
    const note = sanitizeText(req.body?.note, 250);

    if (!['present', 'online', 'late', 'absent', 'permission'].includes(status)) {
      res.status(400).json({ error: 'Haalli hirmaannaa sirrii miti.' });
      return;
    }

    const now = new Date().toISOString();
    for (const student of dbState.students) {
      const existing = dbState.attendance.find(
        (a) => a.studentId === student.id && a.date === date
      );
      if (existing) {
        existing.status = status;
        existing.note = note || existing.note;
        existing.markedBy = req.authUser!.fullName;
        existing.updatedAt = now;
      } else {
        dbState.attendance.unshift({
          id: crypto.randomUUID(),
          studentId: student.id,
          date,
          status,
          markedBy: req.authUser!.fullName,
          note,
          updatedAt: now,
        });
      }
      if (status === 'online') {
        student.lastOnlineAt = now;
        student.onlineCheckInDate = date;
      }
    }

    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'online_attendance',
        actionTitle: `Bulk Attendance (${dbState.students.length} barattoota)`,
        details: `${date}: hunduu "${status}" jedhamee galmaa'e.`,
        studentsAffected: dbState.students.length,
        beforeValue: 'bulk',
        afterValue: `${status} (${dbState.students.length})`,
      });
    }

    saveDb(dbState);
    res.json({
      attendance: dbState.attendance,
      students: dbState.students.map(stripStudentHash),
      sufficientLogs: dbState.sufficientLogs,
    });
  });

  app.post('/api/staff/activities', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const studentId = sanitizeText(req.body?.studentId, 60);
    const category = sanitizeText(req.body?.category, 30) as ActivityLogEntry['category'];
    const summary = sanitizeText(req.body?.summary, 400);

    if (!summary) {
      res.status(400).json({ error: 'Maaloo ibsa sochii barataa barreessi.' });
      return;
    }
    const student = dbState.students.find((s) => s.id === studentId);
    if (!student) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }

    const entry: ActivityLogEntry = {
      id: crypto.randomUUID(),
      studentId: student.id,
      studentName: student.fullName,
      authorName: req.authUser!.fullName,
      authorRole: req.authUser!.role === 'teacher' ? 'teacher' : 'admin',
      category: ['academic', 'behavior', 'homework', 'attendance'].includes(category)
        ? category
        : 'academic',
      summary,
      createdAt: new Date().toISOString(),
    };
    dbState.activities.unshift(entry);
    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'activity_story',
        actionTitle: `Sochii Barataa (${student.fullName})`,
        details: `${entry.category}: ${summary}`,
        targetStudentId: student.id,
        targetStudentName: student.fullName,
        studentsAffected: 1,
        beforeValue: 'activity_log',
        afterValue: entry.category,
      });
    }
    saveDb(dbState);
    res.status(201).json({ activity: entry, sufficientLogs: dbState.sufficientLogs });
  });

  // ---------------- SETTINGS & REPORTS & CHAT ----------------

  app.put('/api/admin/settings', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const nextCols =
      Array.isArray(incoming.columns) && incoming.columns.length > 0
        ? incoming.columns
            .slice(0, 10)
            .map((c: { id?: unknown; name?: unknown; maxScore?: unknown }, idx: number) => ({
              id: sanitizeText(c.id, 30) || `c${idx + 1}`,
              name: sanitizeText(c.name, 40) || `Qormaata ${idx + 1}`,
              maxScore: Math.max(1, Math.min(1000, Number(c.maxScore) || 10)),
            }))
        : dbState.settings.columns;

    const lowMax = Number(incoming.thresholds?.lowMax);
    const midMin = Number(incoming.thresholds?.midMin);
    const highMin = Number(incoming.thresholds?.highMin);

    const validStreamKeys = ALL_GRADE_STREAMS;
    const nextActiveStream: GradeStreamKey =
      typeof incoming.activeStream === 'string' && validStreamKeys.includes(incoming.activeStream as GradeStreamKey)
        ? (incoming.activeStream as GradeStreamKey)
        : dbState.settings.activeStream;

    const nextSubjectsByStream: Record<GradeStreamKey, SubjectItem[]> = {
      ...dbState.settings.subjectsByStream,
    };
    if (incoming.subjectsByStream && typeof incoming.subjectsByStream === 'object') {
      for (const key of validStreamKeys) {
        const list = incoming.subjectsByStream[key];
        if (Array.isArray(list)) {
          nextSubjectsByStream[key] = list
            .slice(0, 30)
            .map((sub: { id?: unknown; nameOm?: unknown; nameEn?: unknown; nameAm?: unknown; maxScore?: unknown }, idx: number) => ({
              id: sanitizeText(sub.id, 40) || `sub_${key}_${idx + 1}`,
              nameOm: sanitizeText(sub.nameOm, 80) || 'Subject',
              nameEn: sanitizeText(sub.nameEn, 80) || sanitizeText(sub.nameOm, 80) || 'Subject',
              nameAm: sanitizeText(sub.nameAm, 80) || sanitizeText(sub.nameEn, 80) || 'Subject',
              maxScore: Math.max(1, Math.min(1000, Number(sub.maxScore) || 100)),
            }));
        }
      }
    }

    const nextLevelNotes: Partial<Record<GradeStreamKey, string>> = {
      ...(dbState.settings.educationLevelNotes || {}),
    };
    if (incoming.educationLevelNotes && typeof incoming.educationLevelNotes === 'object') {
      for (const key of ALL_GRADE_STREAMS) {
        if (typeof incoming.educationLevelNotes[key] === 'string') {
          nextLevelNotes[key] = sanitizeText(incoming.educationLevelNotes[key], 500);
        }
      }
    }

    const nextSavedLinks: SavedLinkItem[] = Array.isArray(incoming.savedLinks)
      ? incoming.savedLinks
          .slice(0, 50)
          .map((item: { id?: unknown; title?: unknown; url?: unknown; category?: unknown; note?: unknown }, idx: number) => ({
            id: sanitizeText(item?.id, 40) || `lnk-${Date.now()}-${idx}`,
            title: sanitizeText(item?.title, 100),
            url: sanitizeSafeHttpUrl(item?.url),
            category: sanitizeText(item?.category, 60) || 'Portal Link',
            note: sanitizeText(item?.note, 220),
          }))
          .filter((x: SavedLinkItem) => Boolean(x.title && x.url))
      : dbState.settings.savedLinks || [];

    const nextCustomLanguages: CustomLanguage[] = Array.isArray(incoming.customLanguages)
      ? incoming.customLanguages
          .slice(0, 15)
          .map((cl: { code?: unknown; name?: unknown; labels?: Record<string, unknown> }) => {
            const safeLabels: Record<string, string> = {};
            if (cl.labels && typeof cl.labels === 'object') {
              for (const [k, v] of Object.entries(cl.labels)) {
                const cleanVal = sanitizeText(v, 80);
                if (cleanVal) safeLabels[sanitizeText(k, 40)] = cleanVal;
              }
            }
            return {
              code: sanitizeText(cl.code, 20) || 'custom',
              name: sanitizeText(cl.name, 40) || 'Custom Language',
              labels: safeLabels,
            };
          })
      : dbState.settings.customLanguages;

    dbState.settings = {
      schoolName: sanitizeText(incoming.schoolName, 100) || dbState.settings.schoolName,
      teacherName:
        typeof incoming.teacherName === 'string'
          ? sanitizeText(incoming.teacherName, 100)
          : dbState.settings.teacherName,
      reportDate:
        typeof incoming.reportDate === 'string'
          ? sanitizeText(incoming.reportDate, 30)
          : dbState.settings.reportDate,
      subjectName: sanitizeText(incoming.subjectName, 80) || dbState.settings.subjectName,
      gradeLevel: sanitizeText(incoming.gradeLevel, 40) || dbState.settings.gradeLevel,
      academicYear: sanitizeText(incoming.academicYear, 40) || dbState.settings.academicYear,
      activeStream: nextActiveStream,
      subjectsByStream: nextSubjectsByStream,
      educationLevelNotes: nextLevelNotes,
      savedLinks: nextSavedLinks,
      columns: nextCols,
      thresholds: {
        lowMax: !Number.isNaN(lowMax) ? lowMax : dbState.settings.thresholds.lowMax,
        midMin: !Number.isNaN(midMin) ? midMin : dbState.settings.thresholds.midMin,
        highMin: !Number.isNaN(highMin) ? highMin : dbState.settings.thresholds.highMin,
        basis: sanitizeText(incoming.thresholds?.basis, 30) || dbState.settings.thresholds.basis,
      },
      showRankToStudents:
        typeof incoming.showRankToStudents === 'boolean'
          ? incoming.showRankToStudents
          : dbState.settings.showRankToStudents,
      allowStudentChat:
        typeof incoming.allowStudentChat === 'boolean'
          ? incoming.allowStudentChat
          : dbState.settings.allowStudentChat,
      allowErrorReports:
        typeof incoming.allowErrorReports === 'boolean'
          ? incoming.allowErrorReports
          : dbState.settings.allowErrorReports,
      allowStudentPasswordChange:
        typeof incoming.allowStudentPasswordChange === 'boolean'
          ? incoming.allowStudentPasswordChange
          : dbState.settings.allowStudentPasswordChange,
      requireNationalIdForScores:
        typeof incoming.requireNationalIdForScores === 'boolean'
          ? incoming.requireNationalIdForScores
          : dbState.settings.requireNationalIdForScores,
      autoSaveEnabled:
        typeof incoming.autoSaveEnabled === 'boolean'
          ? incoming.autoSaveEnabled
          : dbState.settings.autoSaveEnabled !== false,
      autoSyncOnOnline:
        typeof incoming.autoSyncOnOnline === 'boolean'
          ? incoming.autoSyncOnOnline
          : dbState.settings.autoSyncOnOnline !== false,
      autoUpdateIntervalMin:
        typeof incoming.autoUpdateIntervalMin === 'number' && incoming.autoUpdateIntervalMin >= 0
          ? Math.min(120, Math.round(incoming.autoUpdateIntervalMin))
          : dbState.settings.autoUpdateIntervalMin ?? 5,
      appOwnerName:
        typeof incoming.appOwnerName === 'string' && incoming.appOwnerName.trim()
          ? sanitizeText(incoming.appOwnerName, 100)
          : dbState.settings.appOwnerName || 'Mitiku Mamo',
      ownerEmail:
        typeof incoming.ownerEmail === 'string'
          ? sanitizeText(incoming.ownerEmail, 120)
          : dbState.settings.ownerEmail || 'mitmamo84@gmail.com',
      ownerRecoveryCode:
        typeof incoming.ownerRecoveryCode === 'string'
          ? sanitizeText(incoming.ownerRecoveryCode, 80)
          : dbState.settings.ownerRecoveryCode || '',
      appIdeas: dbState.settings.appIdeas || [],
      walletCredits: dbState.settings.walletCredits || {},
      customLanguages: nextCustomLanguages,
      paymentConfig: dbState.settings.paymentConfig,
      semesterControl: dbState.settings.semesterControl || getDefaultSemesterControl(),
      rolePermissions: dbState.settings.rolePermissions || getDefaultRoleUseMatrix(),
      libraryCategories: dbState.settings.libraryCategories || [...DEFAULT_LIBRARY_CATEGORIES],
      activeSemester:
        incoming.activeSemester === 'sem2' || incoming.activeSemester === 'both'
          ? incoming.activeSemester
          : incoming.activeSemester === 'sem1'
            ? 'sem1'
            : dbState.settings.activeSemester || 'sem1',
      semesterComponents:
        Array.isArray(incoming.semesterComponents) && incoming.semesterComponents.length > 0
          ? incoming.semesterComponents
              .slice(0, 20)
              .map((sc: Record<string, unknown>, idx: number): SemesterComponentDef => ({
                id: sanitizeText(sc.id, 40) || `comp_${idx + 1}`,
                nameOm: sanitizeText(sc.nameOm, 60) || `Madaallii ${idx + 1}`,
                nameEn: sanitizeText(sc.nameEn, 60) || `Assessment ${idx + 1}`,
                maxScore: Math.max(1, Math.min(100, Number(sc.maxScore) || 5)),
                group:
                  sc.group === 'med' || sc.group === 'final' ? sc.group : 'ca',
              }))
          : dbState.settings.semesterComponents || SEMESTER_COMPONENTS.map((c) => ({ ...c })),
      qaccessaConfig: dbState.settings.qaccessaConfig || getDefaultQaccessaConfig(),
      chatBannedWords: Array.isArray(incoming.chatBannedWords)
        ? incoming.chatBannedWords.slice(0, 100).map((w: unknown) => sanitizeText(w, 40)).filter(Boolean)
        : dbState.settings.chatBannedWords || [],
      academicEvents: Array.isArray(incoming.academicEvents)
        ? incoming.academicEvents.slice(0, 100)
        : dbState.settings.academicEvents || [],
      principalName:
        typeof incoming.principalName === 'string'
          ? sanitizeText(incoming.principalName, 100)
          : dbState.settings.principalName || '',
      registrarName:
        typeof incoming.registrarName === 'string'
          ? sanitizeText(incoming.registrarName, 100)
          : dbState.settings.registrarName || '',
      funnyConfig: dbState.settings.funnyConfig || getDefaultFunnyConfig(),
      customMenuTitles:
        incoming.customMenuTitles && typeof incoming.customMenuTitles === 'object'
          ? Object.fromEntries(
              Object.entries(incoming.customMenuTitles)
                .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v.trim())
                .map(([k, v]) => [sanitizeText(k, 40), sanitizeText(v, 40)])
            )
          : dbState.settings.customMenuTitles || {},
      nidConfig: incoming.nidConfig
        ? {
            roomName: sanitizeText(incoming.nidConfig.roomName, 100) || 'Daree 10A',
            maxDistanceMeters: Math.max(5, Math.min(5000, Number(incoming.nidConfig.maxDistanceMeters) || 50)),
            centerLat: typeof incoming.nidConfig.centerLat === 'number' ? incoming.nidConfig.centerLat : undefined,
            centerLng: typeof incoming.nidConfig.centerLng === 'number' ? incoming.nidConfig.centerLng : undefined,
            autoMarkAbsent: incoming.nidConfig.autoMarkAbsent !== false,
            lastOpenedAt: dbState.settings.nidConfig?.lastOpenedAt,
          }
        : dbState.settings.nidConfig,
    };

    recordProtocolEvent(
      'Settings & Security',
      'SETTINGS_UPDATED',
      `Qindaa'inni sirnaa (${dbState.settings.schoolName}) haaromfameera.`,
      req.authUser?.fullName || 'Admin',
      req.authUser?.role || 'admin'
    );
    saveDb(dbState);
    res.json({ settings: dbState.settings, protocolLogs: dbState.protocolLogs });
  });

  // ---------------- STAFF GRADING CONTEXT & QACCESSA CONFIG ----------------

  app.put('/api/staff/grading-context', requireAuth, requireStaff, (req, res) => {
    const incoming = req.body || {};
    const validStreamKeys = ALL_GRADE_STREAMS;
    if (typeof incoming.teacherName === 'string' && incoming.teacherName.trim()) {
      dbState.settings.teacherName = sanitizeText(incoming.teacherName, 100);
    }
    if (typeof incoming.subjectName === 'string' && incoming.subjectName.trim()) {
      dbState.settings.subjectName = sanitizeText(incoming.subjectName, 80);
    }
    if (typeof incoming.gradeLevel === 'string' && incoming.gradeLevel.trim()) {
      dbState.settings.gradeLevel = sanitizeText(incoming.gradeLevel, 60);
    }
    if (typeof incoming.reportDate === 'string' && incoming.reportDate.trim()) {
      dbState.settings.reportDate = sanitizeText(incoming.reportDate, 30);
    }
    if (
      typeof incoming.activeStream === 'string' &&
      validStreamKeys.includes(incoming.activeStream as GradeStreamKey)
    ) {
      dbState.settings.activeStream = incoming.activeStream as GradeStreamKey;
    }
    if (incoming.activeSemester === 'sem1' || incoming.activeSemester === 'sem2' || incoming.activeSemester === 'both') {
      dbState.settings.activeSemester = incoming.activeSemester;
    }
    saveDb(dbState);
    res.json({ settings: dbState.settings });
  });

  app.put('/api/admin/qaccessa-config', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const incoming = req.body || {};
    const prev = dbState.settings.qaccessaConfig || getDefaultQaccessaConfig();
    const passMark = Number(incoming.passMark);
    const rangeMin = Number(incoming.rangeMin);
    const rangeMax = Number(incoming.rangeMax);
    const validBasis = ['effective', 'gradebook_pct', 'gradebook_total', 'sem1', 'sem2', 'combined'];
    const nextCfg: QaccessaConfig = {
      passMark: !Number.isNaN(passMark) ? Math.max(0, passMark) : prev.passMark,
      rangeMin: !Number.isNaN(rangeMin) ? rangeMin : prev.rangeMin,
      rangeMax: !Number.isNaN(rangeMax) ? rangeMax : prev.rangeMax,
      basis: validBasis.includes(String(incoming.basis))
        ? (String(incoming.basis) as QaccessaConfig['basis'])
        : prev.basis,
    };
    dbState.settings.qaccessaConfig = nextCfg;
    saveDb(dbState);
    res.json({ qaccessaConfig: nextCfg, settings: dbState.settings });
  });

  app.delete('/api/admin/teacher-conducts/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = dbState.teacherConducts.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Galmeen amala barsiisaa hin argamne.' });
      return;
    }
    dbState.teacherConducts.splice(idx, 1);
    saveDb(dbState);
    res.json({ ok: true, teacherConducts: dbState.teacherConducts });
  });

  // ---------------- SEMESTER CONTROL & ROLE USE MATRIX (ADMIN) ----------------

  app.put('/api/admin/semester-control', requireAuth, requireAdmin, (req, res) => {
    const incoming = req.body || {};
    const prev = dbState.settings.semesterControl || getDefaultSemesterControl();
    const next: SemesterControlConfig = {
      sem2Started: typeof incoming.sem2Started === 'boolean' ? incoming.sem2Started : prev.sem2Started,
      sem2Ended: typeof incoming.sem2Ended === 'boolean' ? incoming.sem2Ended : prev.sem2Ended,
      sem2DeadlineDate: sanitizeText(incoming.sem2DeadlineDate, 20) || prev.sem2DeadlineDate,
    };
    dbState.settings.semesterControl = next;
    saveDb(dbState);
    res.json({ semesterControl: next, settings: dbState.settings });
  });

  app.put('/api/admin/role-permissions', requireAuth, requireAdmin, (req, res) => {
    const incoming = Array.isArray(req.body?.roles) ? req.body.roles : null;
    if (!incoming) {
      res.status(400).json({ error: 'Tarreen mirga fayyadamtootaa sirrii miti.' });
      return;
    }
    const sanitized: RoleUseEntry[] = incoming
      .slice(0, 25)
      .map((r: Record<string, unknown>, idx: number) => ({
        id: sanitizeText(r.id, 40) || `role-custom-${idx + 1}`,
        roleNameOm: sanitizeText(r.roleNameOm, 80) || 'Fayyadamaa Haaraa',
        roleNameEn: sanitizeText(r.roleNameEn, 80) || 'Custom Role',
        description: sanitizeText(r.description, 300),
        isSystem: Boolean(r.isSystem),
        canEdit: r.id === 'role-admin' ? true : Boolean(r.canEdit),
        modules: Array.isArray(r.modules)
          ? r.modules.slice(0, 30).map((m: unknown) => sanitizeText(m, 40)).filter(Boolean)
          : [],
      }));
    dbState.settings.rolePermissions = sanitized;
    saveDb(dbState);
    res.json({ rolePermissions: sanitized, settings: dbState.settings });
  });

  // ---------------- DIGITAL LIBRARY / LABIRAR (PUBLIC READ/DOWNLOAD + ADMIN UPLOAD) ----------------

  app.get('/api/public/library', (_req, res) => {
    res.json({
      items: dbState.libraryItems,
      categories: dbState.settings.libraryCategories || [...DEFAULT_LIBRARY_CATEGORIES],
    });
  });

  app.post('/api/admin/library/items', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const title = sanitizeText(req.body?.title, 160);
    const category = sanitizeText(req.body?.category, 80) || DEFAULT_LIBRARY_CATEGORIES[0];
    const language = sanitizeText(req.body?.language, 40) || 'Hindi';
    const mediaType: LibraryMediaType = ['book', 'pdf', 'video', 'audio', 'document'].includes(
      String(req.body?.mediaType)
    )
      ? (String(req.body.mediaType) as LibraryMediaType)
      : 'book';
    const author = sanitizeText(req.body?.author, 100) || req.authUser!.fullName;
    const description = sanitizeText(req.body?.description, 500);
    const contentText = sanitizeText(req.body?.contentText, 25000);
    const externalUrlRaw = sanitizeText(req.body?.externalUrl, 400);
    const externalUrl =
      externalUrlRaw && /^https?:\/\//i.test(externalUrlRaw) ? externalUrlRaw : undefined;

    if (!title) {
      res.status(400).json({ error: 'Maaloo mata duree kitaabaa ykn viidiyoo galchi.' });
      return;
    }

    const cats = new Set(dbState.settings.libraryCategories || DEFAULT_LIBRARY_CATEGORIES);
    cats.add(category);
    dbState.settings.libraryCategories = Array.from(cats);

    const item: LibraryItem = {
      id: crypto.randomUUID(),
      title,
      category,
      language,
      mediaType,
      author,
      description: description || 'Kitaaba / Qabeenya Labirar Winner Country.',
      externalUrl,
      contentText: contentText || undefined,
      uploadedBy: req.authUser!.fullName,
      downloadsCount: 0,
      createdAt: new Date().toISOString(),
    };
    dbState.libraryItems.unshift(item);
    saveDb(dbState);
    res.status(201).json({
      item,
      items: dbState.libraryItems,
      categories: dbState.settings.libraryCategories,
    });
  });

  app.post(
    '/api/admin/library/upload',
    requireAuth,
    requireAdmin,
    express.raw({ type: '*/*', limit: '50mb' }),
    (req: AuthedRequest, res) => {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length === 0) {
        res.status(400).json({ error: 'Faayilli hin argamne ykn duwwaadha.' });
        return;
      }

      const rawOrigName = decodeURIComponent(String(req.headers['x-file-name'] || 'resource.bin'));
      const baseSafeName = path.basename(rawOrigName).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 90);
      const ext = path.extname(baseSafeName).toLowerCase();
      const allowedExts = new Set([
        '.mp4',
        '.webm',
        '.mov',
        '.mkv',
        '.mp3',
        '.wav',
        '.ogg',
        '.pdf',
        '.txt',
        '.doc',
        '.docx',
        '.xls',
        '.xlsx',
        '.ppt',
        '.pptx',
      ]);
      if (!allowedExts.has(ext)) {
        res.status(400).json({
          error:
            'Gosti faayilaa kun hin hayyamamu. Video (.mp4/.webm), Audio (.mp3), PDF, Excel, Word, TXT qofa galchi.',
        });
        return;
      }

      const title =
        decodeURIComponent(String(req.headers['x-title'] || '')).trim().slice(0, 160) || baseSafeName;
      const category =
        decodeURIComponent(String(req.headers['x-category'] || '')).trim().slice(0, 80) ||
        DEFAULT_LIBRARY_CATEGORIES[2];
      const language =
        decodeURIComponent(String(req.headers['x-language'] || '')).trim().slice(0, 40) || 'Afaan Oromoo';
      const author =
        decodeURIComponent(String(req.headers['x-author'] || '')).trim().slice(0, 100) ||
        req.authUser!.fullName;
      const description =
        decodeURIComponent(String(req.headers['x-description'] || '')).trim().slice(0, 400) ||
        `Faayila Labirar (${baseSafeName})`;

      const id = crypto.randomUUID();
      const storedDiskName = `${id}${ext}`;
      const targetPath = path.resolve(LIBRARY_FILES_DIR, storedDiskName);
      if (!targetPath.startsWith(LIBRARY_FILES_DIR + path.sep)) {
        res.status(400).json({ error: 'Daandiin faayilaa sirrii miti.' });
        return;
      }

      fs.mkdirSync(LIBRARY_FILES_DIR, { recursive: true });
      fs.writeFileSync(targetPath, buf);

      const isVideo = ['.mp4', '.webm', '.mov', '.mkv'].includes(ext);
      const isAudio = ['.mp3', '.wav', '.ogg'].includes(ext);
      const isPdf = ext === '.pdf';
      const mediaType: LibraryMediaType = isVideo
        ? 'video'
        : isAudio
          ? 'audio'
          : isPdf
            ? 'pdf'
            : 'document';

      const mimeHeader = sanitizeText(req.headers['x-mime-type'], 100);
      const mimeType =
        mimeHeader ||
        (isVideo
          ? 'video/mp4'
          : isAudio
            ? 'audio/mpeg'
            : isPdf
              ? 'application/pdf'
              : 'application/octet-stream');

      const cats = new Set(dbState.settings.libraryCategories || DEFAULT_LIBRARY_CATEGORIES);
      cats.add(category);
      dbState.settings.libraryCategories = Array.from(cats);

      const item: LibraryItem = {
        id,
        title,
        category,
        language,
        mediaType,
        author,
        description,
        fileName: storedDiskName,
        mimeType,
        fileSizeBytes: buf.length,
        uploadedBy: req.authUser!.fullName,
        downloadsCount: 0,
        createdAt: new Date().toISOString(),
      };

      dbState.libraryItems.unshift(item);
      saveDb(dbState);
      res.status(201).json({
        item,
        items: dbState.libraryItems,
        categories: dbState.settings.libraryCategories,
      });
    }
  );

  app.get('/api/library/:id/file', (req, res) => {
    const item = dbState.libraryItems.find((x) => x.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Qabeenyi Labirar kun hin argamne.' });
      return;
    }

    const wantDownload = req.query.download === '1';
    if (wantDownload) {
      item.downloadsCount = (item.downloadsCount || 0) + 1;
      saveDb(dbState);
    }

    if (item.fileName) {
      const safeName = path.basename(item.fileName);
      const filePath = path.resolve(LIBRARY_FILES_DIR, safeName);
      if (!filePath.startsWith(LIBRARY_FILES_DIR + path.sep) || !fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Faayilli hin argamne.' });
        return;
      }
      if (item.mimeType) res.setHeader('Content-Type', item.mimeType);
      const dispName = `${item.title.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50)}${path.extname(safeName)}`;
      if (wantDownload) {
        res.setHeader('Content-Disposition', `attachment; filename="${dispName}"`);
      } else {
        res.setHeader('Content-Disposition', `inline; filename="${dispName}"`);
      }
      res.sendFile(filePath);
      return;
    }

    if (item.contentText) {
      const safeTxtName = `${item.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'book'}.txt`;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeTxtName}"`);
      res.send(`${item.title}\nBy: ${item.author}\nLanguage: ${item.language}\n\n${item.contentText}`);
      return;
    }

    res.status(404).json({ error: 'Faayilli buufamu hin jiru.' });
  });

  app.delete('/api/admin/library/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = dbState.libraryItems.findIndex((x) => x.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Qabeenyi Labirar hin argamne.' });
      return;
    }
    const [removed] = dbState.libraryItems.splice(idx, 1);
    if (removed.fileName) {
      const safeName = path.basename(removed.fileName);
      const target = path.resolve(LIBRARY_FILES_DIR, safeName);
      if (target.startsWith(LIBRARY_FILES_DIR + path.sep) && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target);
        } catch {
          // ignore cleanup failure
        }
      }
    }
    saveDb(dbState);
    res.json({ ok: true, items: dbState.libraryItems });
  });

  // ---------------- STUDENT STORY (ONLINE REGISTRY + NATIONAL ID LOOKUP) ----------------

  app.get('/api/public/student-story-lookup', (req, res) => {
    const nid = sanitizeText(req.query?.nationalId, 40);
    if (!nid) {
      res.status(400).json({ error: 'Maaloo Lakk. National ID galchi.' });
      return;
    }
    const normalized = nid.toLowerCase();
    const student = dbState.students.find(
      (s) => s.nationalId.trim().toLowerCase() === normalized
    );
    const matchingStories = dbState.stories.filter(
      (st) => st.nationalId.trim().toLowerCase() === normalized
    );

    if (!student && matchingStories.length === 0) {
      res.status(404).json({
        error: `Barataan National ID "${nid}" qabu hin argamne.`,
      });
      return;
    }

    res.json({
      found: true,
      student: student
        ? {
            id: student.id,
            fullName: student.fullName,
            nationalId: student.nationalId,
            studentCode: student.studentCode,
            stream: student.stream || dbState.settings.activeStream,
            schoolName: dbState.settings.schoolName,
            academicYear: dbState.settings.academicYear,
            conduct: student.conduct,
          }
        : {
            id: matchingStories[0].studentId,
            fullName: matchingStories[0].studentName,
            nationalId: matchingStories[0].nationalId,
            studentCode: '-',
            stream: dbState.settings.activeStream,
            schoolName: dbState.settings.schoolName,
            academicYear: matchingStories[0].academicYear,
          },
      stories: matchingStories,
    });
  });

  app.post('/api/staff/stories', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const nationalIdInput = sanitizeText(req.body?.nationalId, 40);
    const studentIdInput = sanitizeText(req.body?.studentId, 60);
    const type = req.body?.type === 'bad' ? 'bad' : 'good';
    const title = sanitizeText(req.body?.title, 120);
    const description = sanitizeText(req.body?.description, 1200);
    const incidentDate = sanitizeText(req.body?.incidentDate, 24) || todayDateStr();

    if (!title || !description) {
      res.status(400).json({ error: 'Maaloo mata duree fi ibsa seenaa barataa barreessi.' });
      return;
    }

    const matchedStudent =
      dbState.students.find((s) => s.id === studentIdInput) ||
      dbState.students.find(
        (s) => nationalIdInput && s.nationalId.trim().toLowerCase() === nationalIdInput.toLowerCase()
      );

    const finalNid = matchedStudent?.nationalId || nationalIdInput;
    const finalName = matchedStudent?.fullName || sanitizeText(req.body?.studentName, 100);

    if (!finalNid || !finalName) {
      res.status(400).json({ error: 'National ID fi Maqaan barataa barbaachisa.' });
      return;
    }

    const story: StudentStory = {
      id: crypto.randomUUID(),
      studentId: matchedStudent?.id || `ext-${finalNid}`,
      nationalId: finalNid,
      studentName: finalName,
      type,
      title,
      description,
      academicYear: dbState.settings.academicYear,
      incidentDate,
      authorName: req.authUser!.fullName,
      authorRole: req.authUser!.role === 'teacher' ? 'teacher' : 'admin',
      createdAt: new Date().toISOString(),
    };

    dbState.stories.unshift(story);
    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'activity_story',
        actionTitle: `Seenaa Barataa (${finalName})`,
        details: `${type.toUpperCase()}: ${title}`,
        targetStudentId: story.studentId,
        targetStudentName: finalName,
        studentsAffected: 1,
        beforeValue: 'none',
        afterValue: `${type}:${title}`,
      });
    }
    saveDb(dbState);
    res.status(201).json({ story, stories: dbState.stories, sufficientLogs: dbState.sufficientLogs });
  });

  // Strict Admin-only deletion of saved Student Stories
  app.delete('/api/admin/stories/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = dbState.stories.findIndex((st) => st.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Seenaan kun hin argamne.' });
      return;
    }
    dbState.stories.splice(idx, 1);
    saveDb(dbState);
    res.json({ ok: true, stories: dbState.stories });
  });

  // ---------------- BANK ACCOUNT, TELEBIRR & WORLD PAYMENTS ----------------

  app.put('/api/admin/payment-config', requireAuth, requireAdmin, (req, res) => {
    const incoming = req.body || {};
    const nextAccounts: BankAccountItem[] = Array.isArray(incoming.bankAccounts)
      ? incoming.bankAccounts.slice(0, 30).map((b: Record<string, unknown>, idx: number) => ({
          id: sanitizeText(b.id, 40) || `bank-${idx + 1}`,
          bankName: sanitizeText(b.bankName, 100) || 'Bank Account',
          accountHolder: sanitizeText(b.accountHolder, 100) || 'Winner Country',
          accountNumber: sanitizeText(b.accountNumber, 80),
          ibanOrRouting: sanitizeText(b.ibanOrRouting, 80),
          swiftCode: sanitizeText(b.swiftCode, 40),
          country: sanitizeText(b.country, 60) || 'Global',
          currency: sanitizeText(b.currency, 30) || 'ETB',
          channelType: ['telebirr', 'local_bank', 'international_bank', 'global_wallet'].includes(
            String(b.channelType)
          )
            ? (String(b.channelType) as BankAccountItem['channelType'])
            : 'international_bank',
          instructions: sanitizeText(b.instructions, 200),
        }))
      : dbState.settings.paymentConfig.bankAccounts;

    dbState.settings.paymentConfig = {
      telebirrNumber:
        sanitizeText(incoming.telebirrNumber, 40) || dbState.settings.paymentConfig.telebirrNumber,
      telebirrName:
        sanitizeText(incoming.telebirrName, 100) || dbState.settings.paymentConfig.telebirrName,
      telebirrMerchantId:
        sanitizeText(incoming.telebirrMerchantId, 40) ||
        dbState.settings.paymentConfig.telebirrMerchantId,
      requirePaymentForUsers:
        typeof incoming.requirePaymentForUsers === 'boolean'
          ? incoming.requirePaymentForUsers
          : dbState.settings.paymentConfig.requirePaymentForUsers,
      bankAccounts: nextAccounts,
    };

    saveDb(dbState);
    res.json({ paymentConfig: dbState.settings.paymentConfig, settings: dbState.settings });
  });

  app.post('/api/payments/submit', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const rawServices: unknown[] = Array.isArray(req.body?.services) ? req.body.services : [];
    const services: PaymentServiceKey[] = rawServices.filter(
      (s): s is PaymentServiceKey => typeof s === 'string' && s in SERVICE_FEES
    );

    if (services.length === 0) {
      res.status(400).json({
        error: 'Yoo xiqqaate tajaajila tokko filadhu (Assessment 15, Med 20, Final 50, Roster 100).',
      });
      return;
    }

    const requiredAmount = services.reduce<number>(
      (sum, key) => sum + SERVICE_FEES[key].amountEtb,
      0
    );
    const amountPaid = Number(req.body?.amountEtb);
    if (Number.isNaN(amountPaid) || amountPaid < requiredAmount) {
      res.status(400).json({
        error: `Kaffaltiin xiqqaate Qarshii ${requiredAmount} ETB ta'uu qaba.`,
      });
      return;
    }

    const method = sanitizeText(req.body?.method, 80) || 'TeleBirr';
    const accountUsed = sanitizeText(req.body?.accountUsed, 120);
    const referenceCode = sanitizeText(req.body?.referenceCode, 80);
    const senderAccount = sanitizeText(req.body?.senderAccount, 80);
    const country = sanitizeText(req.body?.country, 60) || 'Ethiopia';

    if (referenceCode.length < 4 || senderAccount.length < 3) {
      res.status(400).json({
        error: 'Maaloo lakk. account/bilbila keetii fi lakk. ragaa kaffaltii (Transaction ID) galchi.',
      });
      return;
    }

    const payment: PaymentRecord = {
      id: crypto.randomUUID(),
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      services,
      amountEtb: Math.round(amountPaid * 100) / 100,
      method,
      accountUsed: accountUsed || dbState.settings.paymentConfig.telebirrNumber,
      referenceCode,
      senderAccount,
      country,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    dbState.payments.unshift(payment);
    saveDb(dbState);

    res.status(201).json({
      payment,
      payments:
        user.role === 'admin'
          ? dbState.payments
          : dbState.payments.filter((p) => p.userId === user.id),
      activeServices: getUserActiveServices(user),
    });
  });

  app.patch('/api/admin/payments/:id', requireAuth, requireAdmin, (req, res) => {
    const payment = dbState.payments.find((p) => p.id === req.params.id);
    if (!payment) {
      res.status(404).json({ error: 'Ragaan kaffaltii hin argamne.' });
      return;
    }
    const status = req.body?.status;
    if (status !== 'active' && status !== 'pending' && status !== 'revoked') {
      res.status(400).json({ error: 'Haalli sirrii miti.' });
      return;
    }
    payment.status = status;
    saveDb(dbState);
    res.json({ payment, payments: dbState.payments });
  });

  app.patch('/api/admin/error-reports/:id', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const report = dbState.errorReports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: 'Komii kun hin argamne.' });
      return;
    }

    const status = req.body?.status;
    if (status !== 'pending' && status !== 'resolved' && status !== 'rejected') {
      res.status(400).json({ error: 'Haalli sirrii miti.' });
      return;
    }

    report.status = status;
    report.adminReply = sanitizeText(req.body?.adminReply, 400);
    report.updatedAt = new Date().toISOString();

    if (
      status === 'resolved' &&
      req.body?.updatedScore !== undefined &&
      req.body?.updatedScore !== null &&
      req.body?.updatedScore !== ''
    ) {
      const nextScore = Number(req.body.updatedScore);
      const student = dbState.students.find((s) => s.id === report.studentId);
      if (student && !Number.isNaN(nextScore) && nextScore >= 0) {
        student.scores[report.columnId] = Math.round(nextScore * 100) / 100;
        student.updatedAt = new Date().toISOString();
      }
    }

    saveDb(dbState);
    res.json({
      report,
      students: dbState.students.map(stripStudentHash),
    });
  });

  app.post('/api/admin/chat', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const text = sanitizeText(req.body?.text, 1000);
    const audioDataUrl = sanitizeAudioDataUrl(req.body?.audioDataUrl);
    const audioDurationSec = Math.max(0, Math.min(600, Math.round(Number(req.body?.audioDurationSec) || 0)));
    const studentId = sanitizeText(req.body?.studentId, 60) || 'all';
    if (!text && !audioDataUrl) {
      res.status(400).json({ error: 'Ergaa barreeffamaa ykn sagalee (Voice) erguu qabda.' });
      return;
    }

    let studentName = 'Barattoota Hundumaaf';
    if (studentId !== 'all') {
      const target = dbState.students.find((s) => s.id === studentId);
      if (!target) {
        res.status(404).json({ error: 'Barataan kun hin argamne.' });
        return;
      }
      studentName = target.fullName;
    }

    const effectiveText = text || `Ergaa Sagalee (${audioDurationSec || 1}s)`;
    const modCheck = detectBadChatContent(effectiveText, dbState.settings.chatBannedWords || []);
    const nowIso = new Date().toISOString();

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderRole: req.authUser!.role === 'teacher' ? 'teacher' : 'admin',
      senderName: req.authUser!.fullName,
      studentId,
      studentName,
      text: effectiveText,
      messageType: audioDataUrl ? 'voice' : 'text',
      audioDataUrl,
      audioDurationSec: audioDataUrl ? audioDurationSec || 1 : undefined,
      flaggedBad: modCheck.isBad || undefined,
      flaggedReason: modCheck.isBad
        ? `Jecha hin malle chatti online irratti argame (${modCheck.matchedTerms.join(', ')})`
        : undefined,
      createdAt: nowIso,
    };
    dbState.chatMessages.push(msg);

    let teacherIncident: TeacherConductRecord | undefined;
    if (modCheck.isBad && req.authUser!.role === 'teacher') {
      teacherIncident = {
        id: crypto.randomUUID(),
        teacherId: req.authUser!.teacherId,
        teacherName: req.authUser!.fullName,
        username: req.authUser!.username,
        type: 'bad',
        title: 'Haasaa Hamaa Chatti Online Irratti (Auto-Recorded Teacher Conduct)',
        description: `Barsiisaan ${req.authUser!.fullName} chatti online (${studentName}) irratti jecha hin malle haasa'eera: "${effectiveText}"`,
        messageText: effectiveText,
        incidentDate: todayDateStr(),
        createdAt: nowIso,
      };
      dbState.teacherConducts.unshift(teacherIncident);
    }

    saveDb(dbState);
    res.status(201).json({
      message: msg,
      flaggedBad: modCheck.isBad,
      teacherIncident,
      teacherConducts: dbState.teacherConducts,
    });
  });

  // ---------------- STUDENT ROUTES ----------------

  app.get('/api/student/portal', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'student' || !user.studentId) {
      res.status(403).json({ error: 'Bakki kun barattootaaf qofa.' });
      return;
    }

    const computedAll = computeAllStudents(dbState.students.map(stripStudentHash), dbState.settings);
    const me = computedAll.find((s) => s.id === user.studentId);
    if (!me) {
      res.status(404).json({ error: 'Ragaan barataa hin argamne.' });
      return;
    }

    const providedNid = sanitizeText(req.headers['x-national-id'], 32);
    const scoresLocked =
      dbState.settings.requireNationalIdForScores &&
      providedNid.toLowerCase() !== me.nationalId.trim().toLowerCase();

    const classAverage =
      computedAll.length > 0
        ? Math.round((computedAll.reduce((acc, s) => acc + s.total, 0) / computedAll.length) * 100) / 100
        : 0;

    const myReports = dbState.errorReports.filter((r) => r.studentId === me.id);
    const myChats = dbState.chatMessages.filter((m) => m.studentId === me.id || m.studentId === 'all');
    const myAttendance = dbState.attendance.filter((a) => a.studentId === me.id);
    const myActivities = dbState.activities.filter((a) => a.studentId === me.id);
    const myStories = dbState.stories.filter(
      (st) => st.studentId === me.id || st.nationalId.trim().toLowerCase() === me.nationalId.trim().toLowerCase()
    );

    const safeStudent = scoresLocked
      ? {
          ...me,
          nationalId: '',
          scores: {},
          subjectScores: {},
          total: 0,
          percentage: 0,
          basisScore: 0,
          subjectTotal: 0,
          subjectAverage: 0,
          letterGrade: '-',
          rank: 0,
          categoryLabel: 'National ID Barbaachisa',
          statusLabel: 'National ID galchuun bani',
        }
      : {
          ...me,
          rank: dbState.settings.showRankToStudents ? me.rank : 0,
        };

    const balanceStatus = getUserBalanceStatus(user);
    const balanceLocked = balanceStatus.requireBalanceGate && !balanceStatus.hasRequiredBalance;

    res.json({
      settings: dbState.settings,
      scoresLocked,
      balanceLocked,
      balanceStatus,
      student: safeStudent,
      totalStudents: computedAll.length,
      classAverage: scoresLocked || balanceLocked ? 0 : classAverage,
      attendance: myAttendance,
      activities: myActivities,
      errorReports: myReports,
      chatMessages: myChats,
      stories: myStories,
    });
  });

  app.post('/api/student/unlock-scores', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'student' || !user.studentId) {
      res.status(403).json({ error: 'Barattootaaf qofa.' });
      return;
    }
    const nationalIdInput = sanitizeText(req.body?.nationalId, 32);
    if (!nationalIdInput) {
      res.status(400).json({ error: 'Maaloo Lakk. National ID kee galchi.' });
      return;
    }

    const rawStudent = dbState.students.find((s) => s.id === user.studentId);
    if (!rawStudent) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }

    if (nationalIdInput.toLowerCase() !== rawStudent.nationalId.trim().toLowerCase()) {
      const net = getClientNetworkInfo(req);
      logRecordEvent({
        scope: 'digital_nid',
        eventType: 'security_attempt',
        studentId: rawStudent.id,
        nationalId: nationalIdInput,
        personName: rawStudent.fullName,
        title: 'National ID Dogoggoraa (Score Unlock Fail)',
        description: `Barataan ${rawStudent.fullName} National ID dogoggoraa (${nationalIdInput}) galchee qabxii banuu yaale.`,
        location: net.locationInfo,
        recordedBy: 'NID Unlock Monitor',
      });
      saveDb(dbState);
      res.status(403).json({ error: 'Lakk. National ID galchite sirrii miti.' });
      return;
    }

    const net = getClientNetworkInfo(req);
    logRecordEvent({
      scope: 'digital_nid',
      eventType: 'daily',
      studentId: rawStudent.id,
      nationalId: rawStudent.nationalId,
      personName: rawStudent.fullName,
      title: 'National ID Qabxii Baname (Score Unlocked)',
      description: `Barataan ${rawStudent.fullName} (NID: ${rawStudent.nationalId}) qabxii fi certificate isaa baneera.`,
      location: net.locationInfo,
      recordedBy: rawStudent.fullName,
    });
    saveDb(dbState);

    const computedAll = computeAllStudents(dbState.students.map(stripStudentHash), dbState.settings);
    const me = computedAll.find((s) => s.id === user.studentId)!;
    const classAverage =
      computedAll.length > 0
        ? Math.round((computedAll.reduce((acc, s) => acc + s.total, 0) / computedAll.length) * 100) / 100
        : 0;

    const myStories = dbState.stories.filter(
      (st) =>
        st.studentId === me.id ||
        st.nationalId.trim().toLowerCase() === rawStudent.nationalId.trim().toLowerCase()
    );

    res.json({
      unlocked: true,
      student: {
        ...me,
        rank: dbState.settings.showRankToStudents ? me.rank : 0,
      },
      totalStudents: computedAll.length,
      classAverage,
      stories: myStories,
    });
  });

  app.post('/api/student/online-checkin', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'student' || !user.studentId) {
      res.status(403).json({ error: 'Barattootaaf qofa.' });
      return;
    }
    const student = dbState.students.find((s) => s.id === user.studentId);
    if (!student) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }

    const now = new Date().toISOString();
    const targetDate = sanitizeText(req.body?.date, 20) || todayDateStr();
    const requestedStatus = req.body?.status as AttendanceStatus | undefined;
    const status: AttendanceStatus =
      requestedStatus && ['online', 'present', 'late', 'absent'].includes(requestedStatus)
        ? requestedStatus
        : 'online';
    const note =
      sanitizeText(req.body?.note, 250) ||
      (status === 'online'
        ? 'Barataan online seenee mirkaneesseera'
        : status === 'present'
          ? 'Barataan kutaa keessatti argameera'
          : status === 'late'
            ? 'Barataan barfaatee galeera'
            : 'Barataan sababa ibseera');

    student.lastOnlineAt = now;
    student.onlineCheckInDate = targetDate;

    const existing = dbState.attendance.find(
      (a) => a.studentId === student.id && a.date === targetDate
    );
    if (!existing) {
      dbState.attendance.unshift({
        id: crypto.randomUUID(),
        studentId: student.id,
        date: targetDate,
        status,
        markedBy: `${student.fullName} (Online Form)`,
        note,
        updatedAt: now,
      });
    } else {
      existing.status = status;
      existing.note = note;
      existing.markedBy = `${student.fullName} (Online Form)`;
      existing.updatedAt = now;
    }

    saveDb(dbState);
    res.json({
      lastOnlineAt: now,
      onlineCheckInDate: targetDate,
      attendance: dbState.attendance.filter((a) => a.studentId === student.id),
    });
  });

  app.post('/api/student/error-reports', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'student' || !user.studentId) {
      res.status(403).json({ error: 'Barattootaaf qofa.' });
      return;
    }
    if (!dbState.settings.allowErrorReports) {
      res.status(403).json({ error: 'Komii erguun yeroof cufameera.' });
      return;
    }

    const student = dbState.students.find((s) => s.id === user.studentId);
    if (!student) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }

    const columnId = sanitizeText(req.body?.columnId, 30);
    const col = dbState.settings.columns.find((c) => c.id === columnId);
    if (!col) {
      res.status(400).json({ error: 'Gosa qormaataa sirrii filadhu.' });
      return;
    }

    const message = sanitizeText(req.body?.message, 600);
    if (!message) {
      res.status(400).json({ error: 'Maaloo ibsa dogongoraa barreessi.' });
      return;
    }

    const expectedRaw = req.body?.expectedScore;
    const expectedNum =
      expectedRaw !== undefined && expectedRaw !== '' && expectedRaw !== null
        ? Number(expectedRaw)
        : undefined;

    const now = new Date().toISOString();
    const report: ErrorReport = {
      id: crypto.randomUUID(),
      studentId: student.id,
      studentName: student.fullName,
      studentCode: student.studentCode,
      columnId: col.id,
      columnName: col.name,
      currentScore: Number(student.scores[col.id]) || 0,
      expectedScore: expectedNum !== undefined && !Number.isNaN(expectedNum) ? expectedNum : undefined,
      message,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    dbState.errorReports.unshift(report);
    saveDb(dbState);
    res.status(201).json({ report });
  });

  app.post('/api/student/chat', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'student' || !user.studentId) {
      res.status(403).json({ error: 'Barattootaaf qofa.' });
      return;
    }
    if (!dbState.settings.allowStudentChat) {
      res.status(403).json({ error: 'Chattiin yeroof cufameera.' });
      return;
    }

    const text = sanitizeText(req.body?.text, 1000);
    const audioDataUrl = sanitizeAudioDataUrl(req.body?.audioDataUrl);
    const audioDurationSec = Math.max(0, Math.min(600, Math.round(Number(req.body?.audioDurationSec) || 0)));
    if (!text && !audioDataUrl) {
      res.status(400).json({ error: 'Ergaa barreeffamaa ykn sagalee erguu qabda.' });
      return;
    }

    const effectiveText = text || `Ergaa Sagalee (${audioDurationSec || 1}s)`;
    const modCheck = detectBadChatContent(effectiveText, dbState.settings.chatBannedWords || []);
    const nowIso = new Date().toISOString();

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderRole: 'student',
      senderName: user.fullName,
      studentId: user.studentId,
      studentName: user.fullName,
      text: effectiveText,
      messageType: audioDataUrl ? 'voice' : 'text',
      audioDataUrl,
      audioDurationSec: audioDataUrl ? audioDurationSec || 1 : undefined,
      flaggedBad: modCheck.isBad || undefined,
      flaggedReason: modCheck.isBad
        ? `Jecha hin malle chatti online irratti argame (${modCheck.matchedTerms.join(', ')})`
        : undefined,
      createdAt: nowIso,
    };
    dbState.chatMessages.push(msg);

    let autoStory: StudentStory | undefined;
    if (modCheck.isBad) {
      const st = dbState.students.find((x) => x.id === user.studentId);
      autoStory = {
        id: crypto.randomUUID(),
        studentId: user.studentId,
        nationalId: st?.nationalId || 'NID-UNKNOWN',
        studentName: st?.fullName || user.fullName,
        type: 'bad',
        title: 'Haasaa Hamaa Chatti Online Irratti (Auto-Recorded)',
        description: `Barataan karaa online chatti irratti jecha hin malle haasa'eera: "${effectiveText}". (Ofumaan Certificate jalatti galmaa'e; hayyama Admin malee hin haqamu.)`,
        academicYear: dbState.settings.academicYear,
        incidentDate: todayDateStr(),
        authorName: 'Winner Country Online Chat Monitor',
        authorRole: 'admin',
        createdAt: nowIso,
      };
      dbState.stories.unshift(autoStory);
    }

    saveDb(dbState);
    res.status(201).json({ message: msg, flaggedBad: modCheck.isBad, autoStory });
  });

  // ---------------- PARENT ROUTES ----------------

  app.get('/api/parent/portal', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'parent' || !user.studentId) {
      res.status(403).json({ error: 'Bakki kun maatii barattootaaf qofa.' });
      return;
    }

    const computedAll = computeAllStudents(dbState.students.map(stripStudentHash), dbState.settings);
    const child = computedAll.find((s) => s.id === user.studentId);
    if (!child) {
      res.status(404).json({ error: 'Ragaan barataa hin argamne.' });
      return;
    }

    const childAttendance = dbState.attendance.filter((a) => a.studentId === child.id);
    const childActivities = dbState.activities.filter((a) => a.studentId === child.id);
    const childReports = dbState.errorReports.filter((r) => r.studentId === child.id);
    const childChats = dbState.chatMessages.filter((m) => m.studentId === child.id || m.studentId === 'all');
    const childStories = dbState.stories.filter(
      (st) => st.studentId === child.id || st.nationalId.trim().toLowerCase() === child.nationalId.trim().toLowerCase()
    );

    const today = todayDateStr();
    const todayAtt = childAttendance.find((a) => a.date === today);
    const isFollowingOnline =
      todayAtt?.status === 'online' ||
      todayAtt?.status === 'present' ||
      child.onlineCheckInDate === today;

    const balanceStatus = getUserBalanceStatus(user);
    const balanceLocked = balanceStatus.requireBalanceGate && !balanceStatus.hasRequiredBalance;

    res.json({
      settings: dbState.settings,
      balanceLocked,
      balanceStatus,
      child: {
        ...child,
        rank: dbState.settings.showRankToStudents ? child.rank : 0,
      },
      totalStudents: computedAll.length,
      teacherCount: dbState.teachers.length + 1,
      todayDate: today,
      isFollowingOnline,
      todayStatus: todayAtt?.status || (child.onlineCheckInDate === today ? 'online' : 'unmarked'),
      attendance: childAttendance,
      activities: childActivities,
      errorReports: childReports,
      chatMessages: childChats,
      stories: childStories,
    });
  });

  app.post('/api/parent/chat', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'parent' || !user.studentId) {
      res.status(403).json({ error: 'Maatii barattootaaf qofa.' });
      return;
    }
    const text = sanitizeText(req.body?.text, 1000);
    const audioDataUrl = sanitizeAudioDataUrl(req.body?.audioDataUrl);
    const audioDurationSec = Math.max(0, Math.min(600, Math.round(Number(req.body?.audioDurationSec) || 0)));
    if (!text && !audioDataUrl) {
      res.status(400).json({ error: 'Ergaa barreeffamaa ykn sagalee erguu qabda.' });
      return;
    }

    const child = dbState.students.find((s) => s.id === user.studentId);
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      senderRole: 'parent',
      senderName: user.fullName,
      studentId: user.studentId,
      studentName: child?.fullName || '',
      text: text || `Ergaa Sagalee (${audioDurationSec || 1}s)`,
      messageType: audioDataUrl ? 'voice' : 'text',
      audioDataUrl,
      audioDurationSec: audioDataUrl ? audioDurationSec || 1 : undefined,
      createdAt: new Date().toISOString(),
    };
    dbState.chatMessages.push(msg);
    saveDb(dbState);
    res.status(201).json({ message: msg });
  });

  // ---------------- REGISTRATION STUDENT (SAVE PROGRESSIVELY & SUBMIT) ----------------

  const VALID_REG_STREAMS = ALL_GRADE_STREAMS;

  function sanitizeRegFile(raw: unknown): RegistrationUploadFile | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as Record<string, unknown>;
    const fileName = sanitizeText(obj.fileName, 140) || 'document';
    const dataUrl = typeof obj.dataUrl === 'string' ? obj.dataUrl.trim() : '';
    if (!dataUrl || dataUrl.length > 3_500_000) return null;
    const allowedMatch = /^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i.test(
      dataUrl
    );
    if (!allowedMatch) return null;
    const mimeType = dataUrl.slice(5, dataUrl.indexOf(';'));
    const captureSource =
      obj.captureSource === 'camera' || obj.captureSource === 'photo' || obj.captureSource === 'file'
        ? obj.captureSource
        : 'file';
    return { fileName, mimeType, dataUrl, captureSource };
  }

  app.get('/api/staff/registrations', requireAuth, requireStaff, (_req, res) => {
    res.json({ registrations: dbState.registrations });
  });

  app.post('/api/staff/registrations/save', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const studentFullName = sanitizeText(incoming.studentFullName, 140);
    if (!studentFullName) {
      res.status(400).json({ error: 'Maaloo maqaa barataa hamma akaakayyutti galchi.' });
      return;
    }

    const now = new Date().toISOString();
    const existingId = sanitizeText(incoming.id, 64);
    const existingIdx = existingId
      ? dbState.registrations.findIndex((r) => r.id === existingId)
      : -1;

    const gradeStream: GradeStreamKey = VALID_REG_STREAMS.includes(incoming.gradeStream)
      ? incoming.gradeStream
      : dbState.settings.activeStream;

    const customFields: RegistrationCustomField[] = Array.isArray(incoming.customFields)
      ? incoming.customFields
          .slice(0, 30)
          .map((f: { id?: unknown; label?: unknown; value?: unknown }, idx: number) => ({
            id: sanitizeText(f?.id, 40) || `rf-${Date.now()}-${idx}`,
            label: sanitizeText(f?.label, 80),
            value: sanitizeText(f?.value, 240),
          }))
          .filter((f: RegistrationCustomField) => Boolean(f.label && f.value))
      : [];

    const record: StudentRegistrationRecord = {
      id: existingIdx >= 0 ? dbState.registrations[existingIdx].id : crypto.randomUUID(),
      studentFullName,
      motherFullName: sanitizeText(incoming.motherFullName, 140),
      gender: incoming.gender === 'F' ? 'F' : 'M',
      studentDob: sanitizeText(incoming.studentDob, 40),
      fatherDob: sanitizeText(incoming.fatherDob, 40),
      motherDob: sanitizeText(incoming.motherDob, 40),
      birthPlace: sanitizeText(incoming.birthPlace, 120),
      currentAddress: sanitizeText(incoming.currentAddress, 180),
      livingWith: sanitizeText(incoming.livingWith, 140),
      familyPhone: sanitizeText(incoming.familyPhone, 50),
      nationalId: sanitizeText(incoming.nationalId, 40),
      gradeStream,
      section: sanitizeText(incoming.section, 20),
      studentPhoto: sanitizeRegFile(incoming.studentPhoto),
      certificateFile: sanitizeRegFile(incoming.certificateFile),
      birthCertificateFile: sanitizeRegFile(incoming.birthCertificateFile),
      nationalIdFile: sanitizeRegFile(incoming.nationalIdFile),
      customFields,
      notes: sanitizeText(incoming.notes, 300),
      status:
        existingIdx >= 0 && dbState.registrations[existingIdx].status === 'submitted'
          ? 'submitted'
          : 'saved',
      linkedStudentId: existingIdx >= 0 ? dbState.registrations[existingIdx].linkedStudentId : undefined,
      savedBy: req.authUser!.fullName,
      createdAt: existingIdx >= 0 ? dbState.registrations[existingIdx].createdAt : now,
      updatedAt: now,
      submittedAt: existingIdx >= 0 ? dbState.registrations[existingIdx].submittedAt : undefined,
    };

    if (existingIdx >= 0) {
      dbState.registrations[existingIdx] = record;
    } else {
      dbState.registrations.unshift(record);
    }

    saveDb(dbState);
    res.status(201).json({
      registration: record,
      registrations: dbState.registrations,
    });
  });

  app.post('/api/staff/registrations/submit', requireAuth, requireStaff, requireEditAccess, (_req: AuthedRequest, res) => {
    const pendingRegs = dbState.registrations.filter((r) => r.status === 'saved');
    if (pendingRegs.length === 0) {
      res.status(400).json({ error: 'Galmeen barataa save ta\'ee submit eegu hin jiru.' });
      return;
    }

    const now = new Date().toISOString();
    const existingUsernames = collectAllUsernames();
    const createdCredentials: GeneratedCredential[] = [];
    let nextNum = dbState.students.length + 1;

    for (const reg of pendingRegs) {
      reg.status = 'submitted';
      reg.submittedAt = now;
      reg.updatedAt = now;

      const regCustomInfo: CustomStudentInfoItem[] = [
        ...(reg.motherFullName
          ? [{ id: `reg-mother-${reg.id}`, label: 'Maqaa Haadhaa (Hanga Akaakayyuu)', value: reg.motherFullName, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.studentDob
          ? [{ id: `reg-sdob-${reg.id}`, label: 'Bara Dhaloota Barataa', value: reg.studentDob, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.fatherDob
          ? [{ id: `reg-fdob-${reg.id}`, label: 'Bara Dhaloota Abbaa', value: reg.fatherDob, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.motherDob
          ? [{ id: `reg-mdob-${reg.id}`, label: 'Bara Dhaloota Haadhaa', value: reg.motherDob, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.birthPlace
          ? [{ id: `reg-bplace-${reg.id}`, label: 'Bakka Dhalootaa', value: reg.birthPlace, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.currentAddress
          ? [{ id: `reg-addr-${reg.id}`, label: 'Teessoo Ammaa', value: reg.currentAddress, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...(reg.livingWith
          ? [{ id: `reg-live-${reg.id}`, label: 'Eenyuun Bira Jiraata / Gargaaraa', value: reg.livingWith, addedBy: reg.savedBy, createdAt: now }]
          : []),
        ...reg.customFields.map((cf) => ({
          id: `reg-cf-${cf.id}`,
          label: cf.label,
          value: cf.value,
          addedBy: reg.savedBy,
          createdAt: now,
        })),
      ];

      let targetStudent = reg.linkedStudentId
        ? dbState.students.find((s) => s.id === reg.linkedStudentId)
        : reg.nationalId
          ? dbState.students.find(
              (s) => s.nationalId.trim().toLowerCase() === reg.nationalId.trim().toLowerCase()
            )
          : undefined;

      if (targetStudent) {
        targetStudent.fullName = reg.studentFullName;
        targetStudent.gender = reg.gender;
        if (reg.nationalId) targetStudent.nationalId = reg.nationalId;
        targetStudent.stream = reg.gradeStream;
        if (reg.section) targetStudent.section = reg.section;
        if (reg.familyPhone) targetStudent.guardianPhone = reg.familyPhone;
        if (reg.notes) targetStudent.note = reg.notes;
        targetStudent.customInfo = regCustomInfo;
        targetStudent.updatedAt = now;
        reg.linkedStudentId = targetStudent.id;
      } else {
        const studentCode = `STU-${String(nextNum).padStart(3, '0')}`;
        const nationalId = reg.nationalId || `NID-${String(1000 + nextNum)}`;
        nextNum++;
        const username = makeUniqueUsername('', reg.studentFullName, existingUsernames);
        const parentUsername = makeUniqueUsername('maatii', reg.studentFullName, existingUsernames);
        const tempPass = generateReadablePassword();
        const parentPass = generateReadablePassword();
        const scores: Record<string, number> = {};
        for (const col of dbState.settings.columns) scores[col.id] = 0;

        const newStudent: StoredStudent = {
          id: crypto.randomUUID(),
          studentCode,
          nationalId,
          fullName: reg.studentFullName,
          gender: reg.gender,
          username,
          parentUsername,
          stream: reg.gradeStream,
          section: reg.section || '',
          guardianPhone: reg.familyPhone || '',
          passwordHash: hashPassword(tempPass),
          parentPasswordHash: hashPassword(parentPass),
          scores,
          subjectScores: {},
          subjectScoresSem1: {},
          subjectScoresSem2: {},
          conduct: "Baay'ee Gaarii / Very Good",
          conductSem1: 'A',
          conductSem2: '',
          absencesSem1: 0,
          absencesSem2: 0,
          rosterNotes: [],
          customInfo: regCustomInfo,
          note: reg.notes || '',
          createdAt: now,
          updatedAt: now,
        };
        dbState.students.push(newStudent);
        reg.linkedStudentId = newStudent.id;
        createdCredentials.push({
          studentId: newStudent.id,
          studentCode,
          nationalId,
          fullName: newStudent.fullName,
          username,
          temporaryPassword: tempPass,
          parentUsername,
          parentTemporaryPassword: parentPass,
        });
      }
    }

    saveDb(dbState);
    res.json({
      submittedCount: pendingRegs.length,
      registrations: dbState.registrations,
      students: dbState.students.map(stripStudentHash),
      credentials: createdCredentials,
    });
  });

  app.delete('/api/admin/registrations/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = dbState.registrations.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Galmeen barataa hin argamne.' });
      return;
    }
    dbState.registrations.splice(idx, 1);
    saveDb(dbState);
    res.json({ ok: true, registrations: dbState.registrations });
  });

  // ---------------- SADARKAA BARNOOTAA (KG -> PhD) SAVE & UPLOAD ----------------

  app.put('/api/staff/education-level', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const stream = incoming.stream as GradeStreamKey;
    if (!ALL_GRADE_STREAMS.includes(stream)) {
      res.status(400).json({ error: 'Sadarkaan barnootaa sirrii miti.' });
      return;
    }

    if (typeof incoming.levelNote === 'string') {
      dbState.settings.educationLevelNotes = {
        ...(dbState.settings.educationLevelNotes || {}),
        [stream]: sanitizeText(incoming.levelNote, 600),
      };
    }

    if (Array.isArray(incoming.subjects)) {
      dbState.settings.subjectsByStream = {
        ...dbState.settings.subjectsByStream,
        [stream]: incoming.subjects
          .slice(0, 30)
          .map((sub: { id?: unknown; nameOm?: unknown; nameEn?: unknown; nameAm?: unknown; maxScore?: unknown }, idx: number) => ({
            id: sanitizeText(sub.id, 40) || `sub_${stream}_${Date.now()}_${idx + 1}`,
            nameOm: sanitizeText(sub.nameOm, 80) || 'Subject',
            nameEn: sanitizeText(sub.nameEn, 80) || sanitizeText(sub.nameOm, 80) || 'Subject',
            nameAm: sanitizeText(sub.nameAm, 80) || sanitizeText(sub.nameEn, 80) || 'Subject',
            maxScore: Math.max(1, Math.min(1000, Number(sub.maxScore) || 100)),
          })),
      };
    }

    const now = new Date().toISOString();
    if (Array.isArray(incoming.studentUpdates)) {
      for (const upd of incoming.studentUpdates.slice(0, 250)) {
        const student = dbState.students.find((s) => s.id === upd?.studentId);
        if (!student) continue;
        if (upd.assignStream) {
          student.stream = stream;
        }
        if (upd.subjectScores && typeof upd.subjectScores === 'object') {
          const nextSubs = { ...(student.subjectScores || {}) };
          for (const [subId, rawScore] of Object.entries(upd.subjectScores)) {
            const cleanId = sanitizeText(subId, 40);
            const val = Number(rawScore);
            if (cleanId && !Number.isNaN(val) && val >= 0) {
              nextSubs[cleanId] = Math.round(val * 100) / 100;
            }
          }
          student.subjectScores = nextSubs;
        }
        student.updatedAt = now;
      }
    }

    if (incoming.setActive) {
      dbState.settings.activeStream = stream;
    }

    saveDb(dbState);
    res.json({
      settings: dbState.settings,
      students: dbState.students.map(stripStudentHash),
    });
  });

  // ---------------- CUSTOM SAVED LINKS ----------------

  app.put('/api/staff/saved-links', requireAuth, requireStaff, (req, res) => {
    const incomingLinks = Array.isArray(req.body?.savedLinks) ? req.body.savedLinks : [];
    const cleaned: SavedLinkItem[] = incomingLinks
      .slice(0, 50)
      .map((item: { id?: unknown; title?: unknown; url?: unknown; category?: unknown; note?: unknown }, idx: number) => ({
        id: sanitizeText(item?.id, 40) || `lnk-${Date.now()}-${idx}`,
        title: sanitizeText(item?.title, 100),
        url: sanitizeSafeHttpUrl(item?.url),
        category: sanitizeText(item?.category, 60) || 'School Link',
        note: sanitizeText(item?.note, 220),
      }))
      .filter((x: SavedLinkItem) => Boolean(x.title && x.url));

    dbState.settings.savedLinks = cleaned;
    saveDb(dbState);
    res.json({ settings: dbState.settings, savedLinks: cleaned });
  });

  // ---------------- PROTOCOL AUDIT TRAIL & ACADEMIC CALENDAR ----------------

  app.get('/api/staff/protocol-logs', requireAuth, requireStaff, (_req, res) => {
    res.json({ protocolLogs: dbState.protocolLogs || [] });
  });

  app.post('/api/staff/protocol-logs', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const moduleName = sanitizeText(incoming.module, 60) || 'System';
    const action = sanitizeText(incoming.action, 80) || 'ACTION_LOGGED';
    const summary = sanitizeText(incoming.summary, 320);
    if (!summary) {
      res.status(400).json({ error: 'Ibsa gocha protocol galchi.' });
      return;
    }
    const mode = incoming.mode === 'offline' ? 'offline' : 'online';
    const entry = recordProtocolEvent(
      moduleName,
      action,
      summary,
      req.authUser?.fullName || 'Staff',
      req.authUser?.role || 'admin',
      mode
    );
    saveDb(dbState);
    res.status(201).json({ entry, protocolLogs: dbState.protocolLogs });
  });

  app.put('/api/staff/academic-events', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const validCategories = new Set(['exam', 'registration', 'circular', 'holiday', 'certificate']);
    const rawEvents = Array.isArray(incoming.academicEvents) ? incoming.academicEvents : [];
    const cleanedEvents: AcademicEventItem[] = rawEvents
      .slice(0, 100)
      .map((ev: Record<string, unknown>, idx: number) => ({
        id: sanitizeText(ev?.id, 50) || `evt-${Date.now()}-${idx}`,
        title: sanitizeText(ev?.title, 140),
        category: (validCategories.has(String(ev?.category))
          ? String(ev.category)
          : 'circular') as AcademicEventItem['category'],
        eventDate: sanitizeText(ev?.eventDate, 30) || new Date().toISOString().slice(0, 10),
        endDate: sanitizeText(ev?.endDate, 30) || undefined,
        targetStream: sanitizeText(ev?.targetStream, 80) || 'Hunda (All)',
        description: sanitizeText(ev?.description, 500),
        issuedBy: sanitizeText(ev?.issuedBy, 100) || req.authUser?.fullName || 'Admin',
        isUrgent: Boolean(ev?.isUrgent),
        createdAt: sanitizeText(ev?.createdAt, 40) || new Date().toISOString(),
      }))
      .filter((x: AcademicEventItem) => Boolean(x.title));

    dbState.settings.academicEvents = cleanedEvents;
    if (typeof incoming.principalName === 'string') {
      dbState.settings.principalName = sanitizeText(incoming.principalName, 100);
    }
    if (typeof incoming.registrarName === 'string') {
      dbState.settings.registrarName = sanitizeText(incoming.registrarName, 100);
    }

    recordProtocolEvent(
      'Calendar & Circulars',
      'CALENDAR_UPDATED',
      `Kalendarii & Beeksisa (${cleanedEvents.length} sagantaa) haaromfameera.`,
      req.authUser?.fullName || 'Admin',
      req.authUser?.role || 'admin'
    );
    saveDb(dbState);
    res.json({ settings: dbState.settings, protocolLogs: dbState.protocolLogs });
  });

  // ---------------- NID CLASSROOM SCAN, RECORD EVENT, APP ENTER, NETE, FUNNY & STORE USER ----------------

  app.post('/api/staff/nid/scan-attendance', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const date = sanitizeText(req.body?.date, 20) || todayDateStr();
    const roomName = sanitizeText(req.body?.roomName, 100) || dbState.settings.nidConfig?.roomName || 'Classroom 1';
    const rawMaxDist = Number(req.body?.maxDistanceMeters);
    const maxDistanceMeters = Math.max(
      0.5,
      Math.min(5000, Number.isFinite(rawMaxDist) && rawMaxDist > 0 ? rawMaxDist : 2)
    );
    const centerLat = Number.isFinite(Number(req.body?.centerLat))
      ? Number(req.body.centerLat)
      : dbState.settings.nidConfig?.centerLat;
    const centerLng = Number.isFinite(Number(req.body?.centerLng))
      ? Number(req.body.centerLng)
      : dbState.settings.nidConfig?.centerLng;
    const autoMarkAbsentRemaining = req.body?.autoMarkAbsentRemaining !== false;
    const rawScans = Array.isArray(req.body?.scannedIds) ? req.body.scannedIds : [];

    const now = new Date();
    const nowIso = now.toISOString();
    const exactTime = getExactTimeStr(now);
    const matchedStudentIds = new Set<string>();
    let presentCount = 0;
    let permissionCount = 0;
    let absentCount = 0;

    const calcHaversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const R = 6371000;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    dbState.settings.nidConfig = {
      roomName,
      maxDistanceMeters,
      ...(typeof centerLat === 'number' && typeof centerLng === 'number' ? { centerLat, centerLng } : {}),
      autoMarkAbsent: autoMarkAbsentRemaining,
      lastOpenedAt: nowIso,
    };

    for (const item of rawScans.slice(0, 500)) {
      const nid = sanitizeText(item?.nationalId, 60);
      const stuId = sanitizeText(item?.studentId, 60);
      const stu = dbState.students.find(
        (s) =>
          (stuId && s.id === stuId) ||
          (nid && s.nationalId.trim().toLowerCase() === nid.toLowerCase()) ||
          (nid && s.studentCode.trim().toLowerCase() === nid.toLowerCase()) ||
          (nid && s.fullName.trim().toLowerCase() === nid.toLowerCase())
      );
      if (!stu) continue;
      matchedStudentIds.add(stu.id);

      let dist = item?.distanceMeters !== undefined ? Number(item.distanceMeters) : 0;
      if (
        (item?.distanceMeters === undefined || Number.isNaN(dist)) &&
        typeof centerLat === 'number' &&
        typeof centerLng === 'number' &&
        Number.isFinite(Number(item?.lat)) &&
        Number.isFinite(Number(item?.lng))
      ) {
        dist = Number(calcHaversineMeters(centerLat, centerLng, Number(item.lat), Number(item.lng)).toFixed(2));
      }
      let status: AttendanceStatus = 'present';
      if (item?.status === 'permission') {
        status = 'permission';
      } else if (item?.status === 'absent') {
        status = 'absent';
      } else if (!Number.isNaN(dist) && dist > maxDistanceMeters) {
        status = 'absent';
      }

      if (status === 'present') presentCount++;
      else if (status === 'permission') permissionCount++;
      else absentCount++;

      const existing = dbState.attendance.find((a) => a.studentId === stu.id && a.date === date);
      const noteText =
        sanitizeText(item?.note, 200) ||
        (status === 'present'
          ? `NID Auto-Tick ✓ (${roomName}, ${dist}m/${maxDistanceMeters}m)`
          : status === 'permission'
            ? `Hayyama (Permission) — ${roomName}`
            : `Fageenya daree ala / Hafe (${dist}m > ${maxDistanceMeters}m)`);

      if (existing) {
        existing.status = status;
        existing.note = noteText;
        existing.markedBy = `${req.authUser!.fullName} (NID 2m Auto-Tick)`;
        existing.updatedAt = nowIso;
      } else {
        dbState.attendance.unshift({
          id: crypto.randomUUID(),
          studentId: stu.id,
          date,
          status,
          markedBy: `${req.authUser!.fullName} (NID 2m Auto-Tick)`,
          note: noteText,
          updatedAt: nowIso,
        });
      }

      logRecordEvent({
        scope: 'digital_nid',
        eventType: status === 'present' ? 'good' : status === 'permission' ? 'daily' : 'bad',
        studentId: stu.id,
        nationalId: stu.nationalId,
        personName: stu.fullName,
        title: `NID Classroom Scan: ${status.toUpperCase()}`,
        description: `Barataan ${stu.fullName} (NID: ${stu.nationalId}) daree ${roomName} keessatti fageenya ${dist}m/${maxDistanceMeters}m irratti "${status}" jedhamee galmaa'e (${exactTime}).`,
        location: roomName,
        recordedBy: req.authUser!.fullName,
        eventDate: date,
        exactTime,
      });
    }

    if (autoMarkAbsentRemaining) {
      for (const stu of dbState.students) {
        if (matchedStudentIds.has(stu.id)) continue;
        const existing = dbState.attendance.find((a) => a.studentId === stu.id && a.date === date);
        if (!existing) {
          absentCount++;
          dbState.attendance.unshift({
            id: crypto.randomUUID(),
            studentId: stu.id,
            date,
            status: 'absent',
            markedBy: 'NID Auto-Absent',
            note: `NID daree ${roomName} (${maxDistanceMeters}m) keessatti hin argamne (Auto Absent)`,
            updatedAt: nowIso,
          });
        }
      }
    }

    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'online_attendance',
        actionTitle: `NID Scan Attendance (${roomName} · ${maxDistanceMeters}m)`,
        details: `Present: ${presentCount}, Permission: ${permissionCount}, Absent: ${absentCount}`,
        studentsAffected: Math.max(1, presentCount + permissionCount + absentCount),
        beforeValue: 'nid_scan',
        afterValue: `P:${presentCount}/Perm:${permissionCount}/A:${absentCount}`,
      });
    }

    saveDb(dbState);
    res.json({
      attendance: dbState.attendance,
      recordEvents: dbState.recordEvents,
      settings: dbState.settings,
      sufficientLogs: dbState.sufficientLogs,
      presentCount,
      permissionCount,
      absentCount,
      summary: { presentCount, permissionCount, absentCount },
    });
  });

  app.post('/api/staff/nid/attendance-import', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const date = sanitizeText(req.body?.date, 20) || todayDateStr();
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0 || rows.length > 500) {
      res.status(400).json({ error: 'Maaloo tarree attendance 1 hanga 500 gidduu galchi.' });
      return;
    }

    const cleanMatchKey = (value: string) =>
      value
        .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    const unmatchedKeys: string[] = [];

    for (const r of rows) {
      const rawKey = sanitizeText(r?.key || r?.nationalId || r?.fullName, 120);
      const targetKey = cleanMatchKey(rawKey);
      if (!targetKey) continue;

      let stu = dbState.students.find(
        (s) =>
          s.nationalId.trim().toLowerCase() === targetKey ||
          s.studentCode.trim().toLowerCase() === targetKey ||
          cleanMatchKey(s.fullName) === targetKey
      );
      if (!stu && targetKey.length >= 3) {
        const partialMatches = dbState.students.filter(
          (s) =>
            cleanMatchKey(s.fullName).includes(targetKey) ||
            s.nationalId.trim().toLowerCase().includes(targetKey)
        );
        if (partialMatches.length === 1) {
          stu = partialMatches[0];
        }
      }
      if (!stu) {
        unmatchedKeys.push(rawKey);
        continue;
      }

      const rawSt = String(r?.status || 'present').trim().toLowerCase();
      const status: AttendanceStatus =
        rawSt === 'permission' || rawSt === 'p_perm' || rawSt === 'perm' || rawSt === 'hayyama'
          ? 'permission'
          : rawSt === 'absent' || rawSt === 'a' || rawSt === 'hafe' || rawSt === 'x'
            ? 'absent'
            : rawSt === 'late' || rawSt === 'l' || rawSt === 'barfate'
              ? 'late'
              : rawSt === 'online'
                ? 'online'
                : 'present';
      const note = sanitizeText(r?.note, 220) || `Copy-Paste Attendance (${status})`;
      const existing = dbState.attendance.find((a) => a.studentId === stu.id && a.date === date);
      if (existing) {
        existing.status = status;
        existing.note = note;
        existing.markedBy = req.authUser!.fullName;
        existing.updatedAt = nowIso;
      } else {
        dbState.attendance.unshift({
          id: crypto.randomUUID(),
          studentId: stu.id,
          date,
          status,
          markedBy: req.authUser!.fullName,
          note,
          updatedAt: nowIso,
        });
      }
      updatedCount++;
    }

    if (req.authUser && updatedCount > 0) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'online_attendance',
        actionTitle: `Copy-Paste Attendance (${date})`,
        details: `Barattoota ${updatedCount} copy-paste dhaan galmaa'aniiru (hin argamne: ${unmatchedKeys.length}).`,
        studentsAffected: updatedCount,
        beforeValue: 'copy_paste_import',
        afterValue: `matched:${updatedCount}`,
      });
    }

    saveDb(dbState);
    res.json({
      attendance: dbState.attendance,
      updatedCount,
      matchedCount: updatedCount,
      unmatchedKeys,
      sufficientLogs: dbState.sufficientLogs,
    });
  });

  app.delete('/api/staff/attendance/:id', requireAuth, requireStaff, requireEditAccess, (req, res) => {
    const idx = dbState.attendance.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Galmeen attendance kun hin argamne.' });
      return;
    }
    dbState.attendance.splice(idx, 1);
    saveDb(dbState);
    res.json({ attendance: dbState.attendance });
  });

  app.post('/api/staff/record-events', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const validScopes: RecordEventScope[] = ['inside_school', 'outside_school', 'digital_nid', 'security'];
    const validTypes: RecordEventType[] = ['good', 'bad', 'daily', 'security_attempt'];
    const scope: RecordEventScope = validScopes.includes(incoming.scope)
      ? incoming.scope
      : 'inside_school';
    const eventType: RecordEventType = validTypes.includes(incoming.eventType)
      ? incoming.eventType
      : 'daily';
    const title = sanitizeText(incoming.title, 140);
    const description = sanitizeText(incoming.description, 600);
    if (!title || !description) {
      res.status(400).json({ error: 'Mata duree fi ibsa taatee (Event) galchi.' });
      return;
    }
    const stuId = sanitizeText(incoming.studentId, 60);
    const nid = sanitizeText(incoming.nationalId, 40);
    const stu = dbState.students.find(
      (s) =>
        (stuId && s.id === stuId) ||
        (nid && s.nationalId.trim().toLowerCase() === nid.toLowerCase())
    );
    const entry = logRecordEvent({
      scope,
      eventType,
      studentId: stu?.id,
      nationalId: stu?.nationalId || nid || undefined,
      personName: stu?.fullName || sanitizeText(incoming.personName, 120) || 'Hawaasa Mana Barumsaa',
      title,
      description,
      location:
        sanitizeText(incoming.location, 120) ||
        (scope === 'outside_school' ? 'Mooraa Mana Barumsaan Ala' : 'Mooraa Mana Barumsaa Keessa'),
      recordedBy: req.authUser!.fullName,
      eventDate: sanitizeText(incoming.eventDate, 24),
      exactTime: sanitizeText(incoming.exactTime, 20),
    });
    saveDb(dbState);
    res.status(201).json({ entry, recordEvents: dbState.recordEvents });
  });

  app.delete('/api/admin/record-events/:id', requireAuth, requireAdmin, (req, res) => {
    const idx = (dbState.recordEvents || []).findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Taateen kun hin argamne.' });
      return;
    }
    dbState.recordEvents.splice(idx, 1);
    saveDb(dbState);
    res.json({ recordEvents: dbState.recordEvents });
  });

  app.post('/api/admin/app-enter/:key/unblock', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const rawKey = decodeURIComponent(String(req.params.key || '')).toLowerCase();
    if (dbState.loginSecurityStates?.[rawKey]) {
      dbState.loginSecurityStates[rawKey] = {
        ...dbState.loginSecurityStates[rawKey],
        failPhaseCount: 0,
        penaltyTier: 0,
        penaltyUntil: undefined,
        blocked: false,
        updatedAt: new Date().toISOString(),
      };
    }
    dbState.appEnterAlerts = (dbState.appEnterAlerts || []).map((a) =>
      a.enteredUsername.toLowerCase() === rawKey ? { ...a, blocked: false, resolved: true } : a
    );
    recordProtocolEvent(
      'App Enter Guard',
      'ACCOUNT_UNBLOCKED',
      `Akkaawuntiin "${rawKey}" Bulchaan (${req.authUser!.fullName}) irra deebiin banameera (Unblocked).`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({
      loginSecurityStates: dbState.loginSecurityStates,
      appEnterAlerts: dbState.appEnterAlerts,
    });
  });

  app.post('/api/admin/app-enter/:id/resolve', requireAuth, requireAdmin, (req, res) => {
    const item = (dbState.appEnterAlerts || []).find((a) => a.id === req.params.id);
    if (item) item.resolved = true;
    saveDb(dbState);
    res.json({ appEnterAlerts: dbState.appEnterAlerts });
  });

  app.put('/api/staff/nete-notes', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const rawNotes = Array.isArray(req.body?.notes) ? req.body.notes : [];
    const validThemes: NeteColorTheme[] = ['emerald', 'amber', 'sky', 'rose', 'indigo', 'slate', 'teal'];
    const nowIso = new Date().toISOString();
    const cleaned: NeteNoteItem[] = rawNotes
      .slice(0, 120)
      .map((n: Record<string, unknown>, idx: number) => ({
        id: sanitizeText(n?.id, 60) || `nete-${Date.now()}-${idx}`,
        title: sanitizeText(n?.title, 120) || 'Yaadannoo Haaraa',
        content: sanitizeText(n?.content, 3000),
        colorTheme: validThemes.includes(String(n?.colorTheme) as NeteColorTheme)
          ? (String(n.colorTheme) as NeteColorTheme)
          : 'emerald',
        pinned: Boolean(n?.pinned),
        authorName: sanitizeText(n?.authorName, 80) || req.authUser!.fullName,
        createdAt: sanitizeText(n?.createdAt, 40) || nowIso,
        updatedAt: sanitizeText(n?.updatedAt, 40) || nowIso,
      }));
    dbState.neteNotes = cleaned;
    saveDb(dbState);
    res.json({ neteNotes: dbState.neteNotes });
  });

  app.put('/api/admin/funny-config', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const prev = dbState.settings.funnyConfig || getDefaultFunnyConfig();
    const validCats: FunnyPlatformCategory[] = ['tiktok', 'ai_gemini', 'ai_chatgpt', 'social', 'video', 'other'];
    const platforms: FunnyPlatformItem[] = Array.isArray(incoming.platforms)
      ? incoming.platforms
          .slice(0, 40)
          .map((p: Record<string, unknown>, idx: number): FunnyPlatformItem => ({
            id: sanitizeText(p?.id, 50) || `fun-${Date.now()}-${idx}`,
            name: sanitizeText(p?.name, 80) || 'Platform',
            category: validCats.includes(String(p?.category) as FunnyPlatformCategory)
              ? (String(p.category) as FunnyPlatformCategory)
              : 'social',
            url: sanitizeSafeHttpUrl(p?.url),
            description: sanitizeText(p?.description, 220),
            enabled: p?.enabled !== false,
            isBuiltin: Boolean(p?.isBuiltin),
          }))
          .filter((x: FunnyPlatformItem) => Boolean(x.name && x.url))
      : prev.platforms;

    const nextCfg: FunnyConfig = {
      enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : prev.enabled,
      allowTikTok: typeof incoming.allowTikTok === 'boolean' ? incoming.allowTikTok : prev.allowTikTok,
      allowGemini: typeof incoming.allowGemini === 'boolean' ? incoming.allowGemini : prev.allowGemini,
      allowChatGPT: typeof incoming.allowChatGPT === 'boolean' ? incoming.allowChatGPT : prev.allowChatGPT,
      allowSocialMedia:
        typeof incoming.allowSocialMedia === 'boolean'
          ? incoming.allowSocialMedia
          : prev.allowSocialMedia,
      disabledReason: sanitizeText(incoming.disabledReason, 200),
      platforms,
    };

    dbState.settings.funnyConfig = nextCfg;
    recordProtocolEvent(
      'Funny & Social Hub',
      nextCfg.enabled ? 'FUNNY_ENABLED' : 'FUNNY_DISABLED',
      `Bulchaan (${req.authUser!.fullName}) tajaajila Funny & Social Media ${nextCfg.enabled ? 'baneera (ON)' : 'cufeera (OFF)'}.`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({ funnyConfig: nextCfg, settings: dbState.settings });
  });

  app.get('/api/admin/store-users', requireAuth, requireAdmin, (_req, res) => {
    const list: StoreUserSummary[] = [];
    const secStates = dbState.loginSecurityStates || {};
    if (dbState.admin) {
      list.push({
        id: dbState.admin.id,
        fullName: dbState.admin.fullName,
        nationalId: 'ADMIN-OWNER',
        role: 'admin',
        username: dbState.admin.username,
        code: 'ADM-001',
        status: secStates[dbState.admin.username.toLowerCase()]?.blocked ? 'blocked' : 'active',
        passwordProtected: true,
        createdAt: dbState.admin.updatedAt,
      });
    }
    for (const t of dbState.teachers) {
      list.push({
        id: t.id,
        fullName: t.fullName,
        nationalId: t.teacherCode,
        role: 'teacher',
        username: t.username,
        code: t.teacherCode,
        status: secStates[t.username.toLowerCase()]?.blocked ? 'blocked' : 'active',
        passwordProtected: true,
        createdAt: t.createdAt,
      });
    }
    for (const s of dbState.students) {
      list.push({
        id: s.id,
        fullName: s.fullName,
        nationalId: s.nationalId,
        role: 'student',
        username: s.username,
        code: s.studentCode,
        status: secStates[s.username.toLowerCase()]?.blocked ? 'blocked' : 'active',
        passwordProtected: true,
        createdAt: s.createdAt,
      });
      list.push({
        id: `parent-${s.id}`,
        fullName: `Maatii ${s.fullName}`,
        nationalId: s.nationalId,
        role: 'parent',
        username: s.parentUsername,
        code: `${s.studentCode}-P`,
        status: secStates[s.parentUsername.toLowerCase()]?.blocked ? 'blocked' : 'active',
        passwordProtected: true,
        createdAt: s.createdAt,
      });
    }
    res.json({ users: list });
  });

  app.post('/api/admin/store-users', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const fullName = sanitizeText(req.body?.fullName, 120);
    const nationalId = sanitizeText(req.body?.nationalId, 40);
    const role: UserRole = req.body?.role === 'teacher' ? 'teacher' : 'student';
    const rawUsername = sanitizeText(req.body?.username, 40).toLowerCase();
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (!fullName || !nationalId) {
      res.status(400).json({ error: 'Maqaa guutuu fi Lakk. National ID galchi.' });
      return;
    }

    const existing = collectAllUsernames();
    const username =
      rawUsername && !existing.has(rawUsername)
        ? rawUsername
        : makeUniqueUsername(role === 'teacher' ? 'bars' : '', fullName, existing);
    const password = rawPassword.length >= 4 ? rawPassword.slice(0, 64) : generateReadablePassword();
    const now = new Date().toISOString();

    if (role === 'teacher') {
      const code = `TCH-${String(dbState.teachers.length + 1).padStart(3, '0')}`;
      const stored: StoredTeacher = {
        id: crypto.randomUUID(),
        teacherCode: nationalId || code,
        fullName,
        subject: sanitizeText(req.body?.subject, 80) || dbState.settings.subjectName,
        phone: sanitizeText(req.body?.phone, 40),
        username,
        passwordHash: hashPassword(password),
        createdAt: now,
        updatedAt: now,
      };
      dbState.teachers.push(stored);
      saveDb(dbState);
      res.status(201).json({
        createdRole: 'teacher',
        teacher: stripTeacherHash(stored),
        credential: {
          fullName,
          nationalId: stored.teacherCode,
          username,
          temporaryPassword: password,
          role: 'teacher',
        },
      });
      return;
    }

    const nextIdx = dbState.students.length + 1;
    const studentCode = `STU-${String(nextIdx).padStart(3, '0')}`;
    const parentUsername = makeUniqueUsername('maatii', fullName, existing);
    const parentPass = generateReadablePassword();
    const scores: Record<string, number> = {};
    for (const col of dbState.settings.columns) scores[col.id] = 0;

    const storedStu: StoredStudent = {
      id: crypto.randomUUID(),
      studentCode,
      nationalId,
      fullName,
      gender: req.body?.gender === 'F' ? 'F' : 'M',
      username,
      parentUsername,
      stream: dbState.settings.activeStream,
      passwordHash: hashPassword(password),
      parentPasswordHash: hashPassword(parentPass),
      scores,
      subjectScores: {},
      conduct: "Baay'ee Gaarii / Very Good",
      conductSem1: 'A',
      conductSem2: '',
      absencesSem1: 0,
      absencesSem2: 0,
      rosterNotes: [],
      createdAt: now,
      updatedAt: now,
    };
    dbState.students.push(storedStu);
    saveDb(dbState);
    res.status(201).json({
      createdRole: 'student',
      student: stripStudentHash(storedStu),
      credential: {
        fullName,
        nationalId,
        username,
        temporaryPassword: password,
        parentUsername,
        parentTemporaryPassword: parentPass,
        role: 'student',
      },
    });
  });

  app.post('/api/admin/store-users/:role/:id/set-password', requireAuth, requireAdmin, (req, res) => {
    const role = req.params.role;
    const id = req.params.id;
    const newPassword =
      typeof req.body?.password === 'string' && req.body.password.trim().length >= 4
        ? req.body.password.trim().slice(0, 64)
        : generateReadablePassword();

    const now = new Date().toISOString();
    if (role === 'teacher') {
      const t = dbState.teachers.find((x) => x.id === id);
      if (!t) {
        res.status(404).json({ error: 'Barsiisaan hin argamne.' });
        return;
      }
      t.passwordHash = hashPassword(newPassword);
      t.updatedAt = now;
      saveDb(dbState);
      res.json({ ok: true, username: t.username, temporaryPassword: newPassword });
      return;
    }

    const stuId = role === 'parent' ? id.replace(/^parent-/, '') : id;
    const s = dbState.students.find((x) => x.id === stuId);
    if (!s) {
      res.status(404).json({ error: 'Barataan hin argamne.' });
      return;
    }
    if (role === 'parent') {
      s.parentPasswordHash = hashPassword(newPassword);
      s.updatedAt = now;
      saveDb(dbState);
      res.json({ ok: true, username: s.parentUsername, temporaryPassword: newPassword });
      return;
    }

    s.passwordHash = hashPassword(newPassword);
    s.updatedAt = now;
    saveDb(dbState);
    res.json({ ok: true, username: s.username, temporaryPassword: newPassword });
  });

  app.put('/api/staff/edit-all', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const callerIsAdmin = req.authUser?.role === 'admin';
    const semCtrl = dbState.settings.semesterControl || getDefaultSemesterControl();
    const sem1Locked = !callerIsAdmin && Boolean(semCtrl.sem2Started);
    const sem2Locked =
      !callerIsAdmin &&
      (Boolean(semCtrl.sem2Ended) ||
        (Boolean(semCtrl.sem2DeadlineDate) && todayDateStr() > semCtrl.sem2DeadlineDate));
    const now = new Date().toISOString();

    if (Array.isArray(incoming.deleteStudentIds) && incoming.deleteStudentIds.length > 0) {
      const delSet = new Set(
        incoming.deleteStudentIds.map((x: unknown) => sanitizeText(x, 64)).filter(Boolean)
      );
      dbState.students = dbState.students.filter((s) => !delSet.has(s.id));
      dbState.attendance = dbState.attendance.filter((a) => !delSet.has(a.studentId));
      dbState.errorReports = dbState.errorReports.filter((r) => !delSet.has(r.studentId));
    }

    if (Array.isArray(incoming.students)) {
      for (const upd of incoming.students.slice(0, 500)) {
        const stu = dbState.students.find((s) => s.id === upd?.id);
        if (!stu) continue;
        if (typeof upd.fullName === 'string' && upd.fullName.trim()) {
          stu.fullName = sanitizeText(upd.fullName, 100);
        }
        if (typeof upd.nationalId === 'string' && upd.nationalId.trim()) {
          stu.nationalId = sanitizeText(upd.nationalId, 32);
        }
        if (upd.gender === 'M' || upd.gender === 'F') {
          stu.gender = upd.gender;
        }
        if (typeof upd.section === 'string') {
          stu.section = sanitizeText(upd.section, 30);
        }
        if (typeof upd.guardianPhone === 'string') {
          stu.guardianPhone = sanitizeText(upd.guardianPhone, 30);
        }
        if (typeof upd.note === 'string') {
          stu.note = sanitizeText(upd.note, 250);
        }
        if (typeof upd.conduct === 'string') {
          stu.conduct = sanitizeText(upd.conduct, 80);
        }
        if (!sem1Locked && ['A', 'B', 'C', 'D', ''].includes(String(upd.conductSem1))) {
          stu.conductSem1 = upd.conductSem1 as ConductGrade | '';
        }
        if (!sem2Locked && ['A', 'B', 'C', 'D', ''].includes(String(upd.conductSem2))) {
          stu.conductSem2 = upd.conductSem2 as ConductGrade | '';
        }
        if (!sem1Locked && upd.absencesSem1 !== undefined && !Number.isNaN(Number(upd.absencesSem1))) {
          stu.absencesSem1 = Math.max(0, Math.round(Number(upd.absencesSem1)));
        }
        if (!sem2Locked && upd.absencesSem2 !== undefined && !Number.isNaN(Number(upd.absencesSem2))) {
          stu.absencesSem2 = Math.max(0, Math.round(Number(upd.absencesSem2)));
        }
        if (typeof upd.stream === 'string' && ALL_GRADE_STREAMS.includes(upd.stream as GradeStreamKey)) {
          stu.stream = upd.stream as GradeStreamKey;
        }
        if (upd.scores && typeof upd.scores === 'object') {
          for (const col of dbState.settings.columns) {
            if (col.id in upd.scores) {
              const v = Number(upd.scores[col.id]);
              if (!Number.isNaN(v) && v >= 0) stu.scores[col.id] = Math.round(v * 100) / 100;
            }
          }
        }
        if (upd.subjectScores && typeof upd.subjectScores === 'object') {
          if (!stu.subjectScores) stu.subjectScores = {};
          for (const [k, rawV] of Object.entries(upd.subjectScores)) {
            const v = Number(rawV);
            if (!Number.isNaN(v) && v >= 0) stu.subjectScores[sanitizeText(k, 40)] = Math.round(v * 100) / 100;
          }
        }
        stu.updatedAt = now;
      }
    }

    if (Array.isArray(incoming.teachers) && callerIsAdmin) {
      for (const tu of incoming.teachers.slice(0, 100)) {
        const t = dbState.teachers.find((x) => x.id === tu?.id);
        if (!t) continue;
        if (typeof tu.fullName === 'string' && tu.fullName.trim()) {
          t.fullName = sanitizeText(tu.fullName, 100);
        }
        if (typeof tu.subject === 'string' && tu.subject.trim()) {
          t.subject = sanitizeText(tu.subject, 80);
        }
        if (typeof tu.phone === 'string') {
          t.phone = sanitizeText(tu.phone, 40);
        }
        if (typeof tu.roleTitle === 'string') {
          t.roleTitle = sanitizeText(tu.roleTitle, 80);
        }
        if (typeof tu.department === 'string') {
          t.department = sanitizeText(tu.department, 80);
        }
        if (tu.status === 'active' || tu.status === 'on_leave') {
          t.status = tu.status;
        }
        t.updatedAt = now;
      }
    }

    if (req.authUser && Array.isArray(incoming.students) && incoming.students.length > 0) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'score_entry',
        actionTitle: `Edit All (${incoming.students.length} barattoota)`,
        details: `Gulaallii jumlaa (Edit All) barattoota ${incoming.students.length} irratti raawwatame.`,
        studentsAffected: incoming.students.length,
        beforeValue: 'bulk_edit',
        afterValue: `${incoming.students.length} updated`,
      });
    }

    saveDb(dbState);
    res.json({
      students: dbState.students.map(stripStudentHash),
      teachers: dbState.teachers.map(stripTeacherHash),
      attendance: dbState.attendance,
      sufficientLogs: dbState.sufficientLogs,
    });
  });

  app.put('/api/staff/my-profile', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const incoming = req.body || {};
    const caller = req.authUser!;
    const now = new Date().toISOString();
    let updatedUser: AuthUser = { ...caller };

    if (caller.role === 'admin' && dbState.admin) {
      if (typeof incoming.fullName === 'string' && incoming.fullName.trim()) {
        dbState.admin.fullName = sanitizeText(incoming.fullName, 100);
        updatedUser.fullName = dbState.admin.fullName;
      }
      dbState.admin.updatedAt = now;
      if (typeof incoming.appOwnerName === 'string') {
        dbState.settings.appOwnerName = sanitizeText(incoming.appOwnerName, 100);
      }
      if (typeof incoming.schoolName === 'string' && incoming.schoolName.trim()) {
        dbState.settings.schoolName = sanitizeText(incoming.schoolName, 100);
      }
      if (typeof incoming.principalName === 'string') {
        dbState.settings.principalName = sanitizeText(incoming.principalName, 100);
      }
      if (typeof incoming.registrarName === 'string') {
        dbState.settings.registrarName = sanitizeText(incoming.registrarName, 100);
      }
      if (typeof incoming.teacherName === 'string') {
        dbState.settings.teacherName = sanitizeText(incoming.teacherName, 100);
      }
      if (typeof incoming.subjectName === 'string' && incoming.subjectName.trim()) {
        dbState.settings.subjectName = sanitizeText(incoming.subjectName, 80);
      }
      if (typeof incoming.gradeLevel === 'string' && incoming.gradeLevel.trim()) {
        dbState.settings.gradeLevel = sanitizeText(incoming.gradeLevel, 40);
      }
      if (typeof incoming.academicYear === 'string' && incoming.academicYear.trim()) {
        dbState.settings.academicYear = sanitizeText(incoming.academicYear, 40);
      }
      if (typeof incoming.reportDate === 'string' && incoming.reportDate.trim()) {
        dbState.settings.reportDate = sanitizeText(incoming.reportDate, 30);
      }
    } else if (caller.role === 'teacher') {
      const teacher = dbState.teachers.find((t) => t.id === caller.teacherId);
      if (teacher) {
        if (typeof incoming.fullName === 'string' && incoming.fullName.trim()) {
          teacher.fullName = sanitizeText(incoming.fullName, 100);
          updatedUser.fullName = teacher.fullName;
        }
        if (typeof incoming.subject === 'string' && incoming.subject.trim()) {
          teacher.subject = sanitizeText(incoming.subject, 80);
        }
        if (typeof incoming.phone === 'string') {
          teacher.phone = sanitizeText(incoming.phone, 40);
        }
        teacher.updatedAt = now;
      }
    }

    recordProtocolEvent(
      'Profile Edit',
      'MY_PROFILE_UPDATED',
      `Eenyummaan (${updatedUser.fullName}) haaromfameera.`,
      updatedUser.fullName,
      updatedUser.role
    );
    saveDb(dbState);
    res.json({
      user: updatedUser,
      token: signToken(updatedUser),
      settings: dbState.settings,
      teachers: dbState.teachers.map(stripTeacherHash),
    });
  });

  app.put('/api/staff/profile-edit/student/:id', requireAuth, requireStaff, requireEditAccess, (req: AuthedRequest, res) => {
    const stu = dbState.students.find((s) => s.id === req.params.id);
    if (!stu) {
      res.status(404).json({ error: 'Barataan kun hin argamne.' });
      return;
    }
    const incoming = req.body || {};
    const callerIsAdmin = req.authUser?.role === 'admin';
    const semCtrl = dbState.settings.semesterControl || getDefaultSemesterControl();
    const sem1Locked = !callerIsAdmin && Boolean(semCtrl.sem2Started);
    const sem2Locked =
      !callerIsAdmin &&
      (Boolean(semCtrl.sem2Ended) ||
        (Boolean(semCtrl.sem2DeadlineDate) && todayDateStr() > semCtrl.sem2DeadlineDate));
    const now = new Date().toISOString();

    if (typeof incoming.fullName === 'string' && incoming.fullName.trim()) {
      stu.fullName = sanitizeText(incoming.fullName, 120);
    }
    if (incoming.gender === 'M' || incoming.gender === 'F') {
      stu.gender = incoming.gender;
    }
    if (typeof incoming.nationalId === 'string' && incoming.nationalId.trim()) {
      stu.nationalId = sanitizeText(incoming.nationalId, 40);
    }
    if (typeof incoming.studentCode === 'string' && incoming.studentCode.trim()) {
      stu.studentCode = sanitizeText(incoming.studentCode, 24);
    }
    if (typeof incoming.stream === 'string' && ALL_GRADE_STREAMS.includes(incoming.stream as GradeStreamKey)) {
      stu.stream = incoming.stream as GradeStreamKey;
    }
    if (typeof incoming.section === 'string') {
      stu.section = sanitizeText(incoming.section, 30);
    }
    if (typeof incoming.guardianPhone === 'string') {
      stu.guardianPhone = sanitizeText(incoming.guardianPhone, 40);
    }
    if (typeof incoming.note === 'string') {
      stu.note = sanitizeText(incoming.note, 300);
    }
    if (typeof incoming.conduct === 'string') {
      stu.conduct = sanitizeText(incoming.conduct, 100);
    }
    if (!sem1Locked && ['A', 'B', 'C', 'D', ''].includes(String(incoming.conductSem1))) {
      stu.conductSem1 = incoming.conductSem1 as ConductGrade | '';
    }
    if (!sem2Locked && ['A', 'B', 'C', 'D', ''].includes(String(incoming.conductSem2))) {
      stu.conductSem2 = incoming.conductSem2 as ConductGrade | '';
    }
    if (!sem1Locked && incoming.absencesSem1 !== undefined && !Number.isNaN(Number(incoming.absencesSem1))) {
      stu.absencesSem1 = Math.max(0, Math.round(Number(incoming.absencesSem1)));
    }
    if (!sem2Locked && incoming.absencesSem2 !== undefined && !Number.isNaN(Number(incoming.absencesSem2))) {
      stu.absencesSem2 = Math.max(0, Math.round(Number(incoming.absencesSem2)));
    }
    if (Array.isArray(incoming.rosterNotes)) {
      stu.rosterNotes = incoming.rosterNotes
        .slice(0, 30)
        .map((n: unknown) => sanitizeText(n, 200))
        .filter(Boolean);
    }
    if (Array.isArray(incoming.customInfo)) {
      stu.customInfo = incoming.customInfo
        .slice(0, 30)
        .map((item: Record<string, unknown>, idx: number): CustomStudentInfoItem => ({
          id: sanitizeText(item.id, 50) || `info-${Date.now()}-${idx}`,
          label: sanitizeText(item.label, 80) || 'Dabalata',
          value: sanitizeText(item.value, 300),
          addedBy: sanitizeText(item.addedBy, 80) || req.authUser?.fullName,
          createdAt: sanitizeText(item.createdAt, 40) || now,
        }))
        .filter((x: CustomStudentInfoItem) => x.value.length > 0);
    }
    stu.updatedAt = now;

    // Sync linked StudentRegistrationRecord (or create one if family/personal fields were provided)
    const regPayload = incoming.registrationProfile;
    if (regPayload && typeof regPayload === 'object') {
      const regIdx = dbState.registrations.findIndex(
        (r) =>
          r.linkedStudentId === stu.id ||
          (r.nationalId && stu.nationalId && r.nationalId.toLowerCase() === stu.nationalId.toLowerCase())
      );
      const existingReg = regIdx >= 0 ? dbState.registrations[regIdx] : null;
      const customFields: RegistrationCustomField[] = Array.isArray(regPayload.customFields)
        ? regPayload.customFields
            .slice(0, 30)
            .map((f: { id?: unknown; label?: unknown; value?: unknown }, idx: number) => ({
              id: sanitizeText(f?.id, 40) || `rf-${Date.now()}-${idx}`,
              label: sanitizeText(f?.label, 80),
              value: sanitizeText(f?.value, 240),
            }))
            .filter((f: RegistrationCustomField) => Boolean(f.label && f.value))
        : existingReg?.customFields || [];

      const updatedReg: StudentRegistrationRecord = {
        id: existingReg?.id || crypto.randomUUID(),
        studentFullName: stu.fullName,
        motherFullName:
          typeof regPayload.motherFullName === 'string'
            ? sanitizeText(regPayload.motherFullName, 140)
            : existingReg?.motherFullName || '',
        gender: stu.gender === 'F' ? 'F' : 'M',
        studentDob:
          typeof regPayload.studentDob === 'string'
            ? sanitizeText(regPayload.studentDob, 40)
            : existingReg?.studentDob || '',
        fatherDob:
          typeof regPayload.fatherDob === 'string'
            ? sanitizeText(regPayload.fatherDob, 40)
            : existingReg?.fatherDob || '',
        motherDob:
          typeof regPayload.motherDob === 'string'
            ? sanitizeText(regPayload.motherDob, 40)
            : existingReg?.motherDob || '',
        birthPlace:
          typeof regPayload.birthPlace === 'string'
            ? sanitizeText(regPayload.birthPlace, 120)
            : existingReg?.birthPlace || '',
        currentAddress:
          typeof regPayload.currentAddress === 'string'
            ? sanitizeText(regPayload.currentAddress, 180)
            : existingReg?.currentAddress || '',
        livingWith:
          typeof regPayload.livingWith === 'string'
            ? sanitizeText(regPayload.livingWith, 140)
            : existingReg?.livingWith || '',
        familyPhone: stu.guardianPhone || existingReg?.familyPhone || '',
        nationalId: stu.nationalId,
        gradeStream: stu.stream || dbState.settings.activeStream,
        section: stu.section || '',
        studentPhoto:
          regPayload.studentPhoto !== undefined
            ? sanitizeRegFile(regPayload.studentPhoto)
            : existingReg?.studentPhoto || null,
        certificateFile:
          regPayload.certificateFile !== undefined
            ? sanitizeRegFile(regPayload.certificateFile)
            : existingReg?.certificateFile || null,
        birthCertificateFile:
          regPayload.birthCertificateFile !== undefined
            ? sanitizeRegFile(regPayload.birthCertificateFile)
            : existingReg?.birthCertificateFile || null,
        nationalIdFile:
          regPayload.nationalIdFile !== undefined
            ? sanitizeRegFile(regPayload.nationalIdFile)
            : existingReg?.nationalIdFile || null,
        customFields,
        notes: stu.note || existingReg?.notes || '',
        status: existingReg?.status || 'submitted',
        linkedStudentId: stu.id,
        savedBy: req.authUser?.fullName || 'Staff',
        createdAt: existingReg?.createdAt || now,
        updatedAt: now,
        submittedAt: existingReg?.submittedAt || now,
      };
      if (regIdx >= 0) {
        dbState.registrations[regIdx] = updatedReg;
      } else {
        dbState.registrations.unshift(updatedReg);
      }
    }

    recordProtocolEvent(
      'Profile Edit',
      'STUDENT_PROFILE_UPDATED',
      `Profile guutuu barataa (${stu.fullName} · ${stu.nationalId}) iddoo tokkotti haaromfameera.`,
      req.authUser?.fullName || 'Staff',
      req.authUser?.role || 'admin'
    );
    if (req.authUser) {
      recordSufficientWork({
        actor: req.authUser,
        category: 'conduct_eval',
        actionTitle: `Profile & Amala Barataa (${stu.fullName})`,
        details: `Profile guutuu fi amalli barataa (${stu.conductSem1 || '-'}/${stu.conductSem2 || '-'}) haaromfame.`,
        targetStudentId: stu.id,
        targetStudentName: stu.fullName,
        studentsAffected: 1,
        beforeValue: 'profile_edit',
        afterValue: `Cond:${stu.conductSem1 || '-'}/${stu.conductSem2 || '-'}`,
      });
    }
    saveDb(dbState);
    res.json({
      student: stripStudentHash(stu),
      students: dbState.students.map(stripStudentHash),
      registrations: dbState.registrations,
      sufficientLogs: dbState.sufficientLogs,
    });
  });

  // ---------------- SUFFICIENT WORK LEDGER, MENU/WORKERS EDIT & TIER-1 HEALTH ----------------

  app.post('/api/staff/sufficient/log-work', requireAuth, requireStaff, (req: AuthedRequest, res) => {
    const validCategories: SufficientWorkCategory[] = [
      'lesson_delivery',
      'score_entry',
      'online_attendance',
      'conduct_eval',
      'activity_story',
      'registration',
      'assessment_audit',
    ];
    const category = validCategories.includes(req.body?.category as SufficientWorkCategory)
      ? (req.body.category as SufficientWorkCategory)
      : 'lesson_delivery';
    const actionTitle = sanitizeText(req.body?.actionTitle, 120);
    const details = sanitizeText(req.body?.details, 400);
    const subject = sanitizeText(req.body?.subject, 80) || dbState.settings.subjectName;
    const classStream = sanitizeText(req.body?.classStream, 60) || dbState.settings.gradeLevel;
    const studentsAffected = Math.max(1, Math.min(2000, Number(req.body?.studentsAffected) || 1));
    const evidenceNote = sanitizeText(req.body?.evidenceNote, 240);

    if (!actionTitle || !details) {
      res.status(400).json({ error: 'Maaloo mata duree fi ibsa hojii galchi.' });
      return;
    }

    const entry = recordSufficientWork({
      actor: req.authUser!,
      category,
      actionTitle,
      details,
      subject,
      classStream,
      studentsAffected,
      beforeValue: 'online_submission',
      afterValue: `${studentsAffected} students · ${subject}`,
      evidenceNote,
    });
    recordProtocolEvent(
      'Sufficient',
      'TEACHER_ONLINE_WORK_LOGGED',
      `${req.authUser!.fullName} hojii "${actionTitle}" Sufficient keessatti online galmeesse.`,
      req.authUser!.fullName,
      req.authUser!.role
    );
    saveDb(dbState);
    res.status(201).json({ entry, sufficientLogs: dbState.sufficientLogs });
  });

  app.post('/api/admin/sufficient/:id/verify', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const logItem = (dbState.sufficientLogs || []).find((x) => x.id === req.params.id);
    if (!logItem) {
      res.status(404).json({ error: 'Galmeen hojii hin argamne.' });
      return;
    }
    const status = req.body?.status === 'flagged' ? 'flagged' : 'verified';
    const note = sanitizeText(req.body?.reason, 180);
    logItem.verificationStatus = status;
    logItem.verifiedBy = req.authUser!.fullName;
    logItem.verifiedAt = new Date().toISOString();
    logItem.corruptionFlag = status === 'flagged';
    if (status === 'flagged') {
      logItem.pointsEarned = 0;
      if (note) {
        logItem.corruptionReason = note;
      }
    } else {
      logItem.corruptionReason = undefined;
      if (logItem.pointsEarned === 0) {
        logItem.pointsEarned = getCategoryPoints(logItem.category, logItem.studentsAffected);
      }
    }
    recordProtocolEvent(
      'Sufficient Audit',
      status === 'verified' ? 'WORK_VERIFIED' : 'CORRUPTION_FLAGGED',
      `Hojii ${logItem.teacherName} (${logItem.title}) -> ${status.toUpperCase()}`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({ log: logItem, sufficientLogs: dbState.sufficientLogs });
  });

  app.get('/api/staff/sufficient/verify-chain', requireAuth, requireStaff, (_req, res) => {
    const result = verifySufficientChain();
    res.json(result);
  });

  app.get('/api/admin/server-health', requireAuth, requireStaff, (_req, res) => {
    const chain = verifySufficientChain();
    const avgResponseMs =
      serverTelemetry.requestsServed > 0
        ? Math.round((serverTelemetry.totalResponseMs / serverTelemetry.requestsServed) * 100) / 100
        : 0.4;
    const mem = process.memoryUsage();
    const metrics: ServerHealthMetrics = {
      tier: 'Tier-1 High-Performance Node Engine (Gzip + Atomic Async I/O)',
      uptimeSeconds: Math.round(process.uptime()),
      avgResponseMs,
      requestsServed: serverTelemetry.requestsServed,
      compressionEnabled: true,
      atomicPersistence: true,
      pendingDbFlush: dbWriteInFlight || dbWriteQueued !== null,
      memoryRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
      heapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
      dbSizeKb: serverTelemetry.dbSizeKb,
      revokedSessionsCount: revokedTokens.size,
      sufficientChainValid: chain.intact,
      sufficientEntriesCount: chain.totalEntries,
      corruptionFlagsCount: (dbState.sufficientLogs || []).filter(
        (x) => x.verificationStatus === 'flagged' || x.corruptionFlag
      ).length,
    };
    res.json({ metrics });
  });

  app.put('/api/admin/menu-labels', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const incoming = req.body?.customMenuTitles;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Maqaa Menu sirrii galchi.' });
      return;
    }
    const cleanMap: Record<string, string> = {};
    for (const [key, val] of Object.entries(incoming as Record<string, unknown>)) {
      const k = sanitizeText(key, 40);
      const v = sanitizeText(val, 40);
      if (k && v) cleanMap[k] = v;
    }
    dbState.settings.customMenuTitles = cleanMap;
    recordProtocolEvent(
      'Menu Customization',
      'MENU_LABELS_UPDATED',
      `Maqaan tarree Menu (${Object.keys(cleanMap).length}) Bulchaan haaromfame.`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({ settings: dbState.settings });
  });

  app.put('/api/staff/workers', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const workers = Array.isArray(req.body?.workers) ? req.body.workers : [];
    const now = new Date().toISOString();
    let updatedCount = 0;
    for (const w of workers.slice(0, 150)) {
      const teacher = dbState.teachers.find((t) => t.id === w?.id);
      if (!teacher) continue;
      if (typeof w.fullName === 'string' && w.fullName.trim()) {
        teacher.fullName = sanitizeText(w.fullName, 100);
      }
      if (typeof w.subject === 'string' && w.subject.trim()) {
        teacher.subject = sanitizeText(w.subject, 80);
      }
      if (typeof w.phone === 'string') {
        teacher.phone = sanitizeText(w.phone, 40);
      }
      if (typeof w.roleTitle === 'string') {
        teacher.roleTitle = sanitizeText(w.roleTitle, 80);
      }
      if (typeof w.department === 'string') {
        teacher.department = sanitizeText(w.department, 80);
      }
      if (w.status === 'active' || w.status === 'on_leave') {
        teacher.status = w.status;
      }
      teacher.updatedAt = now;
      updatedCount += 1;
    }
    recordProtocolEvent(
      'Workers Edit',
      'WORKERS_UPDATED',
      `Ogeeyyiin & hojjettoonni ${updatedCount} maqaa fi gaheen isaanii haaromfame.`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({ teachers: dbState.teachers.map(stripTeacherHash) });
  });

  app.get('/api/admin/backup-export', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    recordProtocolEvent(
      'System Backup',
      'FULL_BACKUP_EXPORTED',
      `Kuusaan odeeffannoo guutuu (.json) Bulchaan buufameera.`,
      req.authUser!.fullName,
      'admin'
    );
    res.json({
      exportedAt: new Date().toISOString(),
      buildVersion: APP_BUILD_VERSION,
      settings: dbState.settings,
      teachers: dbState.teachers.map(stripTeacherHash),
      students: dbState.students.map(stripStudentHash),
      attendance: dbState.attendance,
      activities: dbState.activities,
      stories: dbState.stories,
      registrations: dbState.registrations,
      sufficientLogs: dbState.sufficientLogs || [],
      protocolLogs: dbState.protocolLogs || [],
    });
  });

  // ---------------- APP IDEAS (AUTO-UPDATE FEATURE BOARD) & WALLET BALANCE CONTROL ----------------

  app.post('/api/admin/app-ideas', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const title = sanitizeText(req.body?.title, 140);
    const description = sanitizeText(req.body?.description, 800);
    const priority =
      req.body?.priority === 'high' || req.body?.priority === 'medium' ? req.body.priority : 'normal';
    const status =
      req.body?.status === 'planned' || req.body?.status === 'in_progress' ? req.body.status : 'applied';
    if (!title || !description) {
      res.status(400).json({ error: 'Mata duree fi ibsa yaada haaraa galchi.' });
      return;
    }
    const now = new Date().toISOString();
    const idea: AppIdeaUpdateItem = {
      id: crypto.randomUUID(),
      title,
      description,
      priority,
      status,
      addedBy: req.authUser?.fullName || 'Mitiku Mamo',
      createdAt: now,
      updatedAt: now,
    };
    dbState.settings.appIdeas = [idea, ...(dbState.settings.appIdeas || [])].slice(0, 200);
    dynamicIdeasRevision += 1;
    recordProtocolEvent(
      'App Auto-Update Idea',
      'APP_IDEA_ADDED',
      `Yaadni haaraan "${title}" dabalamee auto-update irratti active ta'e.`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.status(201).json({
      idea,
      appIdeas: dbState.settings.appIdeas,
      version: getEffectiveBuildVersion(),
    });
  });

  app.patch('/api/admin/app-ideas/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const list = dbState.settings.appIdeas || [];
    const idea = list.find((item) => item.id === req.params.id);
    if (!idea) {
      res.status(404).json({ error: 'Yaadni kun hin argamne.' });
      return;
    }
    if (req.body?.status === 'applied' || req.body?.status === 'in_progress' || req.body?.status === 'planned') {
      idea.status = req.body.status;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      idea.title = sanitizeText(req.body.title, 140);
    }
    if (typeof req.body?.description === 'string' && req.body.description.trim()) {
      idea.description = sanitizeText(req.body.description, 800);
    }
    idea.updatedAt = new Date().toISOString();
    dynamicIdeasRevision += 1;
    saveDb(dbState);
    res.json({ idea, appIdeas: dbState.settings.appIdeas, version: getEffectiveBuildVersion() });
  });

  app.delete('/api/admin/app-ideas/:id', requireAuth, requireAdmin, (req, res) => {
    dbState.settings.appIdeas = (dbState.settings.appIdeas || []).filter((i) => i.id !== req.params.id);
    dynamicIdeasRevision += 1;
    saveDb(dbState);
    res.json({ appIdeas: dbState.settings.appIdeas, version: getEffectiveBuildVersion() });
  });

  app.post('/api/admin/wallet/credit', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const targetUsername = sanitizeText(req.body?.username, 60).toLowerCase();
    const amountEtb = Math.max(0, Math.min(1_000_000, Number(req.body?.amountEtb) || 0));
    if (!targetUsername) {
      res.status(400).json({ error: 'Username fayyadamaa galchi.' });
      return;
    }
    if (!dbState.settings.walletCredits) dbState.settings.walletCredits = {};
    dbState.settings.walletCredits[targetUsername] = Math.round(amountEtb * 100) / 100;
    recordProtocolEvent(
      'Balance Access Control',
      'USER_BALANCE_UPDATED',
      `Balance fayyadamaa "${targetUsername}" gara ${amountEtb} ETB tti jijjiirame.`,
      req.authUser!.fullName,
      'admin'
    );
    saveDb(dbState);
    res.json({ settings: dbState.settings, walletCredits: dbState.settings.walletCredits });
  });

  app.get('/api/staff/source-overview', requireAuth, requireStaff, (_req, res) => {
    res.json({
      appName: 'Winner Country · Created by Mitiku Mamo',
      runtime: 'Express + React 19 + TypeScript + Vite + Tailwind CSS v4',
      levelsCount: ALL_GRADE_STREAMS.length,
      counts: {
        students: dbState.students.length,
        teachers: dbState.teachers.length,
        attendanceRecords: dbState.attendance.length,
        stories: dbState.stories.length,
        teacherConducts: dbState.teacherConducts.length,
        registrations: dbState.registrations.length,
        libraryItems: dbState.libraryItems.length,
        payments: dbState.payments.length,
        errorReports: dbState.errorReports.length,
        chatMessages: dbState.chatMessages.length,
        recordEvents: (dbState.recordEvents || []).length,
        appEnterAlerts: (dbState.appEnterAlerts || []).length,
        neteNotes: (dbState.neteNotes || []).length,
      },
      securityPosture: {
        passwordHashing: 'scrypt + 16-byte random salt',
        sessionTokens: 'HMAC-SHA256 signed Bearer tokens (server-side memory secret)',
        nationalIdGate: Boolean(dbState.settings.requireNationalIdForScores),
        editFeeEtb: 200,
        sem1Locked: Boolean(dbState.settings.semesterControl?.sem2Started),
        sem2Locked: Boolean(dbState.settings.semesterControl?.sem2Ended),
        chatAutoModeration: true,
        progressiveIntrusionLockout: '4 fails -> 10m -> 3 fails -> 2h -> 1 fail -> Blocked',
        adminConfigured: Boolean(dbState.admin),
      },
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html') || filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint hin argamne.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Winner Country (Created by Mitiku Mamo) active on http://0.0.0.0:${PORT} (Worldwide, Desktop & Mobile Data Ready)`);
  });
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
