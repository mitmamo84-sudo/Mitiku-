import React, { useState } from 'react';
import {
  BookOpen,
  FileSpreadsheet,
  AlertCircle,
  MessageSquare,
  UserCheck,
  LogOut,
  Send,
  RefreshCw,
  X,
  Lock,
  CalendarCheck,
  CheckCircle2,
  Award,
  Download,
  BookOpenCheck,
  Library,
  Tv,
  Info,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import { exportSingleStudentScoreExcel } from '../utils/excelExport';
import { translate } from '../utils/i18n';
import { CertificateView } from './CertificateView';
import { StudentStoryView } from './StudentStoryView';
import { LibraryView } from './LibraryView';
import { LanguageSidebarControl } from './LanguageSidebarControl';
import { PWAInstallButton } from './PWAInstallButton';
import { VoiceRecorderControl } from './VoiceRecorderControl';
import { FunnyHubView } from './WorkspaceHubViews';
import { AppAboutView } from './AppGuideAndUpdateViews';
import { BalanceGateCard } from './BalanceGateCard';
import type {
  ActivityLogEntry,
  AppSettings,
  AttendanceRecord,
  AuthUser,
  ChatMessage,
  ComputedStudent,
  ErrorReport,
  FunnyConfig,
  StudentStory,
  UserBalanceStatus,
} from '../types';

type StudentTab = 'scores' | 'certificate' | 'story' | 'attendance' | 'labirar' | 'funny' | 'report' | 'chat' | 'profile' | 'about';

interface StudentPortalProps {
  user: AuthUser;
  lang: string;
  onChangeLang: (code: string) => void;
  initialSettings: AppSettings;
  initialScoresLocked: boolean;
  initialBalanceLocked?: boolean;
  initialBalanceStatus?: UserBalanceStatus;
  initialStudent: ComputedStudent;
  totalStudents: number;
  classAverage: number;
  initialAttendance: AttendanceRecord[];
  initialActivities: ActivityLogEntry[];
  initialReports: ErrorReport[];
  initialChats: ChatMessage[];
  initialStories?: StudentStory[];
  onLogout: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  user,
  lang,
  onChangeLang,
  initialSettings,
  initialScoresLocked,
  initialBalanceLocked = false,
  initialBalanceStatus,
  initialStudent,
  totalStudents: initialTotalStudents,
  classAverage: initialClassAverage,
  initialAttendance,
  initialActivities,
  initialReports,
  initialChats,
  initialStories = [],
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<StudentTab>('scores');
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [scoresLocked, setScoresLocked] = useState(initialScoresLocked);
  const [balanceLocked, setBalanceLocked] = useState(initialBalanceLocked);
  const [balanceStatus, setBalanceStatus] = useState<UserBalanceStatus | undefined>(initialBalanceStatus);
  const [verifiedNationalId, setVerifiedNationalId] = useState('');
  const [nidInput, setNidInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const [student, setStudent] = useState<ComputedStudent>(initialStudent);
  const [totalStudents, setTotalStudents] = useState(initialTotalStudents);
  const [classAverage, setClassAverage] = useState(initialClassAverage);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance);
  const [activities, setActivities] = useState<ActivityLogEntry[]>(initialActivities);
  const [reports, setReports] = useState<ErrorReport[]>(initialReports);
  const [chats, setChats] = useState<ChatMessage[]>(initialChats);
  const [stories, setStories] = useState<StudentStory[]>(initialStories);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  // Error Report Form State
  const [reportColId, setReportColId] = useState(settings.columns[0]?.id || '');
  const [expectedScore, setExpectedScore] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  // Chat State
  const [chatText, setChatText] = useState('');
  const [chatAudio, setChatAudio] = useState('');
  const [chatAudioDur, setChatAudioDur] = useState(0);
  const [sendingChat, setSendingChat] = useState(false);
  const [funnyConfig, setFunnyConfig] = useState<FunnyConfig | undefined>(initialSettings.funnyConfig);

  React.useEffect(() => {
    void apiRequest<{ funnyConfig?: FunnyConfig }>('/api/public/funny')
      .then((res) => {
        if (res.funnyConfig) setFunnyConfig(res.funnyConfig);
      })
      .catch(() => {
        // offline fallback uses initialSettings.funnyConfig
      });
  }, []);

  // Password Change State
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  // Online Attendance Form State
  const [attFormDate, setAttFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attFormStatus, setAttFormStatus] = useState<'online' | 'present' | 'late' | 'absent'>('online');
  const [attFormNote, setAttFormNote] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);
  const isCheckedInToday = student.onlineCheckInDate === todayStr;

  const handleUnlockScores = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlocking(true);
    try {
      const res = await apiRequest<{
        unlocked: boolean;
        student: ComputedStudent;
        totalStudents: number;
        classAverage: number;
        stories?: StudentStory[];
      }>('/api/student/unlock-scores', {
        method: 'POST',
        body: JSON.stringify({ nationalId: nidInput.trim() }),
      });
      setStudent(res.student);
      setTotalStudents(res.totalStudents);
      setClassAverage(res.classAverage);
      if (res.stories) setStories(res.stories);
      setVerifiedNationalId(nidInput.trim());
      setScoresLocked(false);
      showNotice('success', 'National ID mirkanaa\'eera. Qabxiin kee banameera.');
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : 'National ID sirrii miti.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleOnlineCheckIn = async (customPayload?: {
    date?: string;
    status?: 'online' | 'present' | 'late' | 'absent';
    note?: string;
  }) => {
    setCheckingIn(true);
    try {
      const res = await apiRequest<{
        lastOnlineAt: string;
        onlineCheckInDate: string;
        attendance: AttendanceRecord[];
      }>('/api/student/online-checkin', {
        method: 'POST',
        body: JSON.stringify(customPayload || {}),
      });
      setStudent((prev) => ({
        ...prev,
        lastOnlineAt: res.lastOnlineAt,
        onlineCheckInDate: res.onlineCheckInDate,
      }));
      setAttendance(res.attendance);
      if (customPayload?.note) setAttFormNote('');
      showNotice('success', 'Hordoffiin online har\'aa mirkanaa\'eera (Maatii keetiifis ni mul\'ata).');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Mirkaneeffachuun hin milkoofne.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await apiRequest<{
        settings: AppSettings;
        scoresLocked: boolean;
        balanceLocked?: boolean;
        balanceStatus?: UserBalanceStatus;
        student: ComputedStudent;
        totalStudents: number;
        classAverage: number;
        attendance: AttendanceRecord[];
        activities: ActivityLogEntry[];
        errorReports: ErrorReport[];
        chatMessages: ChatMessage[];
        stories?: StudentStory[];
      }>('/api/student/portal', {
        headers: verifiedNationalId ? { 'x-national-id': verifiedNationalId } : {},
      });
      setSettings(data.settings);
      setScoresLocked(data.scoresLocked);
      setBalanceLocked(Boolean(data.balanceLocked));
      setBalanceStatus(data.balanceStatus);
      setStudent(data.student);
      setTotalStudents(data.totalStudents);
      setClassAverage(data.classAverage);
      setAttendance(data.attendance);
      setActivities(data.activities);
      setReports(data.errorReports);
      setChats(data.chatMessages);
      if (data.stories) setStories(data.stories);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haaromsuun hin milkoofne.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportMsg.trim()) return;
    setSubmittingReport(true);
    try {
      const res = await apiRequest<{ report: ErrorReport }>('/api/student/error-reports', {
        method: 'POST',
        body: JSON.stringify({
          columnId: reportColId,
          expectedScore: expectedScore === '' ? undefined : Number(expectedScore),
          message: reportMsg.trim(),
        }),
      });
      setReports((prev) => [res.report, ...prev]);
      setExpectedScore('');
      setReportMsg('');
      showNotice('success', 'Komiin kee Bulchaaf ergameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Erguun hin milkoofne.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() && !chatAudio) return;
    setSendingChat(true);
    try {
      const res = await apiRequest<{
        message: ChatMessage;
        flaggedBad?: boolean;
        autoStory?: StudentStory;
      }>('/api/student/chat', {
        method: 'POST',
        body: JSON.stringify({
          text: chatText.trim(),
          audioDataUrl: chatAudio || undefined,
          audioDurationSec: chatAudioDur || undefined,
        }),
      });
      setChats((prev) => [...prev, res.message]);
      if (res.autoStory) {
        setStories((prev) => [res.autoStory!, ...prev]);
        showNotice(
          'error',
          'Hubachiisa: Ergaan chatti kee jecha hin malle waan qabuuf ofumaan The end Certificate kee jalatti (Hubachiisa) galmaa\'eera!'
        );
      }
      setChatText('');
      setChatAudio('');
      setChatAudioDur(0);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Ergaan hin deemne.');
    } finally {
      setSendingChat(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      showNotice('error', 'Jechi darbii haaraan lamaan wal hin simu.');
      return;
    }
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      showNotice('success', 'Jechi darbii kee milkaa\'inaan jijjiirameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Jijjiiruun hin milkoofne.');
    }
  };

  const customLangs = settings.customLanguages || [];
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key, customLangs);

  const navItems: { id: StudentTab; label: string; icon: React.ReactNode }[] = [
    { id: 'scores', label: t('myScores'), icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'certificate', label: t('endCertificate'), icon: <Award className="w-4 h-4" /> },
    { id: 'story', label: t('studentStory'), icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'attendance', label: t('onlineAttendance'), icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'labirar', label: t('labirar'), icon: <Library className="w-4 h-4" /> },
    { id: 'funny', label: t('funnyMenu'), icon: <Tv className="w-4 h-4" /> },
    { id: 'report', label: t('reportError'), icon: <AlertCircle className="w-4 h-4" /> },
    { id: 'chat', label: t('chat'), icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'profile', label: t('statusProfile'), icon: <UserCheck className="w-4 h-4" /> },
    { id: 'about', label: t('aboutMenu'), icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <aside className="no-print w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between lg:block">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-slate-900 truncate">
                Winner Country
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold truncate">
                By Mitiku Mamo
              </div>
              <div className="text-xs text-slate-500 truncate">
                {student.studentCode} · {user.username}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="lg:hidden px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
          >
            {t('logout')}
          </button>
        </div>

        <nav className="p-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto">
          <LanguageSidebarControl
            lang={lang}
            onChangeLang={onChangeLang}
            customLanguages={customLangs}
          />
          <div className="p-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-900 truncate">{student.fullName}</div>
            <div className="text-xs text-slate-500 truncate">
              {settings.subjectName} · {settings.gradeLevel}
            </div>
            <PWAInstallButton compact lang={lang} />
            <button
              onClick={onLogout}
              className="w-full py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              {settings.schoolName} / {settings.subjectName} / {student.fullName}
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => handleOnlineCheckIn()}
              disabled={checkingIn}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isCheckedInToday
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isCheckedInToday ? 'Online Hordofaa Jirta' : 'Hordoffii Online Mirkanneessi'}</span>
            </button>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Haaromsi</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {notice && (
          <div
            className={`mx-6 mt-4 px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
          {balanceLocked &&
            (activeTab === 'scores' ||
              activeTab === 'certificate' ||
              activeTab === 'attendance' ||
              activeTab === 'report' ||
              activeTab === 'chat') && (
              <BalanceGateCard
                settings={settings}
                balanceStatus={balanceStatus}
                onUnlocked={handleRefresh}
              />
            )}

          {/* ---------------- MY SCORES (NATIONAL ID GATED) ---------------- */}
          {activeTab === 'scores' && !balanceLocked && (
            <>
              {scoresLocked ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-lg mx-auto my-8 space-y-5">
                  <div className="flex items-center gap-3 text-emerald-700">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-emerald-700">Mirkaneessa Eenyummaa</div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Qabxii Ilaaluuf National ID Galchi
                      </h2>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Nageenya qabxii keetiif jecha, maaloo Lakk. National ID kee kan mana barumsaa biratti galmaa&apos;e galchuun qabxii kee bani.
                  </p>
                  <form onSubmit={handleUnlockScores} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Lakk. National ID
                      </label>
                      <input
                        type="text"
                        value={nidInput}
                        onChange={(e) => setNidInput(e.target.value)}
                        placeholder="Fkn: ET-104201 ykn NID-1001"
                        className="w-full px-3.5 py-2.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        required
                      />
                    </div>
                    {unlockError && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {unlockError}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={unlocking}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      {unlocking ? 'Mirkaneeffamaa jira...' : 'Qabxii Koo Bani'}
                    </button>
                  </form>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="text-xs text-slate-500">Ida&apos;ama Qabxii Koo</div>
                      <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                        {student.total} <span className="text-sm font-normal text-slate-400">/ {student.maxTotal}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Giddugaleessi kutaa: {classAverage}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="text-xs text-slate-500">Dhibbeentaa &amp; Qabxii</div>
                      <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                        {student.percentage}% · {student.letterGrade}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">National ID: {student.nationalId}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="text-xs text-slate-500">Ramaddii fi Haala</div>
                      <div
                        className={`font-display text-lg font-bold mt-1 ${
                          student.isHighPlus
                            ? 'text-emerald-700'
                            : student.isMidPlus
                              ? 'text-sky-700'
                              : 'text-red-600'
                        }`}
                      >
                        {student.categoryLabel}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{student.statusLabel}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="text-xs text-slate-500">Sadarkaa Kutaa</div>
                      <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                        {settings.showRankToStudents && student.rank > 0
                          ? `#${student.rank}`
                          : 'Dhoksaadha'}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Barattoota {totalStudents} keessaa
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Tarree Qabxii Koo ({settings.subjectName})
                        </h2>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Barsiisaa: {settings.teacherName || '-'} · Guyyaa: {settings.reportDate || todayStr}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => exportSingleStudentScoreExcel(student, settings, lang)}
                          className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Qabxii Koo Download (Excel)</span>
                        </button>
                        {settings.allowErrorReports && (
                          <button
                            onClick={() => setActiveTab('report')}
                            className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                          >
                            Dogongora yoo arge komii ergi →
                          </button>
                        )}
                      </div>
                    </div>

                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-6">Gosa Qormaataa</th>
                          <th className="py-3 px-4 text-right">Qabxii Kee</th>
                          <th className="py-3 px-4 text-right">Qabxii Ol&apos;aanaa</th>
                          <th className="py-3 px-4 text-right">%</th>
                          <th className="py-3 px-6 text-right">Komii</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {settings.columns.map((col) => {
                          const val = Number(student.scores[col.id]) || 0;
                          const pct = col.maxScore > 0 ? Math.round((val / col.maxScore) * 100) : 0;
                          return (
                            <tr key={col.id}>
                              <td className="py-3.5 px-6 font-medium text-slate-900">{col.name}</td>
                              <td className="py-3.5 px-4 text-right font-mono-nums font-bold text-slate-900">
                                {val}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono-nums text-slate-500">
                                /{col.maxScore}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono-nums text-slate-600">
                                {pct}%
                              </td>
                              <td className="py-3.5 px-6 text-right">
                                {settings.allowErrorReports && (
                                  <button
                                    onClick={() => {
                                      setReportColId(col.id);
                                      setActiveTab('report');
                                    }}
                                    className="text-xs font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
                                  >
                                    Dogongora gabaasi
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 font-semibold">
                          <td className="py-3.5 px-6 text-slate-900">Ida&apos;ama Waliigalaa</td>
                          <td className="py-3.5 px-4 text-right font-mono-nums text-slate-900">{student.total}</td>
                          <td className="py-3.5 px-4 text-right font-mono-nums text-slate-600">/{student.maxTotal}</td>
                          <td className="py-3.5 px-4 text-right font-mono-nums text-slate-900">{student.percentage}%</td>
                          <td className="py-3.5 px-6 text-right text-xs text-slate-500">{student.categoryLabel}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}

          {/* ---------------- MY CERTIFICATE (NATIONAL ID GATED) ---------------- */}
          {activeTab === 'certificate' && !balanceLocked && (
            <>
              {scoresLocked ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-lg mx-auto my-8 space-y-5">
                  <div className="flex items-center gap-3 text-emerald-700">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-emerald-700">Mirkaneessa National ID</div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Certificate Ilaaluuf National ID Galchi
                      </h2>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Certificate fi kaardii qabxii kee guutuu ilaaluuf Lakk. National ID kee galchi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scores')}
                    className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    National ID Galchiitii Bani
                  </button>
                </div>
              ) : (
                <CertificateView
                  student={student}
                  settings={settings}
                  attendance={attendance}
                  stories={stories}
                  lang={lang}
                  totalStudents={totalStudents}
                  editable={false}
                />
              )}
            </>
          )}

          {/* ---------------- STUDENT STORY (NATIONAL ID LOOKUP) ---------------- */}
          {activeTab === 'story' && (
            <StudentStoryView
              stories={stories}
              students={[student]}
              settings={settings}
              isAdmin={false}
              canWrite={false}
              defaultNationalId={student.nationalId}
            />
          )}

          {/* ---------------- LABIRAR (PUBLIC & STUDENT DIGITAL LIBRARY) ---------------- */}
          {activeTab === 'labirar' && <LibraryView isAdmin={false} />}

          {/* ---------------- FUNNY HUB ---------------- */}
          {activeTab === 'funny' && <FunnyHubView funnyConfig={funnyConfig} isAdmin={false} />}

          {/* ---------------- ATTENDANCE & ACTIVITY ---------------- */}
          {activeTab === 'attendance' && !balanceLocked && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleOnlineCheckIn({
                      date: attFormDate,
                      status: attFormStatus,
                      note: attFormNote.trim(),
                    });
                  }}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Foormii Hirmaannaa Online Guuti (Online Attendance)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hirmaannaa kee online asitti guutii ergi; barsiisaa fi maatii keetiif kallattiin mul&apos;ata.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Guyyaa</label>
                      <input
                        type="date"
                        value={attFormDate}
                        onChange={(e) => setAttFormDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Haala Hordoffii</label>
                      <select
                        value={attFormStatus}
                        onChange={(e) => setAttFormStatus(e.target.value as typeof attFormStatus)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="online">Online Hordofaa Jira</option>
                        <option value="present">Kutaa Keessatti Argameera</option>
                        <option value="late">Barfaadheen Seene</option>
                        <option value="absent">Sababaan Hafee Jira</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Yaada ykn Ibsa Barnootaa (Filannoo)
                    </label>
                    <input
                      type="text"
                      value={attFormNote}
                      onChange={(e) => setAttFormNote(e.target.value)}
                      placeholder="Fkn: Barnoota har'aa sirriitti hordofaa jira..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={checkingIn}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {checkingIn ? 'Galmaa\'aa jira...' : 'Hirmaannaa Online Guutii Ergi'}
                  </button>
                </form>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Galmee Hirmaannaa Koo (Attendance)
                    </h2>
                    <span className="text-xs text-slate-500">
                      Guutuu: {attendance.length} guyyoota
                    </span>
                  </div>
                  {attendance.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Galmeen hirmaannaa ammaaf hin jiru.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-5">Guyyaa</th>
                          <th className="py-3 px-4">Haala</th>
                          <th className="py-3 px-5">Yaada</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {attendance.map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 px-5 font-mono-nums text-xs text-slate-700">{a.date}</td>
                            <td className="py-3 px-4 text-xs font-semibold">
                              {a.status === 'online' && <span className="text-emerald-700">Online Hordofaa Jira</span>}
                              {a.status === 'present' && <span className="text-sky-700">Argamera</span>}
                              {a.status === 'late' && <span className="text-amber-600">Barfaateera</span>}
                              {a.status === 'absent' && <span className="text-red-600">Hafeera</span>}
                            </td>
                            <td className="py-3 px-5 text-xs text-slate-600">{a.note || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Yaada fi Sochii Barsiisaa ({activities.length})
                </h3>
                {activities.length === 0 ? (
                  <p className="text-xs text-slate-500">Yaadni barsiisaa hin jiru.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activities.map((act) => (
                      <div key={act.id} className="py-3 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <strong className="text-slate-800">{act.authorName}</strong>
                          <span>{new Date(act.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-slate-700">{act.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- REPORT ERROR ---------------- */}
          {activeTab === 'report' && !balanceLocked && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSubmitReport}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Dogongora Qabxii Kennadhu (Gabaasi)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Yoo qabxiin kee sirriitti hin galmoofne ykn dogongorri jiraate Bulchaaf asitti ergi.
                  </p>
                </div>

                {!settings.allowErrorReports ? (
                  <div className="p-4 bg-slate-50 rounded-lg text-xs text-slate-600">
                    Komii erguun yeroof Bulchaan cufameera.
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Gosa Qormaataa Filadhu
                      </label>
                      <select
                        value={reportColId}
                        onChange={(e) => setReportColId(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {settings.columns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {!scoresLocked ? `(Ammaa: ${student.scores[c.id] ?? 0} / ${c.maxScore})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Qabxii Sirrii Ta&apos;uu Qaba Jettu (Filannoo)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={expectedScore}
                        onChange={(e) => setExpectedScore(e.target.value)}
                        placeholder="Fkn: 8"
                        className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ibsa Dogongoraa *
                      </label>
                      <textarea
                        rows={4}
                        value={reportMsg}
                        onChange={(e) => setReportMsg(e.target.value)}
                        placeholder="Maaltu dogongorame?"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReport}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {submittingReport ? 'Ergaa jira...' : 'Komii Ergi'}
                    </button>
                  </>
                )}
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Komiiwwan Ani Erge ({reports.length})
                </h3>

                {reports.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    Hanga ammaatti komii hin ergine.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {reports.map((r) => (
                      <div key={r.id} className="py-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            {r.columnName}
                            {r.expectedScore !== undefined && ` · Yaadame: ${r.expectedScore}`}
                          </span>
                          <span
                            className={`font-semibold ${
                              r.status === 'resolved'
                                ? 'text-emerald-700'
                                : r.status === 'rejected'
                                  ? 'text-red-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {r.status === 'pending' && 'Eegaa jira'}
                            {r.status === 'resolved' && 'Sirreeffameera'}
                            {r.status === 'rejected' && 'Hin fudhatamne'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700">{r.message}</p>
                        {r.adminReply && (
                          <div className="text-xs bg-slate-50 p-2.5 rounded-lg text-slate-700">
                            <strong>Deebii Bulchaa: </strong>
                            {r.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- CHAT ---------------- */}
          {activeTab === 'chat' && !balanceLocked && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[520px]">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Chatti &amp; Beeksisa Bulchaa
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Beeksisa kutaa fi marii kallattii Barsiisaa / Bulchaa waliin.
                </p>
              </div>

              <div className="flex-1 p-6 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/50">
                {chats.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-500">
                    Ergaan ammaaf hin jiru.
                  </div>
                ) : (
                  chats.map((msg) => {
                    const isMe = msg.senderRole === 'student';
                    const isBroadcast = msg.studentId === 'all';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-xs text-slate-500 mb-1">
                          {msg.senderName}
                          {isBroadcast ? ' · Beeksisa Waliinii' : ''} ·{' '}
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        <div
                          className={`max-w-md px-4 py-2.5 rounded-xl text-sm ${
                            msg.flaggedBad
                              ? 'bg-red-700 text-white'
                              : isMe
                                ? 'bg-emerald-700 text-white'
                                : isBroadcast
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          {msg.text && <div>{msg.text}</div>}
                          {msg.audioDataUrl && (
                            <div className="mt-1.5">
                              <audio src={msg.audioDataUrl} controls className="h-8 max-w-full" />
                            </div>
                          )}
                          {msg.flaggedBad && (
                            <div className="mt-1.5 pt-1 border-t border-red-400/50 text-xs font-medium text-red-100">
                              ⚠ Auto-Recorded to Certificate (Hubachiisa)
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {settings.allowStudentChat ? (
                <form onSubmit={handleSendChat} className="p-4 border-t border-slate-200 bg-white space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <VoiceRecorderControl
                      compact
                      onRecorded={(url, dur) => {
                        setChatAudio(url);
                        setChatAudioDur(dur);
                      }}
                    />
                    <span className="text-[11px] text-slate-400">
                      Ergaan text fi sagalee All History keessatti kuufama.
                    </span>
                  </div>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Bulchaaf ergaa barreessi..."
                      className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="submit"
                      disabled={sendingChat || (!chatText.trim() && !chatAudio)}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ergi</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 border-t border-slate-200 text-xs text-slate-500 text-center">
                  Chattiin yeroof Bulchaan cufameera.
                </div>
              )}
            </div>
          )}

          {/* ---------------- PROFILE & STATUS ---------------- */}
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Odeeffannoo fi Status Barataa
                </h2>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Maqaa Guutuu</span>
                    <span className="font-medium text-slate-900">{student.fullName}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Koodii Barataa</span>
                    <span className="font-mono-nums text-slate-900">{student.studentCode}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Username Seensaa</span>
                    <span className="font-mono-nums text-slate-900">{student.username}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Username Maatii</span>
                    <span className="font-mono-nums text-slate-900">{student.parentUsername}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Mana Barumsaa</span>
                    <span className="text-slate-900">{settings.schoolName}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-500">Gosa Barumsaa</span>
                    <span className="text-slate-900">{settings.subjectName}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Jecha Darbii (Password) Jijjiiri
                </h3>
                {!settings.allowStudentPasswordChange ? (
                  <p className="text-xs text-slate-500 mt-2">
                    Jijjiirraan jecha darbii yeroof Bulchaan cufameera.
                  </p>
                ) : (
                  <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Password Ammaa
                      </label>
                      <input
                        type="password"
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Password Haaraa
                      </label>
                      <input
                        type="password"
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="Yoo xiqqaate qubee 6"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Password Haaraa Mirkanneessi
                      </label>
                      <input
                        type="password"
                        value={confirmPass}
                        onChange={(e) => setConfirmPass(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Password Jijjiiri
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ---------------- ABOUT (HISTORY, OWNER & FULL GUIDE) ---------------- */}
          {activeTab === 'about' && (
            <AppAboutView
              settings={settings}
              lang={lang}
              onNavigateTab={(tab) => {
                if (tab === 'certificates') setActiveTab('certificate');
                else if (tab === 'stories') setActiveTab('story');
                else if (tab === 'gradebook' || tab === 'scores') setActiveTab('scores');
                else if (tab === 'reports') setActiveTab('report');
                else if (tab === 'attendance' || tab === 'labirar' || tab === 'funny' || tab === 'chat') {
                  setActiveTab(tab);
                }
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
};
