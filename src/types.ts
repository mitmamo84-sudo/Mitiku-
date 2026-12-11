import { DEFAULT_FINFINNEE_CURRICULUM, type GradeStreamKey, type SubjectItem } from './utils/curriculum.ts';
import type { CustomLanguage } from './utils/i18n.ts';

export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface AssessmentColumn {
  id: string;
  name: string;
  maxScore: number;
}

export interface ThresholdSettings {
  lowMax: number;      // default 9  -> 9 fi 9 gadi (<= 9)
  midMin: number;      // default 10 -> 10 fi 10 ol (>= 10)
  highMin: number;     // default 15 -> 15 fi 15 ol (>= 15)
  basis: 'total' | string; // 'total' or specific column id
}

export type StudentGender = 'M' | 'F';
export type ConductGrade = 'A' | 'B' | 'C' | 'D';

export type PaymentServiceKey = 'assessment' | 'med_exam' | 'final_exam' | 'roster' | 'edit_access';

export const SERVICE_FEES: Record<
  PaymentServiceKey,
  { key: PaymentServiceKey; labelOm: string; labelEn: string; amountEtb: number }
> = {
  assessment: {
    key: 'assessment',
    labelOm: 'Assessment (Madaallii Walitti Fufaa)',
    labelEn: 'Continuous Assessment',
    amountEtb: 15,
  },
  med_exam: {
    key: 'med_exam',
    labelOm: 'Med Exam (Qormaata Walakkaa)',
    labelEn: 'Mid-Term Exam',
    amountEtb: 20,
  },
  final_exam: {
    key: 'final_exam',
    labelOm: 'Final Exam (Qormaata Xumuraa)',
    labelEn: 'Final Exam',
    amountEtb: 50,
  },
  roster: {
    key: 'roster',
    labelOm: 'Roster & Transfer Sheet',
    labelEn: 'Roster & Transfer Sheet',
    amountEtb: 100,
  },
  edit_access: {
    key: 'edit_access',
    labelOm: 'Edit Gochuu (Waan Kaminuu Edit)',
    labelEn: 'Edit Access Fee (200 ETB)',
    amountEtb: 200,
  },
};

export interface SemesterControlConfig {
  sem2Started: boolean;
  sem2Ended: boolean;
  sem2DeadlineDate: string;
}

export interface RoleUseEntry {
  id: string;
  roleNameOm: string;
  roleNameEn: string;
  description: string;
  isSystem: boolean;
  canEdit: boolean;
  modules: string[];
}

export type LibraryMediaType = 'book' | 'pdf' | 'video' | 'audio' | 'document';

export interface LibraryItem {
  id: string;
  title: string;
  category: string;
  language: string;
  mediaType: LibraryMediaType;
  author: string;
  description: string;
  externalUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  contentText?: string;
  uploadedBy: string;
  downloadsCount: number;
  createdAt: string;
}

export const DEFAULT_LIBRARY_CATEGORIES: string[] = [
  'Kitaabota Hindi (Hindi Books)',
  'Barnoota Finfinnee (Grade 9–12)',
  'Viidiyoo Barnootaa (Saved Videos)',
  'PDF & Qajeelfama (Documents)',
];

export function getDefaultSemesterControl(): SemesterControlConfig {
  return {
    sem2Started: false,
    sem2Ended: false,
    sem2DeadlineDate: '2026-07-15',
  };
}

export function getDefaultRoleUseMatrix(): RoleUseEntry[] {
  return [
    {
      id: 'role-admin',
      roleNameOm: 'Bulchaa (Admin)',
      roleNameEn: 'Administrator (Full Owner)',
      description: 'Hunda to\'achuu, edit gochuu, seenaa haquu, barnootaa fi kitaaba upload gochuu, kaffaltii fi mirga fayyadamtootaa murteessuu.',
      isSystem: true,
      canEdit: true,
      modules: [
        'gradebook',
        'roster',
        'qaccessa',
        'transfer',
        'categories',
        'certificates',
        'stories',
        'registration',
        'curriculum',
        'attendance',
        'teachers',
        'status',
        'chat',
        'reports',
        'credentials',
        'labirar',
        'use',
        'bank',
        'source',
        'security',
        'system',
        'app',
        'link',
        'protocol',
        'calendar',
        'all_history',
        'edit_all',
        'nid',
        'record_event',
        'app_enter',
        'funny',
        'nete',
        'store_user',
        'profile_edit',
        'sufficient',
        'update',
        'about',
        'settings',
      ],
    },
    {
      id: 'role-teacher',
      roleNameOm: 'Barsiisaa (Teacher)',
      roleNameEn: 'Teacher / Staff',
      description: 'Qabxii guutuu, Sadarkaa Barnootaa, Roster & Attendance hordofuu, Student Story galmeessuu, NID, Record Event, Nete fi Labirar fayyadamuu (Edit gochuuf kaffaltii 200 ETB & hayyama semesteraa hordofa).',
      isSystem: true,
      canEdit: true,
      modules: [
        'gradebook',
        'roster',
        'qaccessa',
        'transfer',
        'categories',
        'certificates',
        'stories',
        'registration',
        'curriculum',
        'attendance',
        'nid',
        'record_event',
        'all_history',
        'edit_all',
        'nete',
        'funny',
        'status',
        'chat',
        'reports',
        'labirar',
        'calendar',
        'protocol',
        'source',
        'security',
        'system',
        'app',
        'link',
        'bank',
        'profile_edit',
        'sufficient',
        'update',
        'about',
      ],
    },
    {
      id: 'role-student',
      roleNameOm: 'Barataa (Student)',
      roleNameEn: 'Student',
      description: 'National ID isaatiin qabxii fi The end Certificate ilaaluu, hirmaannaa online mirkaneessuu, komii dhiheessuu, Funny (yoo hayyamame) fi Labirar keessaa kitaaba buufachuu.',
      isSystem: true,
      canEdit: false,
      modules: ['myScores', 'certificates', 'stories', 'attendance', 'reports', 'chat', 'labirar', 'funny', 'about'],
    },
    {
      id: 'role-parent',
      roleNameOm: 'Maatii Barataa (Parent)',
      roleNameEn: 'Parent / Guardian',
      description: 'Mana taa\'ee hirmaannaa online, amala, qabxii, The end Certificate fi seenaa mucaa isaa hordofuu fi Labirar dubbisuu.',
      isSystem: true,
      canEdit: false,
      modules: ['overview', 'certificates', 'stories', 'attendance', 'myScores', 'chat', 'labirar', 'funny', 'about'],
    },
    {
      id: 'role-guest',
      roleNameOm: 'Namoota Biroo (Public / Visitors)',
      roleNameEn: 'Other Users & Visitors',
      description: 'Labirar keessaa kitaabota Hindi fi PDF bilisaan buufatanii dubbisuu, Funny hub (yoo Admin banee jiraate) fi National ID dhaan Student Story ilaaluu.',
      isSystem: false,
      canEdit: false,
      modules: ['labirar', 'stories', 'funny', 'about'],
    },
  ];
}

