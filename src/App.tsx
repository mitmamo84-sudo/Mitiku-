import { useEffect, useRef, useState } from 'react';
import { AuthView } from './components/AuthView';
import { AdminWorkspace } from './components/AdminWorkspace';
import { StudentPortal } from './components/StudentPortal';
import { ParentPortal } from './components/ParentPortal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { apiRequest, getAuthToken, setAuthToken } from './utils/api';
import {
  flushOfflineQueue,
  getOfflineQueue,
  loadBootstrapCache,
  loadOfflineAdminCache,
  loadOfflineAdminCacheAsync,
  saveBootstrapCache,
} from './utils/pwa';
import type {
  ActivityLogEntry,
  AppEnterAlert,
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  ChatMessage,
  ComputedStudent,
  ErrorReport,
  LibraryItem,
  LoginSecurityState,
  NeteNoteItem,
  PaymentRecord,
  PaymentServiceKey,
  ProtocolLogEntry,
  RecordEventItem,
  StudentRecord,
  StudentRegistrationRecord,
  StudentStory,
  SufficientWorkLog,
  TeacherConductRecord,
  TeacherRecord,
  UserBalanceStatus,
} from './types';

interface AdminPayload {
  settings: AppSettings;
  teachers: TeacherRecord[];
  students: StudentRecord[];
  attendance: AttendanceRecord[];
  activities: ActivityLogEntry[];
  errorReports: ErrorReport[];
  chatMessages: ChatMessage[];
  stories?: StudentStory[];
  teacherConducts?: TeacherConductRecord[];
  payments?: PaymentRecord[];
  activeServices?: PaymentServiceKey[];
  balanceStatus?: UserBalanceStatus;
  libraryItems?: LibraryItem[];
  registrations?: StudentRegistrationRecord[];
  protocolLogs?: ProtocolLogEntry[];
  recordEvents?: RecordEventItem[];
  appEnterAlerts?: AppEnterAlert[];
  neteNotes?: NeteNoteItem[];
  loginSecurityStates?: Record<string, LoginSecurityState>;
  sufficientLogs?: SufficientWorkLog[];
}

interface StudentPayload {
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
}

interface ParentPayload {
  settings: AppSettings;
  balanceLocked?: boolean;
  balanceStatus?: UserBalanceStatus;
  child: ComputedStudent;
  totalStudents: number;
  teacherCount: number;
  todayDate: string;
  isFollowingOnline: boolean;
  todayStatus: AttendanceStatus | 'unmarked';
  attendance: AttendanceRecord[];
  activities: ActivityLogEntry[];
  errorReports: ErrorReport[];
  chatMessages: ChatMessage[];
  stories?: StudentStory[];
}

