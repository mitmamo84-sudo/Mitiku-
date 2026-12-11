import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Zap,
} from 'lucide-react';
import type {
  AppSettings,
  AttendanceRecord,
  AuthUser,
  ComputedStudent,
  ServerHealthMetrics,
  StudentStory,
  SufficientWorkCategory,
  SufficientWorkLog,
  TeacherRecord,
} from '../types';

interface SufficientViewProps {
  user: AuthUser;
  isAdmin: boolean;
  teachers: TeacherRecord[];
  students: ComputedStudent[];
  attendance: AttendanceRecord[];
  stories: StudentStory[];
  sufficientLogs: SufficientWorkLog[];
  settings: AppSettings;
  onLogOnlineWork: (payload: {
    category: SufficientWorkCategory;
    actionTitle: string;
    details: string;
    subject: string;
    classStream: string;
    studentsAffected: number;
    evidenceNote?: string;
  }) => Promise<void>;
  onVerifySufficientLog: (
    logId: string,
    status: 'verified' | 'flagged',
    reason?: string
  ) => Promise<void>;
  onVerifyChain: () => Promise<{ intact: boolean; totalEntries: number; brokenIds: string[] }>;
  onFetchServerHealth: () => Promise<ServerHealthMetrics>;
  onDownloadBackup: () => Promise<void>;
  onSelectStudent: (studentId: string) => void;
}

const CATEGORY_LABELS: Record<SufficientWorkCategory, string> = {
  lesson_delivery: 'Barnoota Kennuu (Online/Class)',
  score_entry: 'Qabxii Barataa Galchuu',
  online_attendance: 'Hirmaannaa / Attendance',
  conduct_eval: 'Madaallii Amala Barataa',
  activity_story: 'Seenaa & Sochii Barataa',
  registration: 'Galmee Barattootaa',
  library_upload: 'Kitaaba / Qabeenya Barumsaa',
  assessment_audit: 'Odiitii Madaallii & Qormaataa',
};