export function getDefaultLibraryItems(): LibraryItem[] {
  const now = '2026-01-10T08:00:00.000Z';
  return [
    {
      id: 'lib-hindi-godaan',
      title: 'गोदान — मुंशी प्रेमचंद (Godaan — Munshi Premchand Hindi Classic)',
      category: 'Kitaabota Hindi (Hindi Books)',
      language: 'Hindi',
      mediaType: 'book',
      author: 'Munshi Premchand',
      description: 'Kitaaba ogbarruu Hindi beekamaa addunyaa (Hindi Literature Classic) — boqonnaa jalqabaa dubbisuu fi buufachuuf.',
      contentText:
        'गोदान (Godaan) — मुंशी प्रेमचंद (Munshi Premchand)\n\nअध्याय 1: होरी की अभिलाषा\nहोरी ने दोनों बैलों को सानी-पानी देकर अपनी स्त्री धनिया से कहा— गोबर को ऊख गोड़ने भेज देना। मैं न जाने कब लौटूँ। ज़रा मेरी लाठी दे दे।\n\nSummary (Afaan Oromoo & English):\nGodaan is one of the greatest Hindi novels depicting rural resilience, dignity, community bonds, and hope. Readers can read and download this Hindi literary edition freely in Winner Country Labirar.',
      uploadedBy: 'Winner Country Library',
      downloadsCount: 142,
      createdAt: now,
    },
    {
      id: 'lib-hindi-vyakaran',
      title: 'हिन्दी व्याकरण एवं देवनागरी (Hindi Vyakaran Grammar & Devanagari)',
      category: 'Kitaabota Hindi (Hindi Books)',
      language: 'Hindi',
      mediaType: 'book',
      author: 'Dr. Kamta Prasad Guru',
      description: 'Barumsa qubee Devanagari, caasluga Afaan Hindi (Swar, Vyanjan, Sandhi, Samas) fi hiika isaa.',
      contentText:
        'हिन्दी व्याकरण (Hindi Grammar & Devanagari Guide)\n\n1. स्वर (Vowels): अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः\n2. व्यंजन (Consonants): क ख ग घ ङ | च छ ज झ ञ | ट ठ ड ढ ण | त थ द ध न | प फ ब भ म | य र ल व श ष स ह\n3. संज्ञा (Noun), सर्वनाम (Pronoun), विशेषण (Adjective), क्रिया (Verb).\n\nPractice Sentences:\n- नमस्ते (Namaste) — Nagaan / Hello\n- शिक्षा जीवन का प्रकाश है। (Education is the light of life.)\n- परिश्रम सफलता की कुंजी है। (Hard work is the key to success.)',
      uploadedBy: 'Winner Country Library',
      downloadsCount: 118,
      createdAt: now,
    },
    {
      id: 'lib-hindi-ganit',
      title: 'गणित और विज्ञान मार्गदर्शिका (Hindi Math & Science Companion 9–12)',
      category: 'Kitaabota Hindi (Hindi Books)',
      language: 'Hindi',
      mediaType: 'book',
      author: 'National Curriculum Edition (Hindi)',
      description: 'Kitaaba Herregaa fi Saayinsii Afaan Hindiitiin qophaa\'e barattoota sadarkaa 2ffaaf.',
      contentText:
        'गणित और विज्ञान (Mathematics & Science in Hindi)\n\nबीजगणित (Algebra): (a + b)² = a² + 2ab + b²\nपाइथागोरस प्रमेय (Pythagoras Theorem): कर्ण² = आधार² + लम्ब²\n\nभौतिक विज्ञान (Physics):\nन्यूटन के गति के नियम (Newton\'s Laws of Motion):\n1. जड़त्व का नियम (Law of Inertia)\n2. बल (Force): F = m × a\n3. क्रिया-प्रतिक्रिया का नियम (Action-Reaction)',
      uploadedBy: 'Winner Country Library',
      downloadsCount: 95,
      createdAt: now,
    },
    {
      id: 'lib-hindi-dohavali',
      title: 'कबीर और रहीम के दोहे (Kabir & Rahim Hindi Doha Anthology)',
      category: 'Kitaabota Hindi (Hindi Books)',
      language: 'Hindi',
      mediaType: 'book',
      author: 'Sant Kabir & Rahim',
      description: 'Walaloo ogummaa fi naamusa gaarii Afaan Hindiitiin barreeffame (Wisdom & Conduct Couplets).',
      contentText:
        'कबीर के दोहे (Kabir\'s Couplets)\n\n1. ऐसी वाणी बोलिए, मन का आपा खोय।\nऔरन को शीतल करे, आपहुं शीतल होय॥\nMeaning: Speak words filled with kindness and humility so both the listener and speaker feel peace.\n\n2. गुरु गोविन्द दोऊ खड़े, काके लागूं पांय।\nबलिहारी गुरु आपने, गोविन्द दियो बताय॥\nMeaning: Honor the teacher who illuminates the path of knowledge.',
      uploadedBy: 'Winner Country Library',
      downloadsCount: 84,
      createdAt: now,
    },
    {
      id: 'lib-finfinnee-9-12',
      title: 'Qajeelfama Barnootaa Kutaa 9–12 (Natural & Social Science Finfinnee)',
      category: 'Barnoota Finfinnee (Grade 9–12)',
      language: 'Afaan Oromoo',
      mediaType: 'pdf',
      author: 'Biiroo Barnootaa Finfinnee',
      description: 'Qajeelfama walii galaa barnoota kutaa 9 hanga 12 (Natural & Social) fi qophii qormaata biyyaalessaa.',
      contentText:
        'Qajeelfama Barnootaa Magaalaa Finfinnee (Kutaa 9–12)\n\nNatural Science: Physics, Chemistry, Biology, Mathematics, English, ICT.\nSocial Science: Geography, History, Economics, Citizenship, English, Amharic / Afaan Oromoo.\n\nQormaata Semestera 1ffaa fi 2ffaa: Continuous Assessment 60% + Final Exam 40% = 100%.',
      uploadedBy: 'Winner Country Library',
      downloadsCount: 210,
      createdAt: now,
    },
  ];
}

