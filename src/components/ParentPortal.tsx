import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  MessageSquare,
  Activity,
  LogOut,
  RefreshCw,
  Send,
  X,
  KeyRound,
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
  AttendanceStatus,
  AuthUser,
  ChatMessage,
  ComputedStudent,
  ErrorReport,
  FunnyConfig,
  StudentStory,
  UserBalanceStatus,
} from '../types';

type ParentTab = 'overview' | 'certificate' | 'story' | 'attendance' | 'scores' | 'labirar' | 'funny' | 'chat' | 'password' | 'about';

interface ParentPortalProps {
  user: AuthUser;
  lang: string;
  onChangeLang: (code: string) => void;
  initialSettings: AppSettings;
  initialBalanceLocked?: boolean;
  initialBalanceStatus?: UserBalanceStatus;
  initialChild: ComputedStudent;
  totalStudents: number;
  teacherCount: number;
  todayDate: string;
  initialIsFollowingOnline: boolean;
  initialTodayStatus: AttendanceStatus | 'unmarked';
  initialAttendance: AttendanceRecord[];
  initialActivities: ActivityLogEntry[];
  initialReports: ErrorReport[];
  initialChats: ChatMessage[];
  initialStories?: StudentStory[];
  onLogout: () => void;
}

export const ParentPortal: React.FC<ParentPortalProps> = ({
  user,
  lang,
  onChangeLang,
  initialSettings,
  initialBalanceLocked = false,
  initialBalanceStatus,
  initialChild,
  totalStudents,
  teacherCount,
  todayDate: initialTodayDate,
  initialIsFollowingOnline,
  initialTodayStatus,
  initialAttendance,
  initialActivities,
  initialReports,
  initialChats,
  initialStories = [],
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<ParentTab>('overview');
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [balanceLocked, setBalanceLocked] = useState(initialBalanceLocked);
  const [balanceStatus, setBalanceStatus] = useState<UserBalanceStatus | undefined>(initialBalanceStatus);
  const [child, setChild] = useState<ComputedStudent>(initialChild);
  const [todayDate, setTodayDate] = useState(initialTodayDate);
  const [isFollowingOnline, setIsFollowingOnline] = useState(initialIsFollowingOnline);
  const [todayStatus, setTodayStatus] = useState<AttendanceStatus | 'unmarked'>(initialTodayStatus);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance);
  const [activities, setActivities] = useState<ActivityLogEntry[]>(initialActivities);
  const [reports, setReports] = useState<ErrorReport[]>(initialReports);
  const [chats, setChats] = useState<ChatMessage[]>(initialChats);
  const [stories, setStories] = useState<StudentStory[]>(initialStories);
  const [refreshing, setRefreshing] = useState(false);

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
        // offline fallback
      });
  }, []);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  const attendanceRate = useMemo(() => {
    if (attendance.length === 0) return 0;
    const attended = attendance.filter((a) => a.status !== 'absent').length;
    return Math.round((attended / attendance.length) * 100);
  }, [attendance]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await apiRequest<{
        settings: AppSettings;
        balanceLocked?: boolean;
        balanceStatus?: UserBalanceStatus;
        child: ComputedStudent;
        todayDate: string;
        isFollowingOnline: boolean;
        todayStatus: AttendanceStatus | 'unmarked';
        attendance: AttendanceRecord[];
        activities: ActivityLogEntry[];
        errorReports: ErrorReport[];
        chatMessages: ChatMessage[];
        stories?: StudentStory[];
      }>('/api/parent/portal');
      setSettings(data.settings);
      setBalanceLocked(Boolean(data.balanceLocked));
      setBalanceStatus(data.balanceStatus);
      setChild(data.child);
      setTodayDate(data.todayDate);
      setIsFollowingOnline(data.isFollowingOnline);
      setTodayStatus(data.todayStatus);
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

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() && !chatAudio) return;
    setSendingChat(true);
    try {
      const res = await apiRequest<{ message: ChatMessage }>('/api/parent/chat', {
        method: 'POST',
        body: JSON.stringify({
          text: chatText.trim(),
          audioDataUrl: chatAudio || undefined,
          audioDurationSec: chatAudioDur || undefined,
        }),
      });
      setChats((prev) => [...prev, res.message]);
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
      showNotice('error', 'Jechi darbii lamaan wal hin simu.');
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
      showNotice('success', 'Password kee milkaa\'inaan jijjiirameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Jijjiiruun hin milkoofne.');
    }
  };

  const customLangs = settings.customLanguages || [];
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key, customLangs);

  const navItems: { id: ParentTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: t('parentPortal'), icon: <Activity className="w-4 h-4" /> },
    { id: 'certificate', label: t('endCertificate'), icon: <Award className="w-4 h-4" /> },
    { id: 'story', label: t('studentStory'), icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'attendance', label: t('onlineAttendance'), icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'scores', label: 'Qabxii Barataa', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'labirar', label: t('labirar'), icon: <Library className="w-4 h-4" /> },
    { id: 'funny', label: t('funnyMenu'), icon: <Tv className="w-4 h-4" /> },
    { id: 'chat', label: t('chat'), icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'password', label: 'Password Jijjiiri', icon: <KeyRound className="w-4 h-4" /> },
    { id: 'about', label: t('aboutMenu'), icon: <Info className="w-4 h-4" /> },
  ];

  const todayStatusLabel =
    todayStatus === 'online'
      ? 'Har\'a Online Hordofaa Jira'
      : todayStatus === 'present'
        ? 'Har\'a Kutaa Keessatti Argameera'
        : todayStatus === 'late'
          ? 'Har\'a Barfaateera'
          : todayStatus === 'absent'
            ? 'Har\'a Hordofaa Hin Jiru (Hafeera)'
            : 'Har\'a Hordoffiin Online Hin Mirkanoofne';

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
                {user.username} · {child.nationalId}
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
            <div className="text-xs font-medium text-slate-900 truncate">Barataa: {child.fullName}</div>
            <div className="text-xs text-slate-500">
              Barattoota {totalStudents} · Barsiisota {teacherCount}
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
              {settings.schoolName} / {settings.subjectName} / Barataa: {child.fullName}
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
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
            (activeTab === 'overview' ||
              activeTab === 'certificate' ||
              activeTab === 'attendance' ||
              activeTab === 'scores' ||
              activeTab === 'chat') && (
              <BalanceGateCard
                settings={settings}
                balanceStatus={balanceStatus}
                onUnlocked={handleRefresh}
              />
            )}

          {/* ---------------- OVERVIEW: WHAT THE CHILD IS DOING ---------------- */}
          {activeTab === 'overview' && !balanceLocked && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    Haala Hordoffii Online Har&apos;aa ({todayDate})
                  </div>
                  <h2
                    className={`font-display text-xl font-bold mt-1 ${
                      isFollowingOnline ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {todayStatusLabel}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {child.lastOnlineAt
                      ? `Yeroo dhumaaf online kan ture: ${new Date(child.lastOnlineAt).toLocaleString()}`
                      : 'Har\'a hanga ammaatti online hin seenne.'}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">National ID</div>
                  <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
                    {child.nationalId}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Hirmaannaa Waliigalaa: <strong className="font-mono-nums text-slate-800">{attendanceRate}%</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Ida&apos;ama Qabxii</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {child.total} <span className="text-sm font-normal text-slate-400">/ {child.maxTotal}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{child.percentage}% · {child.letterGrade}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Ramaddii Qabxii</div>
                  <div
                    className={`font-display text-lg font-bold mt-1 ${
                      child.isHighPlus ? 'text-emerald-700' : child.isMidPlus ? 'text-sky-700' : 'text-red-600'
                    }`}
                  >
                    {child.categoryLabel}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{child.statusLabel}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Hirmaannaa (Attendance)</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {attendanceRate}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Galmee guyyoota {attendance.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Komii Dhiyaate</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {reports.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Sirreeffama qabxii</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Barataan Maal Hojjechaa Jira? (Sochii &amp; Gabaasa Barsiisaa)
                  </h3>
                  {activities.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6">
                      Sochiin barsiisaan galmaa&apos;e ammaaf hin jiru.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {activities.map((act) => (
                        <div key={act.id} className="py-3.5 space-y-1">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="font-semibold text-slate-800">
                              {act.authorName} · {act.category}
                            </span>
                            <span>{new Date(act.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-sm text-slate-700">{act.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Hirmaannaa Guyyoota Dhihoo
                  </h3>
                  {attendance.length === 0 ? (
                    <p className="text-xs text-slate-500">Galmeen hin jiru.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {attendance.slice(0, 7).map((a) => (
                        <div key={a.id} className="py-2.5 flex items-center justify-between">
                          <span className="font-mono-nums text-slate-700">{a.date}</span>
                          <span
                            className={`font-semibold ${
                              a.status === 'online'
                                ? 'text-emerald-700'
                                : a.status === 'present'
                                  ? 'text-sky-700'
                                  : a.status === 'late'
                                    ? 'text-amber-600'
                                    : 'text-red-600'
                            }`}
                          >
                            {a.status === 'online' && 'Online Hordofaa Jira'}
                            {a.status === 'present' && 'Argamera'}
                            {a.status === 'late' && 'Barfaateera'}
                            {a.status === 'absent' && 'Hafeera'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ---------------- CERTIFICATE ---------------- */}
          {activeTab === 'certificate' && !balanceLocked && (
            <CertificateView
              student={child}
              settings={settings}
              attendance={attendance}
              stories={stories}
              lang={lang}
              totalStudents={totalStudents}
              editable={false}
            />
          )}

          {/* ---------------- STUDENT STORY ---------------- */}
          {activeTab === 'story' && (
            <StudentStoryView
              stories={stories}
              students={[child]}
              settings={settings}
              isAdmin={false}
              canWrite={false}
              defaultNationalId={child.nationalId}
            />
          )}

          {/* ---------------- LABIRAR ---------------- */}
          {activeTab === 'labirar' && <LibraryView isAdmin={false} />}

          {/* ---------------- FUNNY HUB ---------------- */}
          {activeTab === 'funny' && <FunnyHubView funnyConfig={funnyConfig} isAdmin={false} />}

          {/* ---------------- ATTENDANCE ---------------- */}
          {activeTab === 'attendance' && !balanceLocked && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Hirmaannaa fi Hordoffii Online ({child.fullName})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Barataan online barnoota hordofaa jiraachuu ykn hafuu isaa guyyaa guyyaan ilaali.
                  </p>
                </div>
                <div className="text-xs font-semibold text-emerald-700">
                  Hirmaannaa: {attendanceRate}%
                </div>
              </div>

              {attendance.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Galmeen hirmaannaa ammaaf hin jiru.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-6">Guyyaa</th>
                      <th className="py-3 px-4">Haala Hordoffii</th>
                      <th className="py-3 px-4">Kan Galmeesse</th>
                      <th className="py-3 px-6">Yaada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {attendance.map((a) => (
                      <tr key={a.id}>
                        <td className="py-3 px-6 font-mono-nums text-xs text-slate-700">{a.date}</td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          {a.status === 'online' && <span className="text-emerald-700">Online Hordofaa Jira</span>}
                          {a.status === 'present' && <span className="text-sky-700">Argamera</span>}
                          {a.status === 'late' && <span className="text-amber-600">Barfaateera</span>}
                          {a.status === 'absent' && <span className="text-red-600">Hafeera</span>}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{a.markedBy}</td>
                        <td className="py-3 px-6 text-xs text-slate-600">{a.note || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ---------------- SCORES ---------------- */}
          {activeTab === 'scores' && !balanceLocked && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Qabxii Barataa ({child.fullName} · {child.nationalId})
                  </h2>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Barsiisaa: {settings.teacherName || '-'} · {settings.subjectName} · {child.categoryLabel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => exportSingleStudentScoreExcel(child, settings, lang)}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Qabxii Download (Excel)</span>
                </button>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Gosa Qormaataa</th>
                    <th className="py-3 px-4 text-right">Qabxii Argame</th>
                    <th className="py-3 px-4 text-right">Qabxii Ol&apos;aanaa</th>
                    <th className="py-3 px-6 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {settings.columns.map((col) => {
                    const val = Number(child.scores[col.id]) || 0;
                    const pct = col.maxScore > 0 ? Math.round((val / col.maxScore) * 100) : 0;
                    return (
                      <tr key={col.id}>
                        <td className="py-3.5 px-6 font-medium text-slate-900">{col.name}</td>
                        <td className="py-3.5 px-4 text-right font-mono-nums font-bold text-slate-900">{val}</td>
                        <td className="py-3.5 px-4 text-right font-mono-nums text-slate-500">/{col.maxScore}</td>
                        <td className="py-3.5 px-6 text-right font-mono-nums text-slate-600">{pct}%</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-semibold">
                    <td className="py-3.5 px-6 text-slate-900">Ida&apos;ama Waliigalaa</td>
                    <td className="py-3.5 px-4 text-right font-mono-nums text-slate-900">{child.total}</td>
                    <td className="py-3.5 px-4 text-right font-mono-nums text-slate-600">/{child.maxTotal}</td>
                    <td className="py-3.5 px-6 text-right font-mono-nums text-slate-900">{child.percentage}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* ---------------- CHAT ---------------- */}
          {activeTab === 'chat' && !balanceLocked && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[520px]">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Chatti Barsiisaa &amp; Bulchaa Waliin
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Haala barataa keetii irratti barsiisaa yookaan bulchaa waliin kallattiin haasa&apos;i.
                </p>
              </div>

              <div className="flex-1 p-6 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/50">
                {chats.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-500">
                    Ergaan ammaaf hin jiru.
                  </div>
                ) : (
                  chats.map((msg) => {
                    const isMe = msg.senderRole === 'parent';
                    const isBroadcast = msg.studentId === 'all';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-xs text-slate-500 mb-1">
                          {msg.senderName}
                          {isBroadcast ? ' · Beeksisa Waliinii' : ''} ·{' '}
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div
                          className={`max-w-md px-4 py-2.5 rounded-xl text-sm ${
                            isMe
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
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendChat} className="p-4 border-t border-slate-200 bg-white space-y-2.5">
                <VoiceRecorderControl
                  compact
                  onRecorded={(url, dur) => {
                    setChatAudio(url);
                    setChatAudioDur(dur);
                  }}
                />
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Barsiisaaf ykn Bulchaaf ergaa barreessi..."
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
            </div>
          )}

          {/* ---------------- PASSWORD ---------------- */}
          {activeTab === 'password' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md">
              <h2 className="font-display text-base font-bold text-slate-900">
                Jecha Darbii (Password) Maatii Jijjiiri
              </h2>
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
