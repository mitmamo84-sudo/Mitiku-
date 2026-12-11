import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Globe,
  HardDrive,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { DEFAULT_FINFINNEE_CURRICULUM, type GradeStreamKey } from '../utils/curriculum';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  AppSettings,
  AuthUser,
  PaymentServiceKey,
  SavedLinkItem,
} from '../types';

export type SystemModuleTab = 'source' | 'security' | 'system' | 'app' | 'link';

interface SourceOverviewPayload {
  appName: string;
  runtime: string;
  levelsCount: number;
  counts: {
    students: number;
    teachers: number;
    attendanceRecords: number;
    stories: number;
    teacherConducts: number;
    registrations: number;
    libraryItems: number;
    payments: number;
    errorReports: number;
    chatMessages: number;
    recordEvents?: number;
    appEnterAlerts?: number;
    neteNotes?: number;
  };
  securityPosture: {
    passwordHashing: string;
    sessionTokens: string;
    nationalIdGate: boolean;
    editFeeEtb: number;
    sem1Locked: boolean;
    sem2Locked: boolean;
    chatAutoModeration: boolean;
    adminConfigured: boolean;
    progressiveIntrusionLockout?: boolean;
  };
}

interface SystemModulesViewProps {
  mode: SystemModuleTab;
  user: AuthUser;
  settings: AppSettings;
  isAdmin: boolean;
  isOnline: boolean;
  offlineQueueCount: number;
  syncingOffline: boolean;
  activeServices: PaymentServiceKey[];
  lang: string;
  sourceOverview: SourceOverviewPayload | null;
  counts: {
    students: number;
    teachers: number;
    attendance: number;
    stories: number;
    registrations: number;
    library: number;
    reports: number;
    chats: number;
  };
  onSyncOffline: () => Promise<void>;
  onSaveSettingsObject: (nextSettings: AppSettings, message: string) => Promise<void>;
  onSaveSavedLinks: (links: SavedLinkItem[]) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

const PRIMARY_SHARED_APP_URL =
  'https://ais-pre-uprv3tl2ao3c5eubk62dcv-726675182457.europe-west3.run.app';

const PROGRAM_SOURCE_MODULES: {
  id: string;
  title: string;
  category: string;
  summary: string;
  features: string;
}[] = [
  {
    id: 'gradebook',
    title: '01. Gabatee Qabxii (Score Gradebook)',
    category: 'Academic Core',
    summary: 'Copy-Paste maqaa fi qabxii barataa utuu hin jijjiirin galchuu, qophii duraa (Barsiisaa/Kutaa/Gosa/Semester), fi Full Student Info Editor.',
    features: '9 & 9 gadi, 10 & 10 ol, 15 & 15 ol · Provisional Excel · Dhiira (M) & Dhalaa (F)',
  },
  {
    id: 'curriculum',
    title: '02. Sadarkaa Barnootaa (KG / Keejii hanga Doctorate / PhD)',
    category: 'Curriculum Engine',
    summary: 'KG (Keejii) irraa kaasee Kutaa 1–12, TVET/Certificate, Diploma, Bachelor\'s Degree, Master\'s fi PhD. Gosa barnootaa dabaluu/hir\'isuun Average, Grade fi Rank ofumaan hojjeta.',
    features: '15 Education Levels · Dynamic N-Subject Calculator · Excel Upload & Save · Hubachiisa',
  },
  {
    id: 'roster',
    title: '03. Roster & Vertical Subject Matrix',
    category: 'Academic Core',
    summary: 'Amala barataa (A, B, C, D), hamma hafanii, yaada dabalataa (+ Add), tarree gosa barnootaa 1, 2, 3... (Sem 1, Sem 2, Average) Dhiiraaf Dhalaa adda baasee.',
    features: 'Semester 1/2 Lock · Copy-Paste Importer · Excel Export',
  },
  {
    id: 'qaccessa',
    title: '04. Qaccessa (Pass/Fail & Custom Score Query)',
    category: 'Analytics',
    summary: 'Barataan meeqa qabxii darbiinsaa (fkn 50 ol, gadi, ykn fedha keenya) akka fide Dhiiraaf Dhalaan adda baasee Save fi Excel Download kenna.',
    features: 'Custom Pass Threshold · Gender Split · Excel Export',
  },
  {
    id: 'transfer',
    title: '05. Transfer Sheet (60% + 40% = 100%)',
    category: 'Academic Core',
    summary: 'Class work 3%, Homework 3%, Group 4%, Activity 4%, Practical 5%, Assignment 5%, Project 4%, Field 4%, Med 20% (=60%) + Final 40% = 100% Sem 1/2 Average.',
    features: 'Auto-Propagated 60/40 Breakdown · Printable Sheet',
  },
  {
    id: 'certificates',
    title: '06. The end Certificate (Official Card)',
    category: 'Credentials',
    summary: 'Certificate Magaalaa Finfinnee guutuu amala A/B/C/D, hubachiisa seenaa gaarii/badaa (hayyama Admin malee hin haqamne) fi qabxii barnootaa qabu.',
    features: 'Auto Chat Conduct Recording · Print / PDF Ready',
  },
  {
    id: 'registration',
    title: '07. Registration Student (Multi-Generation Admission)',
    category: 'Records',
    summary: 'Maqaa barataafi haadhaa hanga akaakayyuutti, bara dhalootaa, suuraa (Camera / Photo), Certificate, Ragaa Dhalootaa, National ID, + Add, Save tokkoon tokkoon & Submit xumuraa.',
    features: 'Live Camera Snapshot · Document Attachments · Batch Submit -> Auto Student/Parent Logins',
  },
  {
    id: 'stories',
    title: '08. Student Story (National ID Lookup)',
    category: 'Records',
    summary: 'Seenaa barataa gaarii fi badaa online irratti galmaa\'ee Lakk. National ID qofaan bakka kamittuu dubbifamu (haquun hayyama Admin qofaan).',
    features: 'National ID Registry · Immutable Without Admin',
  },
  {
    id: 'labirar',
    title: '09. Labirar (Hindi Books, PDF & Saved Videos)',
    category: 'Digital Library',
    summary: 'Kitaabota Afaan Hindi (Devanagari), qajeelfama barnootaa, PDF fi viidiyoo namni hundi upload/download itti godhu.',
    features: 'Public Read/Download · Admin Add Categories & Media',
  },
  {
    id: 'bank',
    title: '10. Bank Account & Global TeleBirr',
    category: 'Payments',
    summary: 'Kaffaltii Assessment (15 ETB), Med (20 ETB), Final (50 ETB), Roster (100 ETB) fi Edit Access (200 ETB) addunyaa fi TeleBirr irratti mirkaneessa.',
    features: '200 ETB Global Edit Gate · Multi-Currency Bank Config',
  },
  {
    id: 'attendance',
    title: '11. Hirmaannaa Online & Portaalii Maatii/Barataa',
    category: 'Portals',
    summary: 'Maatiin mana taa\'ee mucaan isaa online hordofaa jiraachuu isaa mirkaneessa; barataan National IDtiin qabxii fi hirmaannaa ofii ilaala.',
    features: 'Parent Dashboard · Student Check-In · Error Reporting · Chat Auto-Moderation',
  },
  {
    id: 'system',
    title: '12. Security, System, Use, App & Link Infrastructure',
    category: 'Platform Core',
    summary: 'Eegumsa password (scrypt), HMAC sessions, Offline Admin PWA mode, Afaan Oromoo / English / Amharic + Custom Language, fi Winner Country Global Links.',
    features: 'Offline Queue Sync · JSON Backup · Copyable Working Links',
  },
  {
    id: 'protocol',
    title: '13. Protocol & Audit (Mirkaneeffannaa Seeraa fi Galmee Hojii)',
    category: 'Governance & Protocol',
    summary: 'Galmee seenaa hojii bulchaa fi barsiisotaa (Online & Offline), mirkaneessa National ID / Certificate, fi Print Official Protocol Sign-Off Sheet.',
    features: 'Immutable Audit Trail · CSV / JSON Archive · Principal & Registrar Sign-Off',
  },
  {
    id: 'calendar',
    title: '14. Kalendarii Barnootaa & Beeksisa (Academic Calendar & Circulars)',
    category: 'Governance & Protocol',
    summary: 'Sagantaa qormaataa, galmee barattootaa, kenniinsa certificate, fi beeksisa ariifachiisaa bulchaan offline fi online itti qopheessu.',
    features: 'Exam Timetable · Priority Circulars · Printable Noticeboard',
  },
  {
    id: 'all_history',
    title: '15. All History (Waliin Haasaa Sagalee & Chatti Hunda)',
    category: 'Communications',
    summary: 'Waliin haasaa text fi sagalee (Voice Note) barataa, maatii, barsiisaa fi bulchaa hundumaa iddoo tokkotti kuusa.',
    features: 'Voice Playback · Search & Filter · CSV Export · Auto-Moderated',
  },
  {
    id: 'edit_all',
    title: '16. Edit All (Gabatee Fooyyessii Waliigalaa)',
    category: 'Academic Core',
    summary: 'Maqaa, National ID, saala, qabxiiwwan, amala S1/S2, bilbila maatii, barsiisota, fi dabaluu/haquu barattootaa fuula tokkotti raawwata.',
    features: 'Inline Bulk Edit · Add/Delete Students · Teacher Assignments',
  },
  {
    id: 'nid',
    title: '17. NID Scan & Attendance Roll (Qabannaa Kutaa)',
    category: 'Attendance & Identity',
    summary: 'National ID scan (Camera/Manual) fageenya dareetiin (Distance Check) barataa argame ✓, hayyamaan Permission, hafes Absent godha.',
    features: 'Proximity Distance Check · Copy-Paste Roll · +Add & Delete',
  },
  {
    id: 'record_event',
    title: '18. Record Event (Mooraa Keessaa, Alaa, NID & Security)',
    category: 'Security & Conduct',
    summary: 'Gochaa gaarii fi badaa mooraa keessaa fi alaa, sochii National ID, fi yaalii cabsa nageenyaa guyyaa fi sa\'aatii HH:MM:SS waliin galmeessa.',
    features: 'Inside/Outside School · Digital NID Logs · Exact Timestamp',
  },
  {
    id: 'app_enter',
    title: '19. App Enter (Security Guard & Lockout Unblock)',
    category: 'Security & Governance',
    summary: 'Namni dogongoraan ykn cabsuuf yaalu: 4x -> 10m, 3x -> 2h, 1x -> BLOCKED. Maqaa, NID, Seenaa, IP fi yeroo Adminitti gabaasee Unblock qaba.',
    features: 'Progressive 4-3-1 Lockout · Story Match · Admin Unblock',
  },
  {
    id: 'funny',
    title: '20. Funny Hub (TikTok, Gemini, ChatGPT & Social + Admin Lock)',
    category: 'Student & Youth Hub',
    summary: 'TikTok Reels tolaan, Gemini AI, ChatGPT, YouTube fi Social Media. Bulchaan to\'annaa Master ON/OFF fi dhuunfaa qaba.',
    features: 'Master ON/OFF · Per-App Toggle · Custom Links (+Add)',
  },
  {
    id: 'nete',
    title: '21. Nete (Yaadannoo Halluu Addaa — Colorful Notes)',
    category: 'Productivity',
    summary: 'Yaadannoo halluu 7n qophaa\'u, ofumaan olkaa\'amu (Auto-Save), Pin godhamu fi gara .TXT buufamu.',
    features: '7 Color Themes · Auto-Save · Pin & Search · TXT Export',
  },
  {
    id: 'store_user',
    title: '22. Store User (National ID & Password Registry)',
    category: 'Security & Governance',
    summary: 'Akkaawuntii barattootaafi barsiisotaa National ID tiin barbaaduu, haaraa uumuu, fi password haaromsuu (scrypt protected).',
    features: 'Admin Only · NID Search · scrypt Encrypted Credentials',
  },
  {
    id: 'profile_edit',
    title: '23. Profile Edit (Unified Single-Place Profile Editor)',
    category: 'Profiles & Administration',
    summary: 'Profile barataa (galmee maatii, suuraa, amala, seenaa, custom info), profile koo & Abbaa Appilikeeshinii, fi barsiisotaa bakka tokkotti edit godha.',
    features: 'All-in-One Profile Editor · Family & Photo Fields · Bold Owner Control',
  },
  {
    id: 'update',
    title: '24. Update (Periodic App Version Check & Online Auto-Sync)',
    category: 'System & Maintenance',
    summary: 'Fooyya\'insa haaraa appilikeeshinii yeroo yeroon check gochuu, PWA Service Worker haaromsuu, fi Auto-Sync on Online Open qindeessuu.',
    features: 'Version Check · SW Reload · Auto-Sync on Online Open Schedule',
  },
  {
    id: 'about',
    title: '25. About (Seenaa Winner Country, Abbaa Appilikeeshinii & Qajeelfama)',
    category: 'Documentation & Identity',
    summary: 'Seenaa Winner Country, maqaa Abbaa Appilikeeshinii (Mitiku Mamo — Bold), fi qajeelfama guutuu namni kamiyyuu dubbisee akka itti fayyadamu ibsu.',
    features: 'Bold App Owner · 10-Section Searchable Guide · Quick Tab Jump',
  },
  {
    id: 'sufficient',
    title: '26. Sufficient (Gahumsa Hojii Barsiisaa, Farra-Corruption & Tier-1 Server)',
    category: 'Governance & Quality Assurance',
    summary: 'Hojiin barsiisaa hundi online galmaa\'ee SHA-256 chaintiin qabxii gahumsaa argata; malaammaltummaa saaxila; Radar Deeggarsa Barattootaa fi Full JSON Backup qaba.',
    features: 'SHA-256 Anti-Corruption Ledger · Teacher Scorecards · Tier-1 Gzip & Async DB · Backup',
  },
];

export const SystemModulesView: React.FC<SystemModulesViewProps> = ({
  mode,
  user,
  settings,
  isAdmin,
  isOnline,
  offlineQueueCount,
  syncingOffline,
  activeServices,
  lang,
  sourceOverview,
  counts,
  onSyncOffline,
  onSaveSettingsObject,
  onSaveSavedLinks,
  onNavigateTab,
}) => {
  const [sourceSearch, setSourceSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkCategory, setNewLinkCategory] = useState('Portal Barataa / Maatii');
  const [newLinkNote, setNewLinkNote] = useState('');
  const [linkError, setLinkError] = useState('');

  const [secNationalId, setSecNationalId] = useState(settings.requireNationalIdForScores);
  const [secBannedWords, setSecBannedWords] = useState(
    (settings.chatBannedWords || []).join(', ')
  );
  const [savingPanel, setSavingPanel] = useState(false);

  const browserOrigin =
    typeof window !== 'undefined' ? window.location.origin : PRIMARY_SHARED_APP_URL;

  const builtInLinks: SavedLinkItem[] = useMemo(
    () => [
      {
        id: 'builtin-miteeco0949060556',
        title: 'miteeco0949060556',
        url: PRIMARY_SHARED_APP_URL,
        category: 'App Link',
        note: 'Click gochuun kompiitaraa fi bilbila hundaa irratti bani.',
      },
      ...(browserOrigin !== PRIMARY_SHARED_APP_URL
        ? [
            {
              id: 'builtin-current',
              title: 'miteeco0949060556 (Live)',
              url: browserOrigin,
              category: 'Active Link',
              note: 'Linkii sarvara ammaa.',
            },
          ]
        : []),
    ],
    [browserOrigin]
  );

  const handleCopyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const handleAddSavedLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError('');
    const title = newLinkTitle.trim();
    const rawUrl = newLinkUrl.trim();
    if (!title || !rawUrl) return;
    let validUrl = '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        validUrl = parsed.toString();
      }
    } catch {
      validUrl = '';
    }
    if (!validUrl) {
      setLinkError('Linkiin sirrii https:// ykn http:// dhaan jalqabuu qaba.');
      return;
    }
    const nextLinks: SavedLinkItem[] = [
      ...(settings.savedLinks || []),
      {
        id: `lnk-${Date.now()}`,
        title,
        url: validUrl,
        category: newLinkCategory.trim() || 'School Link',
        note: newLinkNote.trim(),
      },
    ];
    setSavingPanel(true);
    try {
      await onSaveSavedLinks(nextLinks);
      setNewLinkTitle('');
      setNewLinkUrl('');
      setNewLinkNote('');
    } finally {
      setSavingPanel(false);
    }
  };

  const handleDeleteSavedLink = async (id: string) => {
    const nextLinks = (settings.savedLinks || []).filter((l) => l.id !== id);
    await onSaveSavedLinks(nextLinks);
  };

  const filteredModules = useMemo(() => {
    const q = sourceSearch.trim().toLowerCase();
    if (!q) return PROGRAM_SOURCE_MODULES;
    return PROGRAM_SOURCE_MODULES.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.features.toLowerCase().includes(q)
    );
  }, [sourceSearch]);

  const handleDownloadSourceBlueprint = () => {
    const payload = {
      appName: 'Winner Country · Created by Mitiku Mamo',
      exportedAt: new Date().toISOString(),
      activeUrl: PRIMARY_SHARED_APP_URL,
      schoolName: settings.schoolName,
      academicYear: settings.academicYear,
      educationLevels: (Object.keys(DEFAULT_FINFINNEE_CURRICULUM) as GradeStreamKey[]).map(
        (key) => {
          const def = DEFAULT_FINFINNEE_CURRICULUM[key];
          const subjects = settings.subjectsByStream?.[key] || def.subjects;
          return {
            key,
            labelOm: def.labelOm,
            labelEn: def.labelEn,
            subjectCount: subjects.length,
            subjects: subjects.map((s) => s.nameOm),
          };
        }
      ),
      programModules: PROGRAM_SOURCE_MODULES,
      liveCounts: sourceOverview?.counts || counts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mite-Eco-Program-Source-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSecurityRules = async () => {
    if (!isAdmin) return;
    setSavingPanel(true);
    try {
      await onSaveSettingsObject(
        {
          ...settings,
          requireNationalIdForScores: secNationalId,
          chatBannedWords: secBannedWords
            .split(',')
            .map((w) => w.trim())
            .filter(Boolean),
        },
        'Qindaa\'inni Security milkaa\'inaan olkaa\'ameera.'
      );
    } finally {
      setSavingPanel(false);
    }
  };

  // ---------------- VIEW 1: SOURCE PROGRAM DIRECTORY ----------------
  if (mode === 'source') {
    const levelKeys = Object.keys(DEFAULT_FINFINNEE_CURRICULUM) as GradeStreamKey[];
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Code2 className="w-5 h-5 text-emerald-700" />
                <span>Source — Caasaa Guutuu fi Program Winner Country</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Kutaan kun programii Winner Country guutuu (module hunda, sadarkaa KG hanga Doctorate, foormulaa qabxii, fi lakkoofsa daataa ammaa) iddoo tokkotti tarreessa.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSourceBlueprint}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Program Source (.json)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-2 border-t border-slate-100">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-slate-500">Barattoota</div>
              <div className="font-mono-nums font-bold text-slate-900 text-base">
                {sourceOverview?.counts.students ?? counts.students}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-slate-500">Barsiisota</div>
              <div className="font-mono-nums font-bold text-slate-900 text-base">
                {sourceOverview?.counts.teachers ?? counts.teachers}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-slate-500">Sadarkaa (KG–PhD)</div>
              <div className="font-mono-nums font-bold text-emerald-800 text-base">
                {levelKeys.length}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-slate-500">Registration</div>
              <div className="font-mono-nums font-bold text-slate-900 text-base">
                {sourceOverview?.counts.registrations ?? counts.registrations}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-slate-500">Labirar Books/Media</div>
              <div className="font-mono-nums font-bold text-slate-900 text-base">
                {sourceOverview?.counts.libraryItems ?? counts.library}
              </div>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sourceSearch}
              onChange={(e) => setSourceSearch(e.target.value)}
              placeholder="Program module barbaadi (fkn: Certificate, KG, Roster, 200 ETB, Labirar)..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* All Program Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredModules.map((mod) => (
            <div
              key={mod.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{mod.title}</span>
                  <span className="text-[11px] text-slate-500 font-medium">{mod.category}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{mod.summary}</p>
                <div className="text-[11px] text-emerald-800 font-medium pt-1">
                  {mod.features}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateTab(mod.id)}
                  className="text-xs font-semibold text-slate-900 hover:text-emerald-700 cursor-pointer"
                >
                  Bani / Hojjedhu →
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Complete KG -> PhD Subject Catalog inside Source */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Tarree Gosoota Barnootaa Hunda (KG / Keejii hanga Doctorate / PhD)
              </h3>
              <p className="text-xs text-slate-500">
                Sadarkaa hundaa fi baay&apos;ina gosa barnootaa yeroo ammaa irratti Average, Grade fi Rank shallagamu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('curriculum')}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Sadarkaa Barnootaa Edit Gochuu →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Sadarkaa / Kutaa</th>
                  <th className="py-2.5 px-4 text-right">Baay&apos;ina Gosa</th>
                  <th className="py-2.5 px-4">Gosoota Barnootaa Tarreeffamaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {levelKeys.map((key, idx) => {
                  const def = DEFAULT_FINFINNEE_CURRICULUM[key];
                  const subs = settings.subjectsByStream?.[key] || def.subjects;
                  return (
                    <tr key={key} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-nums text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {def.labelOm}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-nums font-bold text-emerald-800">
                        {subs.length}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {subs.map((s) => s.nameOm).join(' · ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700">
            <strong>Hubachiisa Source:</strong> Eegumsa nageenyaaf jecha iccitii password (`scrypt`), token serveraa fi API keywwan iccitii gara alaa hin ba&apos;an; kan asitti tarreeffaman caasaa programii, foormulaawwan qabxii fi ragaalee sirnaa qofa.
          </div>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: SECURITY ----------------
  if (mode === 'security') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <span>Security — Eegumsa Nageenyaa fi To&apos;annaa Hayyamaa</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Eenyummaa fayyadamtootaa, mirga National ID, cufiinsa Semestera 1/2, to&apos;annaa chatti, fi hayyama Admin as jalatti to&apos;adhu.
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                disabled={savingPanel}
                onClick={() => void handleSaveSecurityRules()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingPanel ? 'Olkaa\'aa jira...' : 'Save Security'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {[
              {
                title: 'Password Encryption',
                detail: sourceOverview?.securityPosture.passwordHashing || 'scrypt + 16-byte random salt',
                status: 'Active',
              },
              {
                title: 'Server Session Tokens',
                detail: sourceOverview?.securityPosture.sessionTokens || 'HMAC-SHA256 Bearer Verification',
                status: 'Protected',
              },
              {
                title: 'Delete Authority (Admin Only)',
                detail: 'Seenaa barataa, Registration fi Naamusa Barsiisaa Admin qofti haquu danda\'a.',
                status: 'Locked',
              },
              {
                title: '200 ETB Edit Access Rule',
                detail: 'Namni biroon edit gochuuf account irratti 200 ETB kaffalee mirkaneessuu qaba.',
                status: settings.paymentConfig?.requirePaymentForUsers ? 'Enforced' : 'Optional',
              },
              {
                title: 'Auto Chat Moderation',
                detail: 'Jechi hin malle chatti irratti yoo barreeffame ofumaan Certificate / Teacher Conduct irratti galmaa\'a.',
                status: '99% Active',
              },
              {
                title: 'Signed-In Role Scope',
                detail: `${user.fullName} (${user.role.toUpperCase()}) · Access: ${activeServices.length}/5 Services`,
                status: 'Verified',
              },
            ].map((card) => (
              <div key={card.title} className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{card.title}</span>
                  <span className="text-[11px] font-semibold text-emerald-700">{card.status}</span>
                </div>
                <p className="text-xs text-slate-600">{card.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            To&apos;annaa Nageenyaa Kallattii (Security Controls)
          </h3>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={secNationalId}
              onChange={(e) => setSecNationalId(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-emerald-700"
            />
            <span>Barataan qabxii isaa ilaaluuf Lakk. National ID isaa dirqama akka galchu mirkaneessi</span>
          </label>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-800">
              Jechoota Chatti Hin Malle (Extra Blocked Words — Comma Separated)
            </label>
            <input
              type="text"
              disabled={!isAdmin}
              value={secBannedWords}
              onChange={(e) => setSecBannedWords(e.target.value)}
              placeholder="Fkn: jecha1, jecha2"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('settings')}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Password &amp; Username Admin Jijjiiri</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('app_enter')}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>App Enter (Intrusion Alerts &amp; Unblock)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('use')}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Mirga Fayyadamtootaa (Use Matrix) Ilaali
            </button>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700">
            <strong>Hubachiisa Security:</strong> Barataan ykn maatiin kamiyyuu password ofii qofaan seena; aangoon gabatee qabxii haquu fi seenaa barataa haquu Bulchaa (Admin) qofaaf eegamaadha.
          </div>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 3: SYSTEM ----------------
  if (mode === 'system') {
    const semCtrl = settings.semesterControl;
    const handleExportFullBackup = () => {
      const data = {
        exportedAt: new Date().toISOString(),
        settings,
        counts,
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Mite-Eco-System-Backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-700" />
                <span>System — Qindaa&apos;ina Sirnaa, Offline Sync &amp; Backup</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Haala hojii sarvaraa, cufiinsa semesterootaa, qindaa&apos;ina offline Admin, fi kuufama backup as irraa to&apos;adhu.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportFullBackup}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download System Config Backup</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Walqunnamtii (Network)</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {isOnline ? 'Online (Connected)' : 'Offline Admin Mode'}
              </div>
              <div className="text-[11px] font-mono-nums text-slate-500 mt-0.5">
                Offline Queue: {offlineQueueCount} pending
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Bara Barnootaa</div>
              <div className="text-sm font-bold text-slate-900 mt-1 font-mono-nums">
                {settings.academicYear}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Active: {DEFAULT_FINFINNEE_CURRICULUM[settings.activeStream]?.shortLabelOm || settings.gradeLevel}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Semester 1 Lock</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {semCtrl?.sem2Started ? 'Locked (Sem 2 Seene)' : 'Open for Editing'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Sem 2: {semCtrl?.sem2Ended ? 'Xumurame (Locked)' : 'Active'}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Kuufama Daataa</div>
              <div className="text-sm font-bold text-slate-900 mt-1 font-mono-nums">
                {counts.students} Barataa · {counts.teachers} Barsiisaa
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {counts.stories} Stories · {counts.registrations} Registrations
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={syncingOffline || offlineQueueCount === 0}
              onClick={() => void onSyncOffline()}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingOffline ? 'animate-spin' : ''}`} />
              <span>Sync Offline Queue ({offlineQueueCount})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('roster')}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Cufiinsa Semestera 1/2 Roster Keessatti Ilaali</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if ('serviceWorker' in navigator) {
                  void navigator.serviceWorker.getRegistration().then((r) => r?.update());
                }
                window.location.reload();
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Auto-Update App Amma Check &amp; Apply Godhi</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700">
            <strong>Hubachiisa System:</strong> Bulchaan (Admin) osoo interneetiin hin jiraatin hojii itti fufuu danda&apos;a; yeroo online deebi&apos;u qabduu Sync cuqaasuun jijjiirama offline hundumaa gara sarvaraatti galcha.
          </div>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 4: APP ----------------
  if (mode === 'app') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-700" />
                <span>App — Winner Country Mobile/Desktop PWA &amp; Language Engine</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Maqaa appilikeeshinii, buufannaa PWA bilbilaa/kompiitaraa, afaanota active ta&apos;an (Afaan Oromoo, English, አማርኛ + Custom), fi portaalota 4n to&apos;adhu.
              </p>
            </div>
            <PWAInstallButton lang={lang} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900">Eenyummaa Appilikeeshinii</div>
              <div className="text-xs text-slate-600 space-y-1">
                <div><strong>App Name:</strong> Winner Country</div>
                <div><strong>Creator &amp; Owner:</strong> Mitiku Mamo</div>
                <div><strong>Mana Barumsaa:</strong> {settings.schoolName}</div>
                <div><strong>Afaan Ammaa:</strong> {lang.toUpperCase()} ({(settings.customLanguages || []).length} Custom Languages)</div>
                <div><strong>Camera &amp; Offline Support:</strong> Enabled (PWA + Local Admin Cache)</div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900">Portaalota Fayyadamtootaa (4 Roles)</div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>• <strong>Admin:</strong> Abbaa Appilikeeshinii (Full Control &amp; Offline Mode)</div>
                <div>• <strong>Teacher:</strong> Qabxii, Sadarkaa Barnootaa (KG–PhD), Roster, Attendance &amp; Registration</div>
                <div>• <strong>Student:</strong> Qabxii National IDtiin ilaaluu, Certificate, Chatti &amp; Komii</div>
                <div>• <strong>Parent:</strong> Mana taa&apos;ee hirmaannaa online fi guddina mucaa hordofuu</div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700">
            <strong>Hubachiisa App:</strong> Menu bitaa gadii irraa Afaan Oromoo, English, አማርኛ yookaan afaan haaraa mataa keetii (&ldquo;+ Afaan Haaraa Dabali&rdquo;) yeroo barbaaddetti itti dabaluu dandeessa.
          </div>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 5: LINK ----------------
  const savedNonDupLinks = (settings.savedLinks || []).filter(
    (l) => l.id !== 'miteeco0949060556' && l.title !== 'miteeco0949060556'
  );
  const allLinks = [...builtInLinks, ...savedNonDupLinks];
  return (
    <div className="space-y-6">
      <div className="bg-emerald-900 text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">
            Active Server · Desktop &amp; Phone Ready
          </div>
          <h3 className="font-display text-base font-bold">
            miteeco0949060556
          </h3>
          <p className="text-xs text-emerald-100/90">
            Sarvariin bakka hundumaatti, kompiitaraa fi bilbila hundaa irratti active ta&apos;ee hojjechaa jira.
          </p>
        </div>
        <a
          href={PRIMARY_SHARED_APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>miteeco0949060556</span>
        </a>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-700" />
            <span>Link — miteeco0949060556</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Linkii kana cuqaasuun ykn copy gochuun kompiitaraa fi bilbila hundaa irraa fayyadami.
          </p>
        </div>

        <div className="space-y-3">
          {allLinks.map((lnk) => {
            const isBuiltin = lnk.id.startsWith('builtin-');
            const isCopied = copiedId === lnk.id;
            return (
              <div
                key={lnk.id}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-emerald-800 hover:underline"
                    >
                      {lnk.title}
                    </a>
                    <span className="text-xs text-slate-500">· {lnk.category}</span>
                  </div>
                  <div className="text-xs font-mono-nums text-emerald-800 break-all select-all bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                    {lnk.url}
                  </div>
                  {lnk.note && <div className="text-[11px] text-slate-500">{lnk.note}</div>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl(lnk.id, lnk.url)}
                    className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isCopied
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <a
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Bani</span>
                  </a>
                  {!isBuiltin && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedLink(lnk.id)}
                      className="p-2 text-red-600 hover:text-red-700 border border-red-200 rounded-lg cursor-pointer"
                      title="Haqi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Custom Link Form */}
      <form
        onSubmit={handleAddSavedLink}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            <span>+ Linkii Dabalataa Olkaa&apos;i (Add &amp; Save Custom Link)</span>
          </div>
          {linkError && <span className="text-xs font-semibold text-red-600">{linkError}</span>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            value={newLinkTitle}
            onChange={(e) => setNewLinkTitle(e.target.value)}
            placeholder="Mata duree linkii (Fkn: Garee Telegram Barattootaa) *"
            className="px-3 py-2 border border-slate-300 rounded-lg"
            required
          />
          <input
            type="url"
            value={newLinkUrl}
            onChange={(e) => setNewLinkUrl(e.target.value)}
            placeholder="https://..."
            className="px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
            required
          />
          <input
            type="text"
            value={newLinkCategory}
            onChange={(e) => setNewLinkCategory(e.target.value)}
            placeholder="Garee (Fkn: Student / Parent / Department)"
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={newLinkNote}
            onChange={(e) => setNewLinkNote(e.target.value)}
            placeholder="Hubachiisa gabaabaa..."
            className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={savingPanel}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingPanel ? 'Olkaa\'aa jira...' : 'Save Link'}</span>
          </button>
        </div>
      </form>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700">
          <strong>Hubachiisa Link:</strong> Linkii Winner Country guutuu copy godhuun yeroo namni biraa seenu maqaa fi password isaaniitiin (ykn National ID barataatiin) kallattiin portaalii isaanii seenuu danda&apos;u.
        </div>
      </div>
    </div>
  );
};