export interface BankAccountItem {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ibanOrRouting: string;
  swiftCode: string;
  country: string;
  currency: string;
  channelType: 'telebirr' | 'local_bank' | 'international_bank' | 'global_wallet';
  instructions?: string;
}

export interface PaymentConfig {
  telebirrNumber: string;
  telebirrName: string;
  telebirrMerchantId: string;
  requirePaymentForUsers: boolean;
  bankAccounts: BankAccountItem[];
}

export interface PaymentRecord {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  services: PaymentServiceKey[];
  amountEtb: number;
  method: string;
  accountUsed: string;
  referenceCode: string;
  senderAccount: string;
  country: string;
  status: 'active' | 'pending' | 'revoked';
  createdAt: string;
}

export interface StudentStory {
  id: string;
  studentId: string;
  nationalId: string;
  studentName: string;
  type: 'good' | 'bad';
  title: string;
  description: string;
  academicYear: string;
  incidentDate: string;
  authorName: string;
  authorRole: 'admin' | 'teacher';
  createdAt: string;
}

export interface SemesterComponentDef {
  id: string;
  nameOm: string;
  nameEn: string;
  maxScore: number;
  group: 'ca' | 'med' | 'final';
}

export const SEMESTER_COMPONENTS: SemesterComponentDef[] = [
  { id: 'classWork', nameOm: 'Class work (3%)', nameEn: 'Class work', maxScore: 3, group: 'ca' },
  { id: 'homework', nameOm: 'Homework (3%)', nameEn: 'Homework', maxScore: 3, group: 'ca' },
  { id: 'groupWork', nameOm: 'Group work (4%)', nameEn: 'Group work', maxScore: 4, group: 'ca' },
  { id: 'classActivity', nameOm: 'Class activity (4%)', nameEn: 'Class activity', maxScore: 4, group: 'ca' },
  { id: 'practicalWork', nameOm: 'Practical Work (5%)', nameEn: 'Practical Work', maxScore: 5, group: 'ca' },
  { id: 'assignment', nameOm: 'Assignment (5%)', nameEn: 'Assignment', maxScore: 5, group: 'ca' },
  { id: 'projectWork', nameOm: 'Project work (4%)', nameEn: 'Project work', maxScore: 4, group: 'ca' },
  { id: 'fieldWork', nameOm: 'Field work (4%)', nameEn: 'Field work', maxScore: 4, group: 'ca' },
  { id: 'medExam', nameOm: 'Med exam (20%)', nameEn: 'Med exam', maxScore: 20, group: 'med' },
  { id: 'finalExam', nameOm: 'Final (40%)', nameEn: 'Final exam', maxScore: 40, group: 'final' },
];

export function getSemesterAssessmentColumns(): AssessmentColumn[] {
  return SEMESTER_COMPONENTS.map((c) => ({
    id: c.id,
    name: c.nameOm,
    maxScore: c.maxScore,
  }));
}

export interface SemesterScores {
  components: Record<string, number>;
  scale52To60?: boolean;
}

export interface ComputedSemester {
  caRaw: number;       // 8 CA items (max 32)
  medExam: number;     // Med exam (max 20)
  raw60Block: number;  // CA + Med (raw out of 52, or up to 60 if bonus)
  total60: number;     // 60% bucket used in transfer sheet
  final40: number;     // Final exam (max 40)
  total100: number;    // total60 + final40 (100%)
  grade: string;
}

export interface QaccessaConfig {
  passMark: number;
  rangeMin: number;
  rangeMax: number;
  basis: 'effective' | 'gradebook_pct' | 'gradebook_total' | 'sem1' | 'sem2' | 'combined';
}

export function getDefaultQaccessaConfig(): QaccessaConfig {
  return {
    passMark: 50,
    rangeMin: 50,
    rangeMax: 100,
    basis: 'effective',
  };
}

export interface SavedLinkItem {
  id: string;
  title: string;
  url: string;
  category: string;
  note?: string;
}

export interface ProtocolLogEntry {
  id: string;
  protocolCode: string;
  module: string;
  action: string;
  summary: string;
  actorName: string;
  actorRole: UserRole;
  mode: 'online' | 'offline';
  createdAt: string;
}

export interface AcademicEventItem {
  id: string;
  title: string;
  category: 'exam' | 'registration' | 'circular' | 'holiday' | 'certificate';
  eventDate: string;
  endDate?: string;
  targetStream: string;
  description: string;
  issuedBy: string;
  isUrgent?: boolean;
  createdAt: string;
}

export type RecordEventScope = 'inside_school' | 'outside_school' | 'digital_nid' | 'security';
export type RecordEventType = 'good' | 'bad' | 'daily' | 'security_attempt';

export interface RecordEventItem {
  id: string;
  scope: RecordEventScope;
  eventType: RecordEventType;
  studentId?: string;
  nationalId?: string;
  personName: string;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  exactTime: string;
  recordedBy: string;
  createdAt: string;
}

export type AppEnterPenaltyStage =
  | 'warning'
  | 'penalty_10m'
  | 'penalty_2h'
  | 'blocked'
  | 'tamper_attempt';

export interface AppEnterAlert {
  id: string;
  alertMessage: string;
  enteredUsername: string;
  matchedName: string;
  matchedRole: string;
  matchedNationalId?: string;
  matchedHistory: string[];
  ipAddress: string;
  userAgent: string;
  locationInfo: string;
  attemptsCount: number;
  penaltyStage: AppEnterPenaltyStage;
  penaltyUntil?: string;
  blocked: boolean;
  resolved?: boolean;
  exactTimestamp: string;
  createdAt: string;
}

export type SufficientWorkCategory =
  | 'score_entry'
  | 'online_attendance'
  | 'conduct_eval'
  | 'lesson_delivery'
  | 'activity_story'
  | 'registration'
  | 'library_upload'
  | 'assessment_audit';

export interface SufficientWorkLog {
  id: string;
  teacherId?: string;
  teacherName: string;
  teacherUsername: string;
  actorRole: UserRole;
  category: SufficientWorkCategory;
  title: string;
  description: string;
  subject?: string;
  gradeStream?: string;
  studentsAffected: number;
  pointsEarned: number;
  beforeSnapshot?: string;
  afterSnapshot?: string;
  evidenceRef?: string;
  verificationStatus: 'pending' | 'verified' | 'flagged';
  corruptionFlag?: boolean;
  corruptionReason?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  prevHash: string;
  entryHash: string;
  exactTime: string;
  createdAt: string;
}