export const SufficientView: React.FC<SufficientViewProps> = ({
  user,
  isAdmin,
  teachers,
  students,
  attendance,
  stories,
  sufficientLogs,
  settings,
  onLogOnlineWork,
  onVerifySufficientLog,
  onVerifyChain,
  onFetchServerHealth,
  onDownloadBackup,
  onSelectStudent,
}) => {
  // Teacher online work submission form
  const [category, setCategory] = useState<SufficientWorkCategory>('lesson_delivery');
  const [actionTitle, setActionTitle] = useState('');
  const [subject, setSubject] = useState(settings.subjectName || '');
  const [classStream, setClassStream] = useState(settings.gradeLevel || '');
  const [studentsAffected, setStudentsAffected] = useState<number>(
    Math.max(1, students.length || 1)
  );
  const [details, setDetails] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Ledger filtering & integrity chain state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'verified' | 'flagged'>('all');
  const [chainResult, setChainResult] = useState<{
    intact: boolean;
    totalEntries: number;
    brokenIds: string[];
  } | null>(null);
  const [checkingChain, setCheckingChain] = useState(false);

  // Tier-1 Server Telemetry & Backup
  const [serverHealth, setServerHealth] = useState<ServerHealthMetrics | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  const loadHealth = async () => {
    setLoadingHealth(true);
    try {
      const m = await onFetchServerHealth();
      setServerHealth(m);
    } catch {
      // ignore silent refresh failure
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    void loadHealth();
  }, []);

  // Compute teacher sufficiency scorecards strictly from immutable ledger logs
  const teacherScorecards = useMemo(() => {
    interface Acc {
      key: string;
      teacherName: string;
      teacherUsername: string;
      roleTitle: string;
      subject: string;
      totalLogs: number;
      verifiedLogs: number;
      pendingLogs: number;
      flaggedLogs: number;
      studentsReached: number;
      totalPoints: number;
      lastWorkAt: string;
    }

    const map = new Map<string, Acc>();

    // Seed with registered workers so even zero-activity teachers are visible
    for (const t of teachers) {
      map.set(t.username.toLowerCase(), {
        key: t.username.toLowerCase(),
        teacherName: t.fullName,
        teacherUsername: t.username,
        roleTitle: t.roleTitle || 'Barsiisaa',
        subject: t.subject,
        totalLogs: 0,
        verifiedLogs: 0,
        pendingLogs: 0,
        flaggedLogs: 0,
        studentsReached: 0,
        totalPoints: 0,
        lastWorkAt: '',
      });
    }

    for (const log of sufficientLogs) {
      const key = log.teacherUsername.toLowerCase();
      const existing = map.get(key) || {
        key,
        teacherName: log.teacherName,
        teacherUsername: log.teacherUsername,
        roleTitle: log.actorRole === 'admin' ? 'Bulchaa (Admin)' : 'Barsiisaa',
        subject: log.subject || settings.subjectName,
        totalLogs: 0,
        verifiedLogs: 0,
        pendingLogs: 0,
        flaggedLogs: 0,
        studentsReached: 0,
        totalPoints: 0,
        lastWorkAt: '',
      };
      existing.totalLogs += 1;
      if (log.verificationStatus === 'verified') existing.verifiedLogs += 1;
      else if (log.verificationStatus === 'flagged' || log.corruptionFlag) existing.flaggedLogs += 1;
      else existing.pendingLogs += 1;

      existing.studentsReached += Number(log.studentsAffected) || 0;
      if (log.verificationStatus !== 'flagged' && !log.corruptionFlag) {
        existing.totalPoints += Number(log.pointsEarned) || 0;
      }
      if (!existing.lastWorkAt || log.createdAt > existing.lastWorkAt) {
        existing.lastWorkAt = log.createdAt;
      }
      map.set(key, existing);
    }

    return Array.from(map.values())
      .map((item) => {
        const cleanDenominator = Math.max(1, item.totalLogs);
        const integrityPct =
          item.totalLogs === 0
            ? 100
            : Math.max(
                0,
                Math.round(((item.totalLogs - item.flaggedLogs * 2) / cleanDenominator) * 100)
              );
        const sufficiencyTier =
          item.flaggedLogs > 0
            ? 'Qorannoo Barbaada (Flagged)'
            : item.totalPoints >= 80
              ? 'Gahumsa Ol-Aanaa (Tier A)'
              : item.totalPoints >= 30
                ? 'Gaarii (Tier B)'
                : item.totalLogs > 0
                  ? 'Eegalaa (Active)'
                  : 'Hojii Hin Galchine';
        return { ...item, integrityPct, sufficiencyTier };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints || b.totalLogs - a.totalLogs);
  }, [teachers, sufficientLogs, settings.subjectName]);

  // Early-Warning Student Support Radar (Recommended Value-Add)
  const atRiskStudents = useMemo(() => {
    const absentByStudent = new Map<string, number>();
    for (const a of attendance) {
      if (a.status === 'absent') {
        absentByStudent.set(a.studentId, (absentByStudent.get(a.studentId) || 0) + 1);
      }
    }
    const badStoriesByStudent = new Set<string>();
    for (const st of stories) {
      if (st.type === 'bad') badStoriesByStudent.add(st.studentId);
    }

    return students
      .map((s) => {
        const abs = (s.absencesSem1 || 0) + (s.absencesSem2 || 0) + (absentByStudent.get(s.id) || 0);
        const reasons: string[] = [];
        if (s.effectiveAverage100 > 0 && s.effectiveAverage100 < 50) {
          reasons.push(`Qabxii gadi aanaa (${s.effectiveAverage100}%)`);
        }
        if (abs >= 3) {
          reasons.push(`Hafuu baay'ate (${abs} guyyaa)`);
        }
        if (badStoriesByStudent.has(s.id) || s.conductSem1 === 'D' || s.conductSem2 === 'D') {
          reasons.push('Deeggarsa amalaa barbaada');
        }
        return { student: s, reasons, abs };
      })
      .filter((x) => x.reasons.length > 0)
      .slice(0, 12);
  }, [students, attendance, stories]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sufficientLogs.filter((log) => {
      if (filterStatus === 'pending' && log.verificationStatus !== 'pending') return false;
      if (filterStatus === 'verified' && log.verificationStatus !== 'verified') return false;
      if (filterStatus === 'flagged' && log.verificationStatus !== 'flagged' && !log.corruptionFlag) {
        return false;
      }
      if (!q) return true;
      return (
        log.teacherName.toLowerCase().includes(q) ||
        log.title.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        (log.subject || '').toLowerCase().includes(q) ||
        log.entryHash.toLowerCase().includes(q)
      );
    });
  }, [sufficientLogs, filterStatus, searchTerm]);

  const summaryStats = useMemo(() => {
    const total = sufficientLogs.length;
    const verified = sufficientLogs.filter((x) => x.verificationStatus === 'verified').length;
    const flagged = sufficientLogs.filter(
      (x) => x.verificationStatus === 'flagged' || x.corruptionFlag
    ).length;
    const totalPoints = sufficientLogs.reduce(
      (acc, x) => acc + (x.verificationStatus === 'flagged' ? 0 : x.pointsEarned || 0),
      0
    );
    return { total, verified, flagged, totalPoints };
  }, [sufficientLogs]);

  const handleSubmitOnlineWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTitle.trim() || !details.trim()) {
      setErrorMessage('Maaloo mata duree hojii fi ibsa hojii guuti.');
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onLogOnlineWork({
        category,
        actionTitle: actionTitle.trim(),
        details: details.trim(),
        subject: subject.trim() || settings.subjectName,
        classStream: classStream.trim() || settings.gradeLevel,
        studentsAffected: Math.max(1, Number(studentsAffected) || 1),
        evidenceNote: evidenceNote.trim() || undefined,
      });
      setActionTitle('');
      setDetails('');
      setEvidenceNote('');
      setStatusMessage(
        'Hojiin barsiisaa online galmaa\'ee qabxiin gahumsaa (Sufficient) SHA-256 chain keessatti cufameera!'
      );
      void loadHealth();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Galmeessuun hin milkoofne.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyChainClick = async () => {
    setCheckingChain(true);
    try {
      const res = await onVerifyChain();
      setChainResult(res);
    } finally {
      setCheckingChain(false);
    }
  };

  const handleDownloadBackupClick = async () => {
    setDownloadingBackup(true);
    try {
      await onDownloadBackup();
    } finally {
      setDownloadingBackup(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-800">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Sufficient — Gahumsa Hojii Barsiisaa &amp; Farra-Corruption
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Hojiin barsiisaan online hojjetu hundumtuu as jalatti qabxii gahumsaa fi SHA-256 ragaa hin jijjiiramneen galmaa&apos;a.
            Malaammaltummaa (corruption) fi jijjiirama qabxii hayyama malee ofumaan saaxila.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
            <p className="text-[11px] font-medium text-slate-500">Hojii Galmaa&apos;e</p>
            <p className="text-base font-bold text-slate-900 tabular-nums">{summaryStats.total}</p>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
            <p className="text-[11px] font-medium text-emerald-800">Mirkaneeffame</p>
            <p className="text-base font-bold text-emerald-900 tabular-nums">{summaryStats.verified}</p>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2">
            <p className="text-[11px] font-medium text-rose-800">Mallattoo Corruption</p>
            <p className="text-base font-bold text-rose-900 tabular-nums">{summaryStats.flagged}</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
            <p className="text-[11px] font-medium text-amber-800">Qabxii Gahumsaa</p>
            <p className="text-base font-bold text-amber-900 tabular-nums">{summaryStats.totalPoints} pts</p>
          </div>
        </div>
      </div>

      {/* Section A + Server Telemetry Side by Side */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* A. Teacher Online Work Submission */}
        <form
          onSubmit={handleSubmitOnlineWork}
          className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                Hojii Barsiisaa Online Galmeessuu (Teacher Work Log)
              </h3>
              <p className="text-xs text-slate-500">
                Gabaasa barumsaa, qabxii galchuu, hirmaannaa fi qorannoo asirratti online galchi — hojiin kee ofumaan qabxii gahumsaa argata.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
              {user.fullName}
            </span>
          </div>

          {statusMessage && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-900">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Gosa Hojii (Work Category)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SufficientWorkCategory)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Gosa Barnootaa
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Fkn: Mathematics"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Baay&apos;ina Barattootaa
              </label>
              <input
                type="number"
                min={1}
                max={2000}
                value={studentsAffected}
                onChange={(e) => setStudentsAffected(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Mata Duree Hojii (Action Title) *
              </label>
              <input
                type="text"
                required
                value={actionTitle}
                onChange={(e) => setActionTitle(e.target.value)}
                placeholder="Fkn: Boqonnaa 4ffaa Herregaa Online Barsiiseera"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Kutaa / Sadarkaa
              </label>
              <input
                type="text"
                value={classStream}
                onChange={(e) => setClassStream(e.target.value)}
                placeholder="Fkn: Kutaa 10A"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Ibsa Hojii Guutuu (Details) *
              </label>
              <input
                type="text"
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Maaltu hojjetame, qabxiin meeqa galmaa'e, ykn barumsi akkamiin kenname?"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Ragaa / Reference (Optional)
              </label>
              <input
                type="text"
                value={evidenceNote}
                onChange={(e) => setEvidenceNote(e.target.value)}
                placeholder="Fkn: Boqonnaa 4 · Qabxii 100%"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-700" />
              Qabxiin hojii ofumaan server irratti herregama; barsiisaan ofii isaatiif qabxii ol-kaasuu hin danda&apos;u.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              {submitting ? 'Galmaa\'aa jira...' : 'Hojii Online Galmeessi'}
            </button>
          </div>
        </form>

        {/* D1. Tier-1 Server Power & School Backup Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-600" />
                Tier-1 Server Power &amp; Quality
              </h3>
              <button
                type="button"
                onClick={loadHealth}
                disabled={loadingHealth}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                title="Haaromsi"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {serverHealth ? (
              <div className="space-y-2 text-xs">
                <p className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  {serverHealth.tier}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                    <span className="text-[11px] text-slate-500 block">Saffisa Deebii</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {serverHealth.avgResponseMs} ms
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                    <span className="text-[11px] text-slate-500 block">Gzip &amp; Async I/O</span>
                    <span className="font-bold text-emerald-700">
                      {serverHealth.compressionEnabled && serverHealth.atomicPersistence
                        ? 'Active ✓'
                        : 'Standard'}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                    <span className="text-[11px] text-slate-500 block">Ram / DB Size</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {serverHealth.memoryRssMb} MB / {serverHealth.dbSizeKb} KB
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2">
                    <span className="text-[11px] text-slate-500 block">Hash Chain</span>
                    <span
                      className={`font-bold ${
                        serverHealth.sufficientChainValid ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {serverHealth.sufficientChainValid ? 'Intact ✓' : 'Tamper Alert!'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Telemetry serverii fe&apos;amaa jira...</p>
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleDownloadBackupClick}
              disabled={downloadingBackup}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {downloadingBackup
                ? 'Backup Qopheessaa jira...'
                : 'Backup Guutuu Mana Barumsaa (.json)'}
            </button>
          )}
        </div>
      </div>

      {/* Section B: Teacher Sufficiency Scorecards */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-700" />
              Gahumsa &amp; Qabxii Hojii Barsiisotaa (Sufficiency Scorecards)
            </h3>
            <p className="text-xs text-slate-500">
              Hojiin barsiisaa tokkoon tokkoon online galmaa&apos;e qabxii gahumsaa fi qulqullinaa (Integrity %) agarsiisa.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            Hojjettoota: {teacherScorecards.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2.5 pr-3">Barsiisaa / Hojjetaa</th>
                <th className="py-2.5 px-3">Gosa / Gahee</th>
                <th className="py-2.5 px-3 text-right">Hojii Hunda</th>
                <th className="py-2.5 px-3 text-right">Mirkaneeffame</th>
                <th className="py-2.5 px-3 text-right">Barattoota</th>
                <th className="py-2.5 px-3 text-right">Qabxii Gahumsaa</th>
                <th className="py-2.5 px-3 text-right">Integrity %</th>
                <th className="py-2.5 pl-3">Sadarkaa Gahumsaa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacherScorecards.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500">
                    Hojjettoonni galmaa&apos;an hin jiran.
                  </td>
                </tr>
              ) : (
                teacherScorecards.map((tc) => (
                  <tr key={tc.key} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-900">{tc.teacherName}</p>
                      <p className="text-[11px] text-slate-500">@{tc.teacherUsername}</p>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {tc.subject} · <span className="text-slate-500">{tc.roleTitle}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {tc.totalLogs}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                      {tc.verifiedLogs}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {tc.studentsReached}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                      {tc.totalPoints} pts
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      <span
                        className={`font-bold ${
                          tc.flaggedLogs > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {tc.integrityPct}%
                      </span>
                    </td>
                    <td className="py-2.5 pl-3">
                      <span
                        className={`text-xs font-semibold ${
                          tc.flaggedLogs > 0
                            ? 'text-rose-700'
                            : tc.totalPoints >= 80
                              ? 'text-emerald-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {tc.sufficiencyTier}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section C: Anti-Corruption Immutable SHA-256 Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-700" />
              Tarree Hojii &amp; Odiitii Farra-Corruption (SHA-256 Chain)
            </h3>
            <p className="text-xs text-slate-500">
              Jijjiiramni kamiyyuu duraa fi booda (Before &rarr; After) ragaa cryptogiraafikiin walitti hidhama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleVerifyChainClick}
              disabled={checkingChain}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {checkingChain ? 'Sakatta\'aa...' : 'Verify SHA-256 Chain'}
            </button>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Barsiisaa / hojii barbaadi..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'all' | 'pending' | 'verified' | 'flagged')
              }
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">Hunda</option>
              <option value="pending">Pending</option>
              <option value="verified">Mirkaneeffame ✓</option>
              <option value="flagged">Shakkii Corruption ⚠</option>
            </select>
          </div>
        </div>

        {chainResult && (
          <div
            className={`p-3 rounded-lg border text-xs font-medium flex items-center justify-between ${
              chainResult.intact
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <span>
              {chainResult.intact
                ? `Mirkanaa'eera ✓ — Galmeen ${chainResult.totalEntries} hunduu qulqulluu dha; harki namaa itti hin buune!`
                : `Akeekkachiisa! Galmeewwan ${chainResult.brokenIds.length} keessatti hanqinni hash argameera.`}
            </span>
          </div>
        )}

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
          {filteredLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Galmeen hojii walsimu hin argamne. Barsiisonni qabxii, amala, ykn barnoota online yoo galchan asitti mul&apos;ata.
            </div>
          ) : (
            filteredLogs.slice(0, 60).map((log) => (
              <div
                key={log.id}
                className={`p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                  log.verificationStatus === 'flagged' || log.corruptionFlag
                    ? 'bg-rose-50/60'
                    : 'bg-white'
                }`}
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{log.title}</span>
                    <span className="text-[11px] text-slate-500">
                      · {CATEGORY_LABELS[log.category] || log.category}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                      +{log.verificationStatus === 'flagged' ? 0 : log.pointsEarned} pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{log.description}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                    <span>
                      Barsiisaa: <strong className="text-slate-700">{log.teacherName}</strong>
                    </span>
                    <span>
                      Dura &rarr; Booda:{' '}
                      <strong className="text-slate-800">
                        {log.beforeSnapshot || '-'} &rarr; {log.afterSnapshot || '-'}
                      </strong>
                    </span>
                    <span>Hash: {log.entryHash.slice(0, 12)}…</span>
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                  {(log.corruptionFlag || log.corruptionReason) && (
                    <p className="text-xs font-semibold text-rose-700 flex items-center gap-1 pt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Shakkii Corruption: {log.corruptionReason || 'Jijjiirama hin eeyyamamne'}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {log.verificationStatus === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Mirkaneeffame ({log.verifiedBy || 'Admin'})
                    </span>
                  ) : log.verificationStatus === 'flagged' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                      <ShieldAlert className="w-4 h-4" /> Flagged ⚠
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-amber-700">Eegamaa (Pending)</span>
                  )}

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      {log.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => onVerifySufficientLog(log.id, 'verified')}
                          className="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-semibold hover:bg-emerald-100"
                        >
                          Mirkaneessi ✓
                        </button>
                      )}
                      {log.verificationStatus !== 'flagged' && (
                        <button
                          type="button"
                          onClick={() =>
                            onVerifySufficientLog(
                              log.id,
                              'flagged',
                              'Admin Odiitiin shakkii corruption irratti mure'
                            )
                          }
                          className="px-2.5 py-1 rounded border border-rose-300 bg-rose-50 text-rose-800 text-[11px] font-semibold hover:bg-rose-100"
                        >
                          Flag ⚠
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section D2: Recommended Early-Warning Student Support Radar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600" />
              Early-Warning Student Radar (Deeggarsa Barattootaa — Kanan Itti Dabale)
            </h3>
            <p className="text-xs text-slate-500">
              Barattoota qabxiin isaanii 50% gadi bu&apos;e, guyyaa baay&apos;ee hafan, ykn amala irratti gorsa barbaadan ofumaan adda baasa.
            </p>
          </div>
          <span className="text-xs font-semibold text-amber-700 tabular-nums">
            {atRiskStudents.length} barattoota xiyyeeffannoo barbaadan
          </span>
        </div>

        {atRiskStudents.length === 0 ? (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Barattoonni hundumtuu haala gaarii irra jiru; rakkooon ariifachiisaan hin argamne.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {atRiskStudents.map(({ student, reasons }) => (
              <div
                key={student.id}
                className="border border-amber-200 bg-amber-50/40 rounded-lg p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{student.fullName}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    NID: {student.nationalId} · Avg: {student.effectiveAverage100}%
                  </p>
                  <p className="text-[11px] font-medium text-amber-900 mt-1">
                    {reasons.join(' · ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectStudent(student.id)}
                  className="text-left text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  Profile &amp; Qabxii Barataa Bani &rarr;
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