export default function App() {
  const cachedBoot = loadBootstrapCache();
  const [bootLoading, setBootLoading] = useState(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(cachedBoot?.needsAdminSetup ?? false);
  const [canClaimOwner, setCanClaimOwner] = useState(false);
  const [schoolName, setSchoolName] = useState(
    cachedBoot?.schoolName || 'Mana Barumsaa Sadarkaa 2ffaa'
  );
  const [subjectName, setSubjectName] = useState(
    cachedBoot?.subjectName || 'Herrega (Mathematics)'
  );

  const [lang, setLang] = useState<string>(() => {
    try {
      return localStorage.getItem('mite_eco_lang') || 'om';
    } catch {
      return 'om';
    }
  });

  const handleChangeLang = (code: string) => {
    setLang(code);
    try {
      localStorage.setItem('mite_eco_lang', code);
    } catch {
      // ignore
    }
  };

  const [user, setUser] = useState<AuthUser | null>(null);
  const [offlineAdminMode, setOfflineAdminMode] = useState(false);
  const [adminData, setAdminData] = useState<AdminPayload | null>(null);
  const [studentData, setStudentData] = useState<StudentPayload | null>(null);
  const [parentData, setParentData] = useState<ParentPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const appVersionRef = useRef<string | null>(null);
  const [updateAvailableVersion, setUpdateAvailableVersion] = useState<string | null>(null);
  const [autoSyncBanner, setAutoSyncBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{
      needsAdminSetup: boolean;
      canClaimOwner?: boolean;
      schoolName: string;
      subjectName: string;
    }>('/api/auth/bootstrap-status')
      .then((res) => {
        if (!active) return;
        setNeedsAdminSetup(res.needsAdminSetup);
        setCanClaimOwner(Boolean(res.canClaimOwner));
        setSchoolName(res.schoolName);
        setSubjectName(res.subjectName);
        saveBootstrapCache({
          needsAdminSetup: res.needsAdminSetup,
          schoolName: res.schoolName,
          subjectName: res.subjectName,
          cachedAt: new Date().toISOString(),
        });
      })
      .catch(() => {
        if (!active) return;
        const boot = loadBootstrapCache();
        if (boot) {
          setNeedsAdminSetup(boot.needsAdminSetup);
          setSchoolName(boot.schoolName);
          setSubjectName(boot.subjectName);
        }
      })
      .finally(() => {
        if (active) setBootLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Periodic Auto-Update check (honors configurable Update Schedule + SW check)
  const updateIntervalMin = adminData?.settings.autoUpdateIntervalMin ?? 5;
  useEffect(() => {
    let active = true;
    const checkVersion = async () => {
      try {
        const res = await fetch('/api/app/version', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: string };
        if (!active || !data.version) return;
        try {
          if (!sessionStorage.getItem('mite_eco_boot_version')) {
            sessionStorage.setItem('mite_eco_boot_version', data.version);
          }
        } catch {
          // ignore
        }
        if (appVersionRef.current && appVersionRef.current !== data.version) {
          setUpdateAvailableVersion(data.version);
        }
        appVersionRef.current = data.version;
      } catch {
        // ignore offline version checks
      }
      if ('serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) await reg.update();
        } catch {
          // ignore
        }
      }
    };
    void checkVersion();
    if (updateIntervalMin <= 0) {
      return () => {
        active = false;
      };
    }
    const timer = window.setInterval(
      () => void checkVersion(),
      Math.max(1, updateIntervalMin) * 60 * 1000
    );
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [updateIntervalMin]);

  const hydrateOfflineAdminFromSnapshot = async () => {
    const snap = (await loadOfflineAdminCacheAsync()) || loadOfflineAdminCache();
    if (!snap) return false;
    setLoadError(null);
    setOfflineAdminMode(true);
    setUser({
      id: 'admin-owner',
      username: snap.adminUsername,
      fullName: snap.adminFullName,
      role: 'admin',
    });
    setAdminData({
      settings: snap.settings,
      teachers: snap.teachers || [],
      students: snap.students || [],
      attendance: snap.attendance || [],
      activities: snap.activities || [],
      errorReports: snap.errorReports || [],
      chatMessages: snap.chatMessages || [],
      stories: snap.stories || [],
      teacherConducts: snap.teacherConducts || [],
      payments: snap.payments || [],
      activeServices: snap.activeServices || ['assessment', 'med_exam', 'final_exam', 'roster', 'edit_access'],
      libraryItems: snap.libraryItems,
      registrations: snap.registrations || [],
      protocolLogs: snap.protocolLogs || [],
      recordEvents: snap.recordEvents || [],
      appEnterAlerts: snap.appEnterAlerts || [],
      neteNotes: snap.neteNotes || [],
      loginSecurityStates: snap.loginSecurityStates || {},
      sufficientLogs: snap.sufficientLogs || [],
    });
    setStudentData(null);
    setParentData(null);
    return true;
  };

  const syncQueuedOfflineChanges = async () => {
    if (!navigator.onLine || getOfflineQueue().length === 0) return null;
    const result = await flushOfflineQueue((item) =>
      apiRequest(item.url, {
        method: item.method,
        body: item.body ? JSON.stringify(item.body) : undefined,
      })
    );
    if (result.syncedCount > 0) {
      setAutoSyncBanner(
        `Yeroo onlinen banamu jijjiiramni offline (${result.syncedCount}) ofuma isaatiin sarvara waliin sync ta'eera.`
      );
      window.setTimeout(() => setAutoSyncBanner(null), 7000);
    }
    return result;
  };

  // Auto-sync and switch to live online mode when user returns online from offlineAdminMode
  useEffect(() => {
    const handleBackOnline = async () => {
      if (!offlineAdminMode || !getAuthToken() || !navigator.onLine) return;
      try {
        await syncQueuedOfflineChanges();
        const data = await apiRequest<AdminPayload>('/api/admin/dashboard');
        setAdminData(data);
        setOfflineAdminMode(false);
      } catch {
        // Stay in offline mode until valid login token is refreshed
      }
    };
    window.addEventListener('online', handleBackOnline);
    return () => window.removeEventListener('online', handleBackOnline);
  }, [offlineAdminMode]);

  const handleAuthenticated = async (authedUser: AuthUser, _settings: AppSettings) => {
    setLoadError(null);
    setOfflineAdminMode(false);
    setUser(authedUser);
    try {
      if (authedUser.role === 'admin' || authedUser.role === 'teacher') {
        if (navigator.onLine && getOfflineQueue().length > 0) {
          await syncQueuedOfflineChanges();
        }
        const data = await apiRequest<AdminPayload>('/api/admin/dashboard');
        setAdminData(data);
        setStudentData(null);
        setParentData(null);
      } else if (authedUser.role === 'parent') {
        const data = await apiRequest<ParentPayload>('/api/parent/portal');
        setParentData(data);
        setAdminData(null);
        setStudentData(null);
      } else {
        const data = await apiRequest<StudentPayload>('/api/student/portal');
        setStudentData(data);
        setAdminData(null);
        setParentData(null);
      }
    } catch (err) {
      if (authedUser.role === 'admin' && !navigator.onLine) {
        const recovered = await hydrateOfflineAdminFromSnapshot();
        if (recovered) return;
      }
      setLoadError(err instanceof Error ? err.message : 'Odeeffannoo fiduun hin milkoofne.');
    }
  };

  const handleEnterOfflineAdmin = () => {
    void hydrateOfflineAdminFromSnapshot();
  };

  const handleLogout = () => {
    const token = getAuthToken();
    if (token && navigator.onLine) {
      void apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    }
    setAuthToken(null);
    setOfflineAdminMode(false);
    setUser(null);
    setAdminData(null);
    setStudentData(null);
    setParentData(null);
    setLoadError(null);
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">Winner Country banaa jira...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthView
          needsAdminSetup={needsAdminSetup || canClaimOwner}
          schoolName={schoolName}
          subjectName={subjectName}
          lang={lang}
          onChangeLang={handleChangeLang}
          onAuthenticated={handleAuthenticated}
          onSetupCompleted={() => {
            setNeedsAdminSetup(false);
            setCanClaimOwner(false);
          }}
          onEnterOfflineAdmin={handleEnterOfflineAdmin}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="text-base font-bold text-slate-900">Dogongora Seensaa</div>
          <p className="text-sm text-red-600">{loadError}</p>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Deebi&apos;ii Seeni
          </button>
        </div>
      </div>
    );
  }

  if (user.role === 'admin' || user.role === 'teacher') {
    if (!adminData) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-sm font-medium text-slate-600">Gabatee fe&apos;aa jira...</div>
        </div>
      );
    }
    return (
      <>
        {autoSyncBanner && (
          <div className="bg-emerald-700 text-white text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>{autoSyncBanner}</span>
            <button
              type="button"
              onClick={() => setAutoSyncBanner(null)}
              className="px-2.5 py-0.5 bg-white/15 hover:bg-white/25 rounded text-white cursor-pointer"
            >
              Cufi
            </button>
          </div>
        )}
        {updateAvailableVersion && (
          <div className="bg-emerald-800 text-white text-xs px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>
              Fooyya&apos;insi haaraan Winner Country ({updateAvailableVersion}) dhufeera — ofumaan haaromsuuf cuqaasi.
            </span>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.setItem('mite_eco_boot_version', updateAvailableVersion);
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="px-3 py-1 bg-white text-emerald-900 font-semibold rounded cursor-pointer"
            >
              Auto-Update Apply
            </button>
          </div>
        )}
        <AdminWorkspace
          user={user}
          lang={lang}
          onChangeLang={handleChangeLang}
          offlineMode={offlineAdminMode}
          onAutoSwitchToOnline={() => setOfflineAdminMode(false)}
          initialSettings={adminData.settings}
          initialTeachers={adminData.teachers}
          initialStudents={adminData.students}
          initialAttendance={adminData.attendance}
          initialActivities={adminData.activities}
          initialReports={adminData.errorReports}
          initialChats={adminData.chatMessages}
          initialStories={adminData.stories || []}
          initialTeacherConducts={adminData.teacherConducts || []}
          initialPayments={adminData.payments || []}
          initialActiveServices={
            adminData.activeServices || ['assessment', 'med_exam', 'final_exam', 'roster', 'edit_access']
          }
          initialBalanceStatus={adminData.balanceStatus}
          initialLibraryItems={adminData.libraryItems}
          initialRegistrations={adminData.registrations || []}
          initialProtocolLogs={adminData.protocolLogs || []}
          initialRecordEvents={adminData.recordEvents || []}
          initialAppEnterAlerts={adminData.appEnterAlerts || []}
          initialNeteNotes={adminData.neteNotes || []}
          initialLoginSecurityStates={adminData.loginSecurityStates || {}}
          initialSufficientLogs={adminData.sufficientLogs || []}
          onLogout={handleLogout}
          onUserUpdated={(updated) => setUser(updated)}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (user.role === 'parent') {
    if (!parentData) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-sm font-medium text-slate-600">Odeeffannoo maatii fe&apos;aa jira...</div>
        </div>
      );
    }
    return (
      <>
        <ParentPortal
          user={user}
          lang={lang}
          onChangeLang={handleChangeLang}
          initialSettings={parentData.settings}
          initialBalanceLocked={Boolean(parentData.balanceLocked)}
          initialBalanceStatus={parentData.balanceStatus}
          initialChild={parentData.child}
          totalStudents={parentData.totalStudents}
          teacherCount={parentData.teacherCount}
          todayDate={parentData.todayDate}
          initialIsFollowingOnline={parentData.isFollowingOnline}
          initialTodayStatus={parentData.todayStatus}
          initialAttendance={parentData.attendance}
          initialActivities={parentData.activities}
          initialReports={parentData.errorReports}
          initialChats={parentData.chatMessages}
          initialStories={parentData.stories || []}
          onLogout={handleLogout}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!studentData) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">Qabxii kee fe&apos;aa jira...</div>
      </div>
    );
  }

  return (
    <>
      <StudentPortal
        user={user}
        lang={lang}
        onChangeLang={handleChangeLang}
        initialSettings={studentData.settings}
        initialScoresLocked={studentData.scoresLocked}
        initialBalanceLocked={Boolean(studentData.balanceLocked)}
        initialBalanceStatus={studentData.balanceStatus}
        initialStudent={studentData.student}
        totalStudents={studentData.totalStudents}
        classAverage={studentData.classAverage}
        initialAttendance={studentData.attendance}
        initialActivities={studentData.activities}
        initialReports={studentData.errorReports}
        initialChats={studentData.chatMessages}
        initialStories={studentData.stories || []}
        onLogout={handleLogout}
      />
      <OfflineIndicator />
    </>
  );
}