export interface ServerHealthMetrics {
  tier: string;
  uptimeSeconds: number;
  avgResponseMs: number;
  requestsServed: number;
  compressionEnabled: boolean;
  atomicPersistence: boolean;
  pendingDbFlush: boolean;
  memoryRssMb: number;
  heapUsedMb: number;
  dbSizeKb: number;
  revokedSessionsCount: number;
  sufficientChainValid: boolean;
  sufficientEntriesCount: number;
  corruptionFlagsCount: number;
}

export interface ConductTraits {
  respect: number;        // 1..5 Kabaja Barsiisaa & Hiriyaa
  punctuality: number;    // 1..5 Yeroo Eeguu & Argamuu
  responsibility: number; // 1..5 Hojii Manaa & Itti Gaafatamummaa
  honesty: number;        // 1..5 Amanamummaa & Haqaa
  cooperation: number;    // 1..5 Hojii Garee & Qabeenya Eeguu
}

export function evaluateStudentConductRubric(
  traits: ConductTraits,
  studentName = 'Barataan'
): {
  grade: ConductGrade;
  percentage: number;
  shortConduct: string;
  thoughtfulRemark: string;
} {
  const vals = [
    traits.respect,
    traits.punctuality,
    traits.responsibility,
    traits.honesty,
    traits.cooperation,
  ].map((n) => Math.max(1, Math.min(5, Math.round(n || 3))));
  const total = vals.reduce((a, b) => a + b, 0);
  const percentage = Math.round((total / 25) * 100);
  const grade: ConductGrade =
    total >= 21 ? 'A' : total >= 16 ? 'B' : total >= 11 ? 'C' : 'D';

  const labels: Array<[number, string]> = [
    [vals[0], 'kabaja barsiisotaa fi barattootaa'],
    [vals[1], 'yeroo eeguu fi hordoffii kutaa'],
    [vals[2], 'hojii manaa fi itti gaafatamummaa'],
    [vals[3], 'amanamummaa fi qulqullina qormaataa'],
    [vals[4], 'tumsa garee fi qabeenya mana barumsaa eeguu'],
  ];

  const strengths = labels.filter(([v]) => v >= 4).map(([, l]) => l);
  const needsGrowth = labels.filter(([v]) => v <= 3).map(([, l]) => l);

  const shortConduct =
    grade === 'A'
      ? "Baay'ee Gaarii / Exemplary"
      : grade === 'B'
        ? 'Gaarii / Good Conduct'
        : grade === 'C'
          ? 'Giddugaleessa / Fair (Needs Follow-up)'
          : 'Fooyya\'insa Barbaada / Needs Close Guidance';

  const firstName = studentName.trim().split(/\s+/)[0] || 'Barataan';
  const strengthText =
    strengths.length > 0
      ? `${firstName} gama ${strengths.slice(0, 3).join(', ')} tiin amala fakkeenya ta'u argisiiseera.`
      : `${firstName} barumsa hordofuuf carraaqqii agarsiisaa jira.`;
  const growthText =
    needsGrowth.length > 0
      ? ` Gorsa gaarii fi deeggarsaan gama ${needsGrowth.slice(0, 2).join(' fi ')} irratti yoo jajjabeeffame caalaatti milkaa'a.`
      : ' Jajjabeessuun itti haa fufu.';

  return {
    grade,
    percentage,
    shortConduct,
    thoughtfulRemark: `${strengthText}${growthText} (Madaallii Amalaa: ${grade} · ${percentage}%)`,
  };
}

export interface LoginSecurityState {
  key: string;
  username: string;
  failPhaseCount: number;
  penaltyTier: 0 | 1 | 2 | 3;
  penaltyUntil?: string;
  blocked: boolean;
  lastIp: string;
  lastUserAgent: string;
  lastLocation: string;
  updatedAt: string;
}

export type NeteColorTheme = 'emerald' | 'amber' | 'sky' | 'rose' | 'indigo' | 'slate' | 'teal';

export interface NeteNoteItem {
  id: string;
  title: string;
  content: string;
  colorTheme: NeteColorTheme;
  pinned?: boolean;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export type FunnyPlatformCategory = 'tiktok' | 'ai_gemini' | 'ai_chatgpt' | 'social' | 'video' | 'other';

export interface FunnyPlatformItem {
  id: string;
  name: string;
  category: FunnyPlatformCategory;
  url: string;
  description: string;
  enabled: boolean;
  isBuiltin?: boolean;
}

export interface FunnyConfig {
  enabled: boolean;
  allowTikTok: boolean;
  allowGemini: boolean;
  allowChatGPT: boolean;
  allowSocialMedia: boolean;
  disabledReason?: string;
  platforms: FunnyPlatformItem[];
}

export function getDefaultFunnyConfig(): FunnyConfig {
  return {
    enabled: true,
    allowTikTok: true,
    allowGemini: true,
    allowChatGPT: true,
    allowSocialMedia: true,
    disabledReason: '',
    platforms: [
      {
        id: 'fun-tiktok',
        name: 'TikTok Free Reels & Live',
        category: 'tiktok',
        url: 'https://www.tiktok.com',
        description: 'Viidiyoowwan gabaaboo, bashannanaa fi barnootaa bilisaan TikTok irratti ilaali.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-gemini',
        name: 'Google Gemini AI',
        category: 'ai_gemini',
        url: 'https://gemini.google.com',
        description: 'Gargaarsa qo\'annoo, barreessuu fi yaada haaraa argachuuf Gemini AI fayyadami.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-chatgpt',
        name: 'ChatGPT Active Hub',
        category: 'ai_chatgpt',
        url: 'https://chatgpt.com',
        description: 'Gaaffii fi deebii, hiikkaa afaanii fi qophii barnootaaf ChatGPT banadhu.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-youtube',
        name: 'YouTube Learning & Shorts',
        category: 'social',
        url: 'https://www.youtube.com',
        description: 'Viidiyoo barnootaa fi bashannanaa addunyaa bilisaan ilaali.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-telegram',
        name: 'Telegram Channels & Study Groups',
        category: 'social',
        url: 'https://web.telegram.org',
        description: 'Chaanaalota barnootaa fi wal-qunnamtii hawaasummaa.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-facebook',
        name: 'Facebook Community',
        category: 'social',
        url: 'https://www.facebook.com',
        description: 'Wal-qunnamtii hawaasaa fi oduu mana barumsaa.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-instagram',
        name: 'Instagram Reels',
        category: 'social',
        url: 'https://www.instagram.com',
        description: 'Suuraa fi viidiyoo gabaabaa hordofuu.',
        enabled: true,
        isBuiltin: true,
      },
      {
        id: 'fun-whatsapp',
        name: 'WhatsApp Web',
        category: 'social',
        url: 'https://web.whatsapp.com',
        description: 'Ergaa fi sagalee maatii fi hiriyaa waliin jijjiiruuf.',
        enabled: true,
        isBuiltin: true,
      },
    ],
  };
}

export interface ClassroomNidAttendanceConfig {
  roomName: string;
  maxDistanceMeters: number;
  centerLat?: number;
  centerLng?: number;
  autoMarkAbsent: boolean;
  lastOpenedAt?: string;
}

export interface StoreUserSummary {
  id: string;
  fullName: string;
  nationalId: string;
  role: UserRole;
  username: string;
  code?: string;
  status: 'active' | 'blocked';
  passwordProtected: true;
  createdAt: string;
}

export interface AppIdeaUpdateItem {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'normal';
  status: 'applied' | 'in_progress' | 'planned';
  addedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserBalanceStatus {
  isOwnerFree: boolean;
  balanceEtb: number;
  hasRequiredBalance: boolean;
  requireBalanceGate: boolean;
  activeServicesCount: number;
}

export interface AppSettings {
  schoolName: string;
  teacherName: string;
  reportDate: string;
  subjectName: string;
  gradeLevel: string;
  academicYear: string;
  activeStream: GradeStreamKey;
  activeSemester?: 'sem1' | 'sem2' | 'both';
  subjectsByStream: Record<GradeStreamKey, SubjectItem[]>;
  educationLevelNotes?: Partial<Record<GradeStreamKey, string>>;
  savedLinks?: SavedLinkItem[];
  academicEvents?: AcademicEventItem[];
  principalName?: string;
  registrarName?: string;
  columns: AssessmentColumn[];
  semesterComponents?: SemesterComponentDef[];
  thresholds: ThresholdSettings;
  showRankToStudents: boolean;
  allowStudentChat: boolean;
  allowErrorReports: boolean;
  allowStudentPasswordChange: boolean;
  requireNationalIdForScores: boolean;
  autoSaveEnabled?: boolean;
  autoSyncOnOnline?: boolean;
  autoUpdateIntervalMin?: number;
  appOwnerName?: string;
  ownerEmail?: string;
  ownerRecoveryCode?: string;
  appIdeas?: AppIdeaUpdateItem[];
  walletCredits?: Record<string, number>;
  customMenuTitles?: Record<string, string>;
  customLanguages: CustomLanguage[];
  paymentConfig: PaymentConfig;
  semesterControl?: SemesterControlConfig;
  rolePermissions?: RoleUseEntry[];
  libraryCategories?: string[];
  qaccessaConfig?: QaccessaConfig;
  chatBannedWords?: string[];
  funnyConfig?: FunnyConfig;
  nidConfig?: ClassroomNidAttendanceConfig;
}

export function getDefaultPaymentConfig(): PaymentConfig {
  return {
    telebirrNumber: '0911000000',
    telebirrName: 'Winner Country School Services',
    telebirrMerchantId: 'WC-TB-8840',
    requirePaymentForUsers: true,
    bankAccounts: [
      {
        id: 'cbe-default',
        bankName: 'Commercial Bank of Ethiopia (CBE)',
        accountHolder: 'Winner Country Academy',
        accountNumber: '1000123456789',
        ibanOrRouting: 'CBETETAA',
        swiftCode: 'CBETETAA',
        country: 'Ethiopia',
        currency: 'ETB',
        channelType: 'local_bank',
        instructions: 'CBE Mobile Banking / Branch deposit',
      },
      {
        id: 'intl-swift-default',
        bankName: 'International Wire / Wise / Global Transfer',
        accountHolder: 'Winner Country Global Education',
        accountNumber: '440098123456',
        ibanOrRouting: 'DE89370400440532013000',
        swiftCode: 'COBADEFFXXX',
        country: 'Worldwide (Global / USD / EUR / ETB)',
        currency: 'USD / EUR / ETB',
        channelType: 'international_bank',
        instructions: 'Supports SWIFT, IBAN, Visa/Mastercard, Wise, and International Remittance',
      },
    ],
  };
}

export function getDefaultSubjectsByStream(): Record<GradeStreamKey, SubjectItem[]> {
  return {
    kg: DEFAULT_FINFINNEE_CURRICULUM.kg.subjects.map((s) => ({ ...s })),
    primary_1_4: DEFAULT_FINFINNEE_CURRICULUM.primary_1_4.subjects.map((s) => ({ ...s })),
    primary_5_6: DEFAULT_FINFINNEE_CURRICULUM.primary_5_6.subjects.map((s) => ({ ...s })),
    middle_7_8: DEFAULT_FINFINNEE_CURRICULUM.middle_7_8.subjects.map((s) => ({ ...s })),
    grade9: DEFAULT_FINFINNEE_CURRICULUM.grade9.subjects.map((s) => ({ ...s })),
    grade10: DEFAULT_FINFINNEE_CURRICULUM.grade10.subjects.map((s) => ({ ...s })),
    grade11_natural: DEFAULT_FINFINNEE_CURRICULUM.grade11_natural.subjects.map((s) => ({ ...s })),
    grade11_social: DEFAULT_FINFINNEE_CURRICULUM.grade11_social.subjects.map((s) => ({ ...s })),
    grade12_natural: DEFAULT_FINFINNEE_CURRICULUM.grade12_natural.subjects.map((s) => ({ ...s })),
    grade12_social: DEFAULT_FINFINNEE_CURRICULUM.grade12_social.subjects.map((s) => ({ ...s })),
    tvet_certificate: DEFAULT_FINFINNEE_CURRICULUM.tvet_certificate.subjects.map((s) => ({ ...s })),
    diploma: DEFAULT_FINFINNEE_CURRICULUM.diploma.subjects.map((s) => ({ ...s })),
    degree: DEFAULT_FINFINNEE_CURRICULUM.degree.subjects.map((s) => ({ ...s })),
    masters: DEFAULT_FINFINNEE_CURRICULUM.masters.subjects.map((s) => ({ ...s })),
    doctorate: DEFAULT_FINFINNEE_CURRICULUM.doctorate.subjects.map((s) => ({ ...s })),
  };
}

export interface RegistrationUploadFile {
  fileName: string;
  mimeType: string;
  dataUrl: string;
  captureSource?: 'camera' | 'photo' | 'file';
}

export interface RegistrationCustomField {
  id: string;
  label: string;
  value: string;
}

export interface StudentRegistrationRecord {
  id: string;
  studentFullName: string;
  motherFullName: string;
  gender: StudentGender;
  studentDob: string;
  fatherDob: string;
  motherDob: string;
  birthPlace: string;
  currentAddress: string;
  livingWith: string;
  familyPhone: string;
  nationalId: string;
  gradeStream: GradeStreamKey;
  section?: string;
  studentPhoto?: RegistrationUploadFile | null;
  certificateFile?: RegistrationUploadFile | null;
  birthCertificateFile?: RegistrationUploadFile | null;
  nationalIdFile?: RegistrationUploadFile | null;
  customFields: RegistrationCustomField[];
  notes?: string;
  status: 'saved' | 'submitted';
  linkedStudentId?: string;
  savedBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
}

export interface CustomStudentInfoItem {
  id: string;
  label: string;
  value: string;
  addedBy?: string;
  createdAt?: string;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  nationalId: string;
  fullName: string;
  gender?: StudentGender;
  username: string;
  parentUsername: string;
  stream?: GradeStreamKey;
  section?: string;
  guardianPhone?: string;
  scores: Record<string, number>;
  subjectScores?: Record<string, number>;
  subjectScoresSem1?: Record<string, number>;
  subjectScoresSem2?: Record<string, number>;
  semester1?: SemesterScores;
  semester2?: SemesterScores;
  conduct?: string;
  conductSem1?: ConductGrade | '';
  conductSem2?: ConductGrade | '';
  absencesSem1?: number;
  absencesSem2?: number;
  rosterNotes?: string[];
  customInfo?: CustomStudentInfoItem[];
  lastOnlineAt?: string;
  onlineCheckInDate?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherConductRecord {
  id: string;
  teacherId?: string;
  teacherName: string;
  username: string;
  type: 'bad';
  title: string;
  description: string;
  messageText: string;
  incidentDate: string;
  createdAt: string;
}

export interface TeacherRecord {
  id: string;
  teacherCode: string;
  fullName: string;
  subject: string;
  roleTitle?: string;
  department?: string;
  status?: 'active' | 'on_leave';
  phone?: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'online' | 'late' | 'absent' | 'permission';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
  note?: string;
  updatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  studentId: string;
  studentName: string;
  authorName: string;
  authorRole: 'admin' | 'teacher';
  category: 'academic' | 'behavior' | 'homework' | 'attendance';
  summary: string;
  createdAt: string;
}

export interface ComputedStudent extends StudentRecord {
  total: number;
  maxTotal: number;
  percentage: number;
  basisScore: number;
  letterGrade: string;
  rank: number;
  isLow: boolean;
  isMidPlus: boolean;
  isMidOnly: boolean;
  isHighPlus: boolean;
  categoryKey: 'low' | 'mid' | 'high';
  categoryLabel: string;
  statusLabel: string;
  subjectTotal: number;
  subjectAverage: number;
  subjectMaxTotal: number;
  subjectCount: number;
  subjectPercentage: number;
  subjectGrade: string;
  subjectRank: number;
  sem1: ComputedSemester;
  sem2: ComputedSemester;
  combinedAverage100: number;
  effectiveAverage100: number;
}

export type ErrorReportStatus = 'pending' | 'resolved' | 'rejected';

export interface ErrorReport {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  columnId: string;
  columnName: string;
  currentScore: number;
  expectedScore?: number;
  message: string;
  status: ErrorReportStatus;
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  studentId: string;
  studentName?: string;
  text: string;
  messageType?: 'text' | 'voice';
  audioDataUrl?: string;
  audioDurationSec?: number;
  recipientRole?: string;
  flaggedBad?: boolean;
  flaggedReason?: string;
  createdAt: string;
}

const DEFAULT_BAD_CHAT_TERMS = [
  // English abusive / profane / threatening terms
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'idiot',
  'stupid',
  'moron',
  'dumbass',
  'loser',
  'trash',
  'shut up',
  'hate you',
  'kill you',
  'foolish',
  'dick',
  'slut',
  'whore',
  // Afaan Oromoo insulting / inappropriate terms
  'doqna',
  'gowwaa',
  'hattuu',
  'harree',
  'saree',
  'tortoraa',
  'xuraa\'aa',
  'salphoo',
  'salphina',
  'abaarsa',
  'du\'i',
  'nama fokkisaa',
  'fokkisaa',
  'arrabsoo',
  'bushee',
  // Amharic insulting terms
  'ደደብ',
  'አህያ',
  'ውሻ',
  'ሌባ',
  'ቆሻሻ',
  'ባለጌ',
];

export function detectBadChatContent(
  rawText: string,
  customWords: string[] = []
): { isBad: boolean; matchedTerms: string[] } {
  const normalized = rawText.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!normalized) return { isBad: false, matchedTerms: [] };

  const allTerms = Array.from(
    new Set([
      ...DEFAULT_BAD_CHAT_TERMS,
      ...customWords.map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 2),
    ])
  );

  const matched: string[] = [];
  for (const term of allTerms) {
    const isAsciiWord = /^[a-z0-9'\s]+$/i.test(term);
    if (isAsciiWord && !term.includes(' ')) {
      const regex = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(normalized)) matched.push(term);
    } else if (normalized.includes(term)) {
      matched.push(term);
    }
  }

  return { isBad: matched.length > 0, matchedTerms: matched };
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  studentId?: string;
  teacherId?: string;
}

export interface GeneratedCredential {
  studentId: string;
  studentCode: string;
  nationalId: string;
  fullName: string;
  username: string;
  temporaryPassword: string;
  parentUsername: string;
  parentTemporaryPassword: string;
}

export interface GeneratedTeacherCredential {
  teacherId: string;
  teacherCode: string;
  fullName: string;
  subject: string;
  username: string;
  temporaryPassword: string;
}

export function getBasisScore(student: StudentRecord, settings: AppSettings): number {
  const { thresholds, columns } = settings;
  if (thresholds.basis === 'total') {
    return columns.reduce((sum, col) => sum + (Number(student.scores[col.id]) || 0), 0);
  }
  return Number(student.scores[thresholds.basis]) || 0;
}

export function getLetterGrade(percentage: number): string {
  if (percentage >= 85) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

export function computeSemesterBreakdown(
  sem?: SemesterScores,
  customComponents?: SemesterComponentDef[]
): ComputedSemester {
  const comp = sem?.components || {};
  const defs =
    customComponents && customComponents.length > 0 ? customComponents : SEMESTER_COMPONENTS;
  const caDefs = defs.filter((c) => c.group === 'ca');
  const medDefs = defs.filter((c) => c.group === 'med');
  const finalDefs = defs.filter((c) => c.group === 'final');

  const caRaw =
    Math.round(caDefs.reduce((s, d) => s + (Number(comp[d.id]) || 0), 0) * 100) / 100;
  const medExam =
    Math.round(medDefs.reduce((s, d) => s + (Number(comp[d.id]) || 0), 0) * 100) / 100;
  const caPlusMedMax =
    caDefs.reduce((s, d) => s + (Number(d.maxScore) || 0), 0) +
    medDefs.reduce((s, d) => s + (Number(d.maxScore) || 0), 0);

  const raw60Block = Math.round((caRaw + medExam) * 100) / 100;
  const total60 =
    sem?.scale52To60 && caPlusMedMax > 0 && caPlusMedMax !== 60
      ? Math.round(((raw60Block / caPlusMedMax) * 60) * 100) / 100
      : raw60Block;
  const final40 =
    Math.round(finalDefs.reduce((s, d) => s + (Number(comp[d.id]) || 0), 0) * 100) / 100;
  const total100 = Math.round((total60 + final40) * 100) / 100;
  return {
    caRaw,
    medExam,
    raw60Block,
    total60,
    final40,
    total100,
    grade: getLetterGrade(total100),
  };
}

export function computeAllStudents(
  students: StudentRecord[],
  settings: AppSettings
): ComputedStudent[] {
  const { columns, thresholds, semesterComponents } = settings;
  const maxTotal = columns.reduce((sum, c) => sum + (Number(c.maxScore) || 0), 0) || 1;
  const activeStream = settings.activeStream || 'grade10';
  const streamSubjects =
    settings.subjectsByStream?.[activeStream] ||
    DEFAULT_FINFINNEE_CURRICULUM[activeStream].subjects;
  const subjectMaxTotal = streamSubjects.reduce((sum, s) => sum + (Number(s.maxScore) || 100), 0) || 1;

  const base = students.map((s) => {
    const totalRaw = columns.reduce((sum, col) => sum + (Number(s.scores[col.id]) || 0), 0);
    const total = Math.round(totalRaw * 1000) / 1000;
    const percentage = Math.round(((total / maxTotal) * 100) * 10) / 10;
    const basisScore = Math.round(getBasisScore(s, settings) * 1000) / 1000;

    const studentStream = s.stream || activeStream;
    const subs =
      settings.subjectsByStream?.[studentStream] ||
      DEFAULT_FINFINNEE_CURRICULUM[studentStream]?.subjects ||
      DEFAULT_FINFINNEE_CURRICULUM.grade10.subjects;
    const stuSubjectMaxTotal = subs.reduce((sum, sub) => sum + (Number(sub.maxScore) || 100), 0) || 1;
    const sScores = s.subjectScores || {};
    const subjectTotalRaw = subs.reduce((sum, sub) => sum + (Number(sScores[sub.id]) || 0), 0);
    const subjectTotal = Math.round(subjectTotalRaw * 1000) / 1000;
    const subjectCount = subs.length;
    const subjectAverage =
      subjectCount > 0 ? Math.round((subjectTotalRaw / subjectCount) * 10) / 10 : 0;
    const subjectPercentage =
      stuSubjectMaxTotal > 0 ? Math.round(((subjectTotalRaw / stuSubjectMaxTotal) * 100) * 10) / 10 : 0;
    const subjectGrade = getLetterGrade(subjectPercentage);

    const sem1 = computeSemesterBreakdown(s.semester1, semesterComponents);
    const sem2 = computeSemesterBreakdown(s.semester2, semesterComponents);
    const combinedAverage100 =
      sem1.total100 > 0 && sem2.total100 > 0
        ? Math.round(((sem1.total100 + sem2.total100) / 2) * 100) / 100
        : sem1.total100 > 0
          ? sem1.total100
          : sem2.total100;

    // Auto-propagate Qabxii Barataa (Gradebook %) when Sem 1/2 or Subject scores are not yet populated
    const effectiveAverage100 =
      combinedAverage100 > 0
        ? combinedAverage100
        : subjectTotal > 0 && stuSubjectMaxTotal > 0
          ? subjectPercentage
          : percentage;

    const isLow = basisScore <= thresholds.lowMax;
    const isHighPlus = basisScore >= thresholds.highMin;
    const isMidPlus = basisScore >= thresholds.midMin;
    const isMidOnly = basisScore >= thresholds.midMin && basisScore < thresholds.highMin;

    let categoryKey: 'low' | 'mid' | 'high' = 'low';
    let categoryLabel = `${thresholds.lowMax} fi ${thresholds.lowMax} gadi`;
    let statusLabel = 'Xiyyeeffannoo Barbaada';

    if (isHighPlus) {
      categoryKey = 'high';
      categoryLabel = `${thresholds.highMin} fi ${thresholds.highMin} ol`;
      statusLabel = "Ol'aanaa (Dabreera)";
    } else if (isMidPlus) {
      categoryKey = 'mid';
      categoryLabel = `${thresholds.midMin} fi ${thresholds.midMin} ol`;
      statusLabel = 'Gahaa (Dabreera)';
    }

    return {
      ...s,
      total,
      maxTotal,
      percentage,
      basisScore,
      letterGrade: getLetterGrade(percentage),
      rank: 1,
      isLow,
      isMidPlus,
      isMidOnly,
      isHighPlus,
      categoryKey,
      categoryLabel,
      statusLabel,
      subjectTotal,
      subjectAverage,
      subjectMaxTotal: stuSubjectMaxTotal,
      subjectCount,
      subjectPercentage,
      subjectGrade,
      subjectRank: 1,
      sem1,
      sem2,
      combinedAverage100,
      effectiveAverage100,
    };
  });

  const sortedTotals = [...base].sort((a, b) => b.total - a.total);
  const rankMap = new Map<string, number>();
  let currentRank = 1;
  sortedTotals.forEach((item, idx) => {
    if (idx > 0 && item.total < sortedTotals[idx - 1].total) {
      currentRank = idx + 1;
    }
    rankMap.set(item.id, currentRank);
  });

  // Compute dynamic N-subject Rank per student stream (or overall based on active subjects percentage)
  const subjectRankMap = new Map<string, number>();
  const byStream = new Map<string, typeof base>();
  for (const item of base) {
    const key = item.stream || activeStream;
    const arr = byStream.get(key) || [];
    arr.push(item);
    byStream.set(key, arr);
  }
  byStream.forEach((group) => {
    const sortedSubs = [...group].sort(
      (a, b) => b.subjectPercentage - a.subjectPercentage || b.subjectTotal - a.subjectTotal
    );
    let r = 1;
    sortedSubs.forEach((item, idx) => {
      if (idx > 0 && item.subjectTotal < sortedSubs[idx - 1].subjectTotal) {
        r = idx + 1;
      }
      subjectRankMap.set(item.id, r);
    });
  });

  return base.map((item) => ({
    ...item,
    rank: rankMap.get(item.id) || 1,
    subjectRank: subjectRankMap.get(item.id) || 1,
  }));
}

export interface ParsedStudentRow {
  fullName: string;
  nationalId?: string;
  gender?: StudentGender;
  conductSem1?: ConductGrade | '';
  conductSem2?: ConductGrade | '';
  absences?: number;
  rosterNote?: string;
  parsedScores: number[];
}

export function normalizeGenderToken(token: string): StudentGender | undefined {
  const lower = token.trim().toLowerCase();
  if (['m', 'male', 'dhiira', 'dh', 'boy', 'ወ', 'ወንድ'].includes(lower)) return 'M';
  if (['f', 'female', 'dhalaa', 'dubra', 'girl', 'ሴ', 'ሴት'].includes(lower)) return 'F';
  return undefined;
}

export function isSem1EditLocked(settings: AppSettings, isAdmin: boolean): boolean {
  if (isAdmin) return false;
  return Boolean(settings.semesterControl?.sem2Started);
}

export function isSem2EditLocked(settings: AppSettings, isAdmin: boolean): boolean {
  if (isAdmin) return false;
  const ctrl = settings.semesterControl;
  if (!ctrl) return false;
  if (ctrl.sem2Ended) return true;
  if (ctrl.sem2DeadlineDate && new Date().toISOString().slice(0, 10) > ctrl.sem2DeadlineDate) {
    return true;
  }
  return false;
}

function looksLikeNationalId(token: string): boolean {
  const t = token.trim();
  if (!t) return false;
  if (/^\d+(\.\d+)?$/.test(t)) {
    return t.length >= 5;
  }
  return /^[a-zA-Z0-9-_/]{4,24}$/.test(t) && /\d/.test(t);
}

/**
 * Verbatim copy-paste parser:
 * Preserves student names and exact numeric scores truthfully without altering or clamping any score.
 */
export function parsePastedStudentText(rawText: string): ParsedStudentRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  if (lines.length === 1 && !lines[0].includes('\t') && lines[0].includes(',')) {
    const parts = lines[0]
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
    const hasNumbers = parts.some((p) => /^\d+(\.\d+)?$/.test(p));
    if (!hasNumbers && parts.length > 1) {
      return parts
        .map((name) => ({
          fullName: cleanStudentName(name),
          parsedScores: [],
        }))
        .filter((r) => r.fullName.length > 0);
    }
  }

  const results: ParsedStudentRow[] = [];

  for (const line of lines) {
    let cells: string[];
    if (line.includes('\t')) {
      cells = line.split('\t').map((c) => c.trim());
    } else if (line.includes(';')) {
      cells = line.split(';').map((c) => c.trim());
    } else if (line.includes(',')) {
      cells = line.split(',').map((c) => c.trim());
    } else {
      cells = [line];
    }

    const firstLower = cells[0]?.toLowerCase() || '';
    const secondLower = cells[1]?.toLowerCase() || '';
    if (
      (firstLower === 'maqaa' ||
        firstLower === 'name' ||
        firstLower === 'student name' ||
        firstLower === 'no' ||
        firstLower === '#' ||
        firstLower === 'national id') &&
      (cells.length === 1 ||
        secondLower.includes('maqaa') ||
        secondLower.includes('name') ||
        secondLower.includes('national') ||
        secondLower.includes('qabxii') ||
        secondLower.includes('score'))
    ) {
      continue;
    }

    if (cells.length > 1 && /^\d+\.?$/.test(cells[0]) && Number(cells[0]) < 1000) {
      cells = cells.slice(1);
    }

    if (cells.length === 1) {
      const cleaned = cleanStudentName(cells[0]);
      const match = cleaned.match(/^(.+?)\s+((?:\d+(?:\.\d+)?\s*)+)$/);
      if (match && match[1].trim().length >= 2) {
        const namePart = cleanStudentName(match[1]);
        const tokens = match[2].trim().split(/\s+/);
        let nationalId: string | undefined;
        const nums: number[] = [];
        tokens.forEach((tok, idx) => {
          if (idx === 0 && looksLikeNationalId(tok)) {
            nationalId = tok;
          } else {
            const n = parseFloat(tok);
            if (!Number.isNaN(n)) nums.push(n);
          }
        });
        if (namePart) {
          results.push({ fullName: namePart, nationalId, parsedScores: nums });
          continue;
        }
      }
      if (cleaned.length > 0) {
        results.push({ fullName: cleaned, parsedScores: [] });
      }
      continue;
    }

    let nameCandidate = cleanStudentName(cells[0] || '');
    let nationalId: string | undefined;
    let gender: StudentGender | undefined;
    let scoreStartIdx = 1;

    if (looksLikeNationalId(cells[0]) && cells[1] && !/^\d+(\.\d+)?$/.test(cells[1])) {
      nationalId = cells[0].trim();
      nameCandidate = cleanStudentName(cells[1]);
      scoreStartIdx = 2;
    } else if (cells[1] && looksLikeNationalId(cells[1])) {
      nationalId = cells[1].trim();
      scoreStartIdx = 2;
    }

    if (!nameCandidate) continue;

    const parsedScores: number[] = [];
    for (let i = scoreStartIdx; i < cells.length; i++) {
      const g = normalizeGenderToken(cells[i]);
      if (g && !gender) {
        gender = g;
        continue;
      }
      const num = parseFloat(cells[i]);
      if (!Number.isNaN(num)) {
        parsedScores.push(num);
      }
    }

    results.push({ fullName: nameCandidate, nationalId, gender, parsedScores });
  }

  return results;
}

function cleanStudentName(raw: string): string {
  return raw
    .replace(/^\s*(?:\d+[.)\-:]|[-*•])\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}
