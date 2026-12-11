import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  LogOut,
  MessageSquare,
  AlertCircle,
  Settings as SettingsIcon,
  BarChart3,
  Users,
  Plus,
  Trash2,
  Search,
  KeyRound,
  Check,
  X,
  Send,
  Sparkles,
  CalendarCheck,
  GraduationCap,
  Upload,
  Award,
  Layers,
  WifiOff,
  Wifi,
  RefreshCw,
  Link2,
  ArrowRightLeft,
  BookOpenCheck,
  Landmark,
  CreditCard,
  Lock,
  ClipboardList,
  Library,
  UserCog,
  Save,
  Calculator,
  ShieldAlert,
  FileText,
  UserPlus,
  Code2,
  ShieldCheck,
  Cpu,
  Smartphone,
  ClipboardCheck,
  Calendar,
  History,
  Edit3,
  QrCode,
  FileWarning,
  Tv,
  StickyNote,
  UserCheck,
  Mic,
  User,
  Info,
} from 'lucide-react';
import { apiRequest, getAuthToken, setAuthToken } from '../utils/api';
import {
  exportAttendanceExcel,
  exportCategorizedWorkbook,
  exportCredentialsExcel,
  exportSingleCategoryExcel,
  exportTeacherCredentialsExcel,
  parseExcelUpload,
} from '../utils/excelExport';
import {
  DEFAULT_FINFINNEE_CURRICULUM,
  type GradeStreamKey,
  type SubjectItem,
} from '../utils/curriculum';
import { translate, type CustomLanguage } from '../utils/i18n';
import {
  enqueueOfflineMutation,
  getOfflineQueue,
  replaceOfflineQueue,
  saveOfflineAdminCache,
  useOnlineStatus,
} from '../utils/pwa';
import { CertificateView } from './CertificateView';
import { TransferSheetView } from './TransferSheetView';
import { StudentStoryView } from './StudentStoryView';
import { BankPaymentView } from './BankPaymentView';
import { RosterView, type RosterStudentPatch } from './RosterView';
import { LibraryView } from './LibraryView';
import { RoleUseView } from './RoleUseView';
import { QaccessaView } from './QaccessaView';
import {
  RegistrationStudentView,
  type RegistrationDraftPayload,
} from './RegistrationStudentView';
import { EducationLevelsView } from './EducationLevelsView';
import { SystemModulesView } from './SystemModulesView';
import { ProtocolAndCalendarView } from './ProtocolAndCalendarView';
import { LanguageSidebarControl } from './LanguageSidebarControl';
import { PWAInstallButton } from './PWAInstallButton';
import { VoiceRecorderControl } from './VoiceRecorderControl';
import {
  AllHistoryView,
  AppEnterView,
  NidAttendanceView,
  RecordEventView,
} from './SecurityAndOperationsViews';
import {
  EditAllView,
  FunnyHubView,
  NeteNotesView,
  StoreUserView,
} from './WorkspaceHubViews';
import {
  ProfileEditView,
  type MyProfileSavePayload,
  type UnifiedStudentProfileSavePayload,
} from './ProfileEditView';
import { AttendanceToolsPanel } from './AttendanceToolsPanel';
import { AppAboutView, AppUpdateView } from './AppGuideAndUpdateViews';
import { SufficientView } from './SufficientView';
import {
  computeAllStudents,
  detectBadChatContent,
  getDefaultLibraryItems,
  getSemesterAssessmentColumns,
  parsePastedStudentText,
  SEMESTER_COMPONENTS,
  SERVICE_FEES,
  type AcademicEventItem,
  type ActivityLogEntry,
  type AppEnterAlert,
  type AppSettings,
  type AttendanceRecord,
  type AttendanceStatus,
  type AuthUser,
  type ChatMessage,
  type ErrorReport,
  type FunnyConfig,
  type GeneratedCredential,
  type GeneratedTeacherCredential,
  type LibraryItem,
  type LoginSecurityState,
  type NeteNoteItem,
  type ParsedStudentRow,
  type PaymentConfig,
  type PaymentRecord,
  type PaymentServiceKey,
  type ProtocolLogEntry,
  type RecordEventItem,
  type RecordEventScope,
  type RecordEventType,
  type RoleUseEntry,
  type SavedLinkItem,
  type SemesterComponentDef,
  type SemesterControlConfig,
  type SemesterScores,
  type ServerHealthMetrics,
  type StudentGender,
  type StudentRecord,
  type StudentRegistrationRecord,
  type StudentStory,
  type SufficientWorkCategory,
  type SufficientWorkLog,
  type TeacherConductRecord,
  type TeacherRecord,
  type CustomStudentInfoItem,
  type QaccessaConfig,
  type ConductGrade,
  type AppIdeaUpdateItem,
  type UserBalanceStatus,
} from '../types';

type AdminTab =
  | 'gradebook'
  | 'profile_edit'
  | 'edit_all'
  | 'nid'
  | 'record_event'
  | 'app_enter'
  | 'all_history'
  | 'roster'
  | 'qaccessa'
  | 'transfer'
  | 'categories'
  | 'certificates'
  | 'stories'
  | 'registration'
  | 'curriculum'
  | 'attendance'
  | 'teachers'
  | 'status'
  | 'chat'
  | 'reports'
  | 'credentials'
  | 'store_user'
  | 'labirar'
  | 'funny'
  | 'nete'
  | 'use'
  | 'bank'
  | 'protocol'
  | 'calendar'
  | 'sufficient'
  | 'source'
  | 'security'
  | 'system'
  | 'app'
  | 'link'
  | 'update'
  | 'about'
  | 'settings';

interface AdminWorkspaceProps {
  user: AuthUser;
  lang: string;
  onChangeLang: (code: string) => void;
  offlineMode?: boolean;
  onAutoSwitchToOnline?: () => void;
  initialSettings: AppSettings;
  initialTeachers: TeacherRecord[];
  initialStudents: StudentRecord[];
  initialAttendance: AttendanceRecord[];
  initialActivities: ActivityLogEntry[];
  initialReports: ErrorReport[];
  initialChats: ChatMessage[];
  initialStories?: StudentStory[];
  initialTeacherConducts?: TeacherConductRecord[];
  initialPayments?: PaymentRecord[];
  initialActiveServices?: PaymentServiceKey[];
  initialBalanceStatus?: UserBalanceStatus;
  initialLibraryItems?: LibraryItem[];
  initialRegistrations?: StudentRegistrationRecord[];
  initialProtocolLogs?: ProtocolLogEntry[];
  initialRecordEvents?: RecordEventItem[];
  initialAppEnterAlerts?: AppEnterAlert[];
  initialNeteNotes?: NeteNoteItem[];
  initialLoginSecurityStates?: Record<string, LoginSecurityState>;
  initialSufficientLogs?: SufficientWorkLog[];
  onLogout: () => void;
  onUserUpdated: (user: AuthUser) => void;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  user,
  lang,
  onChangeLang,
  offlineMode = false,
  onAutoSwitchToOnline,
  initialSettings,
  initialTeachers,
  initialStudents,
  initialAttendance,
  initialActivities,
  initialReports,
  initialChats,
  initialStories = [],
  initialTeacherConducts = [],
  initialPayments = [],
  initialActiveServices = ['assessment', 'med_exam', 'final_exam', 'roster', 'edit_access'],
  initialBalanceStatus,
  initialLibraryItems,
  initialRegistrations = [],
  initialProtocolLogs = [],
  initialRecordEvents = [],
  initialAppEnterAlerts = [],
  initialNeteNotes = [],
  initialLoginSecurityStates = {},
  initialSufficientLogs = [],
  onLogout,
  onUserUpdated,
}) => {
  const isAdmin = user.role === 'admin';
  const isOnline = useOnlineStatus();
  const [forceOfflineMode, setForceOfflineMode] = useState(false);
  const isOfflineActive = offlineMode || !isOnline || forceOfflineMode;

  const [activeTab, setActiveTab] = useState<AdminTab>('gradebook');
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [teachers, setTeachers] = useState<TeacherRecord[]>(initialTeachers);
  const [students, setStudents] = useState<StudentRecord[]>(initialStudents);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance);
  const [activities, setActivities] = useState<ActivityLogEntry[]>(initialActivities);
  const [reports, setReports] = useState<ErrorReport[]>(initialReports);
  const [chats, setChats] = useState<ChatMessage[]>(initialChats);
  const [stories, setStories] = useState<StudentStory[]>(initialStories);
  const [teacherConducts, setTeacherConducts] = useState<TeacherConductRecord[]>(initialTeacherConducts);
  const [payments, setPayments] = useState<PaymentRecord[]>(initialPayments);
  const [activeServices, setActiveServices] = useState<PaymentServiceKey[]>(initialActiveServices);
  const [balanceStatus, setBalanceStatus] = useState<UserBalanceStatus | undefined>(initialBalanceStatus);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(
    initialLibraryItems && initialLibraryItems.length > 0
      ? initialLibraryItems
      : getDefaultLibraryItems()
  );
  const [registrations, setRegistrations] = useState<StudentRegistrationRecord[]>(initialRegistrations);
  const [protocolLogs, setProtocolLogs] = useState<ProtocolLogEntry[]>(initialProtocolLogs);
  const [recordEvents, setRecordEvents] = useState<RecordEventItem[]>(initialRecordEvents);
  const [appEnterAlerts, setAppEnterAlerts] = useState<AppEnterAlert[]>(initialAppEnterAlerts);
  const [neteNotes, setNeteNotes] = useState<NeteNoteItem[]>(initialNeteNotes);
  const [loginSecurityStates, setLoginSecurityStates] = useState<Record<string, LoginSecurityState>>(
    initialLoginSecurityStates
  );
  const [sufficientLogs, setSufficientLogs] = useState<SufficientWorkLog[]>(initialSufficientLogs);
  const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(() => getOfflineQueue().length);
  const [syncingOffline, setSyncingOffline] = useState(false);

  // Certificate & Source Overview states
  const [certStudentId, setCertStudentId] = useState<string>(initialStudents[0]?.id || '');
  const [sourceOverview, setSourceOverview] = useState<{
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
  } | null>(null);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  const handleSelectProfile = (studentId: string) => {
    setFocusedStudentId(studentId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Persist full offline Admin snapshot locally (IndexedDB + localStorage) so Admin works 100% offline
  React.useEffect(() => {
    if (!isAdmin) return;
    saveOfflineAdminCache({
      savedAt: new Date().toISOString(),
      adminUsername: user.username,
      adminFullName: user.fullName,
      settings,
      teachers,
      students,
      attendance,
      activities,
      errorReports: reports,
      chatMessages: chats,
      stories,
      teacherConducts,
      payments,
      activeServices,
      libraryItems,
      registrations,
      protocolLogs,
      recordEvents,
      appEnterAlerts,
      neteNotes,
      loginSecurityStates,
      sufficientLogs,
    });
  }, [
    isAdmin,
    user.username,
    user.fullName,
    settings,
    teachers,
    students,
    attendance,
    activities,
    reports,
    chats,
    stories,
    teacherConducts,
    payments,
    activeServices,
    libraryItems,
    registrations,
    protocolLogs,
    recordEvents,
    appEnterAlerts,
    neteNotes,
    loginSecurityStates,
    sufficientLogs,
  ]);

  const appendLocalProtocol = (
    module: string,
    action: string,
    summary: string,
    mode: 'online' | 'offline' = isOfflineActive ? 'offline' : 'online'
  ) => {
    const entry: ProtocolLogEntry = {
      id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      protocolCode: `PR-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random()
        .toString(16)
        .slice(2, 6)
        .toUpperCase()}`,
      module,
      action,
      summary,
      actorName: user.fullName,
      actorRole: user.role,
      mode,
      createdAt: new Date().toISOString(),
    };
    setProtocolLogs((prev) => [entry, ...prev].slice(0, 400));
  };

  // Background active keep-alive sync so staff updates remain live when online
  React.useEffect(() => {
    if (!isOnline || offlineMode || forceOfflineMode) return;
    const timer = window.setInterval(() => {
      if (getOfflineQueue().length > 0) return;
      void apiRequest<{
        stories?: StudentStory[];
        teacherConducts?: TeacherConductRecord[];
        payments?: PaymentRecord[];
        activeServices?: PaymentServiceKey[];
        errorReports?: ErrorReport[];
        chatMessages?: ChatMessage[];
        registrations?: StudentRegistrationRecord[];
        protocolLogs?: ProtocolLogEntry[];
        recordEvents?: RecordEventItem[];
        appEnterAlerts?: AppEnterAlert[];
        neteNotes?: NeteNoteItem[];
        loginSecurityStates?: Record<string, LoginSecurityState>;
        sufficientLogs?: SufficientWorkLog[];
      }>('/api/admin/dashboard')
        .then((res) => {
          if (res.stories) setStories(res.stories);
          if (res.teacherConducts) setTeacherConducts(res.teacherConducts);
          if (res.payments) setPayments(res.payments);
          if (res.activeServices) setActiveServices(res.activeServices);
          if (res.errorReports) setReports(res.errorReports);
          if (res.chatMessages) setChats(res.chatMessages);
          if (res.registrations) setRegistrations(res.registrations);
          if (res.protocolLogs) setProtocolLogs(res.protocolLogs);
          if (res.recordEvents) setRecordEvents(res.recordEvents);
          if (res.appEnterAlerts) setAppEnterAlerts(res.appEnterAlerts);
          if (res.neteNotes) setNeteNotes(res.neteNotes);
          if (res.loginSecurityStates) setLoginSecurityStates(res.loginSecurityStates);
          if (res.sufficientLogs) setSufficientLogs(res.sufficientLogs);
        })
        .catch(() => {
          // silent background keep-alive
        });
    }, 45000);
    return () => window.clearInterval(timer);
  }, [isOnline, offlineMode, forceOfflineMode]);

  const queueMutation = (url: string, method: string, body?: unknown, label?: string) => {
    enqueueOfflineMutation(url, method, body, label);
    setOfflineQueueCount(getOfflineQueue().length);
    appendLocalProtocol(
      'Offline Queue',
      `${method} ${url.replace('/api/', '')}`,
      label || `Jijjiiramni offline (${method} ${url}) kuufameera.`,
      'offline'
    );
  };

  const handleSyncOffline = async () => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;
    if (!isOnline) {
      showNotice('error', 'Interneetiin hin jiru. Yeroo online taatu walitti qabsiisi.');
      return;
    }
    setSyncingOffline(true);
    let syncedCount = 0;
    const remaining = [...queue];
    try {
      while (remaining.length > 0) {
        const item = remaining[0];
        await apiRequest(item.url, {
          method: item.method,
          body: item.body,
        });
        remaining.shift();
        syncedCount++;
        replaceOfflineQueue(remaining);
        setOfflineQueueCount(remaining.length);
      }

      // Refresh full dashboard state from server so temporary offline IDs reconcile cleanly
      const refreshed = await apiRequest<{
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
        libraryItems?: LibraryItem[];
        registrations?: StudentRegistrationRecord[];
        protocolLogs?: ProtocolLogEntry[];
        recordEvents?: RecordEventItem[];
        appEnterAlerts?: AppEnterAlert[];
        neteNotes?: NeteNoteItem[];
        loginSecurityStates?: Record<string, LoginSecurityState>;
      }>('/api/admin/dashboard');
      setSettings(refreshed.settings);
      setSettingsDraft(refreshed.settings);
      setTeachers(refreshed.teachers);
      setStudents(refreshed.students);
      setAttendance(refreshed.attendance);
      setActivities(refreshed.activities);
      setReports(refreshed.errorReports);
      setChats(refreshed.chatMessages);
      if (refreshed.stories) setStories(refreshed.stories);
      if (refreshed.teacherConducts) setTeacherConducts(refreshed.teacherConducts);
      if (refreshed.payments) setPayments(refreshed.payments);
      if (refreshed.activeServices) setActiveServices(refreshed.activeServices);
      if (refreshed.libraryItems) setLibraryItems(refreshed.libraryItems);
      if (refreshed.registrations) setRegistrations(refreshed.registrations);
      if (refreshed.protocolLogs) setProtocolLogs(refreshed.protocolLogs);
      if (refreshed.recordEvents) setRecordEvents(refreshed.recordEvents);
      if (refreshed.appEnterAlerts) setAppEnterAlerts(refreshed.appEnterAlerts);
      if (refreshed.neteNotes) setNeteNotes(refreshed.neteNotes);
      if (refreshed.loginSecurityStates) setLoginSecurityStates(refreshed.loginSecurityStates);

      showNotice('success', `Jijjiiramni offline (${syncedCount}) milkaa'inaan sync ta'eera.`);
      if (offlineMode) {
        onAutoSwitchToOnline?.();
      }
    } catch (err) {
      replaceOfflineQueue(remaining);
      setOfflineQueueCount(remaining.length);
      showNotice(
        'error',
        err instanceof Error
          ? `${err.message} (${syncedCount} sync ta'e, ${remaining.length} hafe)`
          : 'Sync gochuuf dura online seeni (Login).'
      );
    } finally {
      setSyncingOffline(false);
    }
  };

  // Auto-sync queued mutations automatically when online opens, reconnects, or tab regains focus
  React.useEffect(() => {
    const canAutoSync =
      isOnline &&
      !forceOfflineMode &&
      settings.autoSyncOnOnline !== false &&
      (!offlineMode || Boolean(getAuthToken()));
    if (!canAutoSync) return;

    const triggerSyncIfQueued = () => {
      if (navigator.onLine && getOfflineQueue().length > 0 && !syncingOffline) {
        void handleSyncOffline();
      }
    };

    triggerSyncIfQueued();

    const onFocus = () => triggerSyncIfQueued();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') triggerSyncIfQueued();
    };

    window.addEventListener('online', triggerSyncIfQueued);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', triggerSyncIfQueued);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isOnline, offlineMode, forceOfflineMode, offlineQueueCount, settings.autoSyncOnOnline]);


  // Gradebook filters & modals
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'all' | 'low' | 'midOnly' | 'midPlus' | 'high'>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | StudentGender>('all');
  const [savingGradebook, setSavingGradebook] = useState(false);
  const [showPastePanel, setShowPastePanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [uploadedRows, setUploadedRows] = useState<ParsedStudentRow[] | null>(null);
  const [pasteTargetCol, setPasteTargetCol] = useState('auto');
  const [pasteDefaultPass, setPasteDefaultPass] = useState('');
  const [importing, setImporting] = useState(false);

  // Single add student
  const [showAddSingle, setShowAddSingle] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGender, setNewStudentGender] = useState<StudentGender>('M');
  const [newStudentNid, setNewStudentNid] = useState('');
  const [newStudentUsername, setNewStudentUsername] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');

  // Full Student Info Editor inside Gradebook + Admin +Add Custom Info
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentInfoDraft, setStudentInfoDraft] = useState<Partial<StudentRecord>>({});
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomValue, setNewCustomValue] = useState('');
  const [newInfoNoteText, setNewInfoNoteText] = useState('');
  const [savingStudentInfo, setSavingStudentInfo] = useState(false);
  const [savingGradingCtx, setSavingGradingCtx] = useState(false);

  // Confirm delete / clear state
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Latest generated credentials
  const [recentCredentials, setRecentCredentials] = useState<GeneratedCredential[]>([]);
  const [recentTeacherCreds, setRecentTeacherCreds] = useState<GeneratedTeacherCredential[]>([]);

  // Category explorer tab state
  const [categoryView, setCategoryView] = useState<'low' | 'midOnly' | 'midPlus' | 'high'>('low');

  // Attendance & Activity state
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activityStudentId, setActivityStudentId] = useState<string>('');
  const [activityCategory, setActivityCategory] = useState<ActivityLogEntry['category']>('academic');
  const [activitySummary, setActivitySummary] = useState('');
  const [bulkAttNote, setBulkAttNote] = useState('Online kutaa barnootaa hordofaa jira');

  // Teacher add form
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherSubject, setNewTeacherSubject] = useState(initialSettings.subjectName);
  const [newTeacherPhone, setNewTeacherPhone] = useState('');

  // Chat state
  const [chatTargetId, setChatTargetId] = useState<string>('all');
  const [chatInput, setChatInput] = useState('');
  const [chatAudio, setChatAudio] = useState('');
  const [chatAudioDur, setChatAudioDur] = useState(0);
  const [sendingChat, setSendingChat] = useState(false);

  // Error report resolution state
  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved' | 'rejected'>('pending');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [fixScoreMap, setFixScoreMap] = useState<Record<string, string>>({});

  // Settings draft state
  const [settingsDraft, setSettingsDraft] = useState<AppSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [adminCurrentPass, setAdminCurrentPass] = useState('');
  const [adminNewUsername, setAdminNewUsername] = useState(user.username);
  const [adminNewPass, setAdminNewPass] = useState('');
  const [ownerVerifyEmail, setOwnerVerifyEmail] = useState('');
  const [ownerVerifyPassword, setOwnerVerifyPassword] = useState('');
  const [verifyingOwner, setVerifyingOwner] = useState(false);

  const handleUnlockAsOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerVerifyEmail.trim()) return;
    setVerifyingOwner(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        token: string;
        user: AuthUser;
        settings: AppSettings;
        balanceStatus?: UserBalanceStatus;
        activeServices?: PaymentServiceKey[];
      }>('/api/auth/verify-owner-access', {
        method: 'POST',
        body: JSON.stringify({
          verificationKey: ownerVerifyEmail.trim(),
          adminPassword: ownerVerifyPassword,
        }),
      });
      setAuthToken(res.token);
      setSettings(res.settings);
      if (res.balanceStatus) setBalanceStatus(res.balanceStatus);
      if (res.activeServices) setActiveServices(res.activeServices);
      onUserUpdated(res.user);
      setOwnerVerifyEmail('');
      setOwnerVerifyPassword('');
      showNotice('success', 'Hayyamni Abbaa Appilikeeshinii (Mitiku Mamo · 0 ETB Free) 100% banameera!');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Mirkaneessi hin milkoofne.');
    } finally {
      setVerifyingOwner(false);
    }
  };

  // Debounced Auto-Save for Admin Settings when activeTab === 'settings'
  React.useEffect(() => {
    if (!isAdmin || activeTab !== 'settings' || settings.autoSaveEnabled === false) return;
    if (JSON.stringify(settingsDraft) === JSON.stringify(settings)) return;
    setAutoSaveState('saving');
    const timer = window.setTimeout(() => {
      if (isOfflineActive) {
        setSettings(settingsDraft);
        queueMutation('/api/admin/settings', 'PUT', settingsDraft, 'Auto-Save Settings');
        setAutoSaveState('saved');
        return;
      }
      void apiRequest<{ settings: AppSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsDraft),
      })
        .then((res) => {
          setSettings(res.settings);
          setAutoSaveState('saved');
        })
        .catch(() => {
          setAutoSaveState('idle');
        });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [settingsDraft, settings, activeTab, isAdmin, isOfflineActive]);

  const computedStudents = useMemo(
    () => computeAllStudents(students, settings),
    [students, settings]
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const totalCount = computedStudents.length;
    const teacherCount = teachers.length + 1; // teachers + admin owner
    const lowCount = computedStudents.filter((s) => s.isLow).length;
    const midOnlyCount = computedStudents.filter((s) => s.isMidOnly).length;
    const midPlusCount = computedStudents.filter((s) => s.isMidPlus).length;
    const highCount = computedStudents.filter((s) => s.isHighPlus).length;
    const avgScore =
      totalCount > 0
        ? Math.round((computedStudents.reduce((acc, s) => acc + s.total, 0) / totalCount) * 100) / 100
        : 0;
    const avgPercent =
      totalCount > 0
        ? Math.round((computedStudents.reduce((acc, s) => acc + s.percentage, 0) / totalCount) * 10) / 10
        : 0;
    const passRate = totalCount > 0 ? Math.round((midPlusCount / totalCount) * 1000) / 10 : 0;
    const pendingReports = reports.filter((r) => r.status === 'pending').length;
    const maxPossible = settings.columns.reduce((acc, c) => acc + c.maxScore, 0);

    const maleList = computedStudents.filter((s) => (s.gender || 'M') === 'M');
    const femaleList = computedStudents.filter((s) => s.gender === 'F');
    const maleCount = maleList.length;
    const femaleCount = femaleList.length;
    const maleAvgPct =
      maleCount > 0
        ? Math.round((maleList.reduce((acc, s) => acc + s.percentage, 0) / maleCount) * 10) / 10
        : 0;
    const femaleAvgPct =
      femaleCount > 0
        ? Math.round((femaleList.reduce((acc, s) => acc + s.percentage, 0) / femaleCount) * 10) / 10
        : 0;
    const maleLow = maleList.filter((s) => s.isLow).length;
    const femaleLow = femaleList.filter((s) => s.isLow).length;
    const maleMidOnly = maleList.filter((s) => s.isMidOnly).length;
    const femaleMidOnly = femaleList.filter((s) => s.isMidOnly).length;
    const maleMidPlus = maleList.filter((s) => s.isMidPlus).length;
    const femaleMidPlus = femaleList.filter((s) => s.isMidPlus).length;
    const maleHigh = maleList.filter((s) => s.isHighPlus).length;
    const femaleHigh = femaleList.filter((s) => s.isHighPlus).length;

    const dayAtt = attendance.filter((a) => a.date === attendanceDate);
    const onlineCount = dayAtt.filter((a) => a.status === 'online').length;
    const presentCount = dayAtt.filter((a) => a.status === 'present').length;
    const lateCount = dayAtt.filter((a) => a.status === 'late').length;
    const absentCount = dayAtt.filter((a) => a.status === 'absent').length;

    return {
      totalCount,
      teacherCount,
      lowCount,
      midOnlyCount,
      midPlusCount,
      highCount,
      avgScore,
      avgPercent,
      passRate,
      pendingReports,
      maxPossible,
      maleCount,
      femaleCount,
      maleAvgPct,
      femaleAvgPct,
      maleLow,
      femaleLow,
      maleMidOnly,
      femaleMidOnly,
      maleMidPlus,
      femaleMidPlus,
      maleHigh,
      femaleHigh,
      onlineCount,
      presentCount,
      lateCount,
      absentCount,
    };
  }, [computedStudents, teachers.length, reports, settings.columns, attendance, attendanceDate]);

  const parsedPreview = useMemo(() => {
    if (uploadedRows && uploadedRows.length > 0) return uploadedRows;
    return parsePastedStudentText(pasteText);
  }, [pasteText, uploadedRows]);

  const filteredGradebook = useMemo(() => {
    return computedStudents
      .filter((s) => {
        if (gradeFilter === 'low' && !s.isLow) return false;
        if (gradeFilter === 'midOnly' && !s.isMidOnly) return false;
        if (gradeFilter === 'midPlus' && !s.isMidPlus) return false;
        if (gradeFilter === 'high' && !s.isHighPlus) return false;
        if (genderFilter !== 'all' && (s.gender || 'M') !== genderFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q) ||
            s.nationalId.toLowerCase().includes(q) ||
            s.username.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.rank - b.rank || a.fullName.localeCompare(b.fullName));
  }, [computedStudents, gradeFilter, genderFilter, searchQuery]);

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await parseExcelUpload(file);
      if (result.rows.length === 0) {
        showNotice('error', 'Faayiliin Excel duwwaa dha yookaan maqaan hin argamne.');
        return;
      }
      if (!result.hasNationalIdColumn) {
        showNotice('error', 'Faayiliin Excel kolumnii "National ID" qabaachuu qaba.');
        return;
      }
      setUploadedRows(result.rows);
      setPasteText('');
      showNotice('success', `Excel irraa barattoota ${result.rows.length} (National ID waliin) dubbifameera.`);
    } catch {
      showNotice('error', 'Faayila Excel dubbisuun hin milkoofne.');
    }
  };

  const handleBulkPasteImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedPreview.length === 0) {
      showNotice('error', 'Maaloo maqaa barattootaa paste godhi yookaan Excel ol-kaa\'i.');
      return;
    }
    const payload = {
      rows: parsedPreview,
      targetColumnId: pasteTargetCol,
      defaultPassword: pasteDefaultPass,
    };

    if (isOfflineActive) {
      const now = new Date().toISOString();
      const baseNum = students.length + 1;
      const localCreated: StudentRecord[] = parsedPreview.map((row, idx) => {
        const scores: Record<string, number> = {};
        for (const col of settings.columns) scores[col.id] = 0;
        if (row.parsedScores.length === 1 && pasteTargetCol !== 'auto') {
          scores[pasteTargetCol] = row.parsedScores[0];
        } else if (row.parsedScores.length > 0) {
          settings.columns.forEach((col, cIdx) => {
            if (cIdx < row.parsedScores.length) scores[col.id] = row.parsedScores[cIdx];
          });
        }
        const n = baseNum + idx;
        return {
          id: `offline-${Date.now()}-${idx}`,
          studentCode: `STU-${String(n).padStart(3, '0')}`,
          nationalId: row.nationalId || `NID-${String(1000 + n)}`,
          fullName: row.fullName,
          username: `stu.${n}`,
          parentUsername: `maatii.stu.${n}`,
          stream: settings.activeStream,
          scores,
          subjectScores: {},
          conduct: "Baay'ee Gaarii / Very Good",
          createdAt: now,
          updatedAt: now,
        };
      });
      setStudents((prev) => [...prev, ...localCreated]);
      queueMutation('/api/admin/students/bulk-import', 'POST', payload);
      setPasteText('');
      setUploadedRows(null);
      setShowPastePanel(false);
      showNotice('success', `Barattoonni ${localCreated.length} offline olkaa'amaniiru.`);
      return;
    }

    setImporting(true);
    try {
      const res = await apiRequest<{
        students: StudentRecord[];
        credentials: GeneratedCredential[];
      }>('/api/admin/students/bulk-import', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStudents((prev) => [...prev, ...res.students]);
      setRecentCredentials(res.credentials);
      setPasteText('');
      setUploadedRows(null);
      setShowPastePanel(false);
      showNotice(
        'success',
        `Barattoonni ${res.students.length} galmaa'aniiru. Eenyummaan Barataa fi Maatii gadiitti qophaa'eera.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Galmeen hin milkoofne.');
    } finally {
      setImporting(false);
    }
  };

  const handleSeedDemo = async () => {
    try {
      const res = await apiRequest<{
        students: StudentRecord[];
        attendance: AttendanceRecord[];
        activities: ActivityLogEntry[];
        credentials: GeneratedCredential[];
      }>('/api/admin/students/seed-demo', { method: 'POST' });
      setStudents(res.students);
      setAttendance(res.attendance);
      setActivities(res.activities);
      setRecentCredentials(res.credentials);
      showNotice('success', 'Fakkeenyi barattootaa 10 (National ID, Attendance, fi Maatii waliin) galmaa\'eera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleAddSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    const payload = {
      fullName: newStudentName.trim(),
      gender: newStudentGender,
      nationalId: newStudentNid.trim(),
      username: newStudentUsername.trim(),
      password: newStudentPassword.trim(),
    };
    if (isOfflineActive) {
      const now = new Date().toISOString();
      const n = students.length + 1;
      const username = payload.username || `stu.${n}`;
      const nid = payload.nationalId || `NID-${String(1000 + n)}`;
      const localStu: StudentRecord = {
        id: `offline-stu-${Date.now()}`,
        studentCode: `STU-${String(n).padStart(3, '0')}`,
        nationalId: nid,
        fullName: payload.fullName,
        gender: payload.gender,
        username,
        parentUsername: `maatii.${username}`,
        stream: settings.activeStream,
        scores: Object.fromEntries(settings.columns.map((c) => [c.id, 0])),
        subjectScores: {},
        conduct: "Baay'ee Gaarii / Very Good",
        conductSem1: 'A',
        absencesSem1: 0,
        absencesSem2: 0,
        createdAt: now,
        updatedAt: now,
      };
      setStudents((prev) => [...prev, localStu]);
      queueMutation('/api/admin/students', 'POST', payload, `Barataa haaraa: ${localStu.fullName}`);
      setNewStudentName('');
      setNewStudentGender('M');
      setNewStudentNid('');
      setNewStudentUsername('');
      setNewStudentPassword('');
      setShowAddSingle(false);
      showNotice('success', `${localStu.fullName} offline keessatti galmaa'eera.`);
      return;
    }
    try {
      const res = await apiRequest<{
        student: StudentRecord;
        credential: GeneratedCredential;
      }>('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStudents((prev) => [...prev, res.student]);
      setRecentCredentials((prev) => [res.credential, ...prev]);
      setNewStudentName('');
      setNewStudentGender('M');
      setNewStudentNid('');
      setNewStudentUsername('');
      setNewStudentPassword('');
      setShowAddSingle(false);
      showNotice('success', `${res.student.fullName} galmaa'eera.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dabaluun hin milkoofne.');
    }
  };

  const handleScoreChangeLocal = (studentId: string, colId: string, rawVal: string) => {
    const num = rawVal === '' ? 0 : parseFloat(rawVal);
    if (Number.isNaN(num) || num < 0) return;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, scores: { ...s.scores, [colId]: num } } : s
      )
    );
  };

  const handleNationalIdChangeLocal = (studentId: string, val: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, nationalId: val } : s))
    );
  };

  const handleGenderChangeLocal = (studentId: string, gender: StudentGender) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, gender } : s))
    );
    void handleStudentFieldPersist(studentId, { gender });
  };

  const handleStudentFieldPersist = async (
    studentId: string,
    payload: {
      scores?: Record<string, number>;
      nationalId?: string;
      gender?: StudentGender;
      subjectScores?: Record<string, number>;
      conduct?: string;
      stream?: GradeStreamKey;
      semester1?: SemesterScores;
      semester2?: SemesterScores;
    }
  ) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      queueMutation(`/api/admin/students/${studentId}`, 'PATCH', payload);
      setAutoSaveState('saved');
      return;
    }
    try {
      const res = await apiRequest<{
        student?: StudentRecord;
        sufficientLogs?: SufficientWorkLog[];
      }>(`/api/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      if (res.student) {
        setStudents((prev) => prev.map((s) => (s.id === studentId ? res.student! : s)));
      }
      if (res.sufficientLogs) {
        setSufficientLogs(res.sufficientLogs);
      }
      setAutoSaveState('saved');
    } catch (err) {
      if (!navigator.onLine) {
        queueMutation(`/api/admin/students/${studentId}`, 'PATCH', payload);
      }
      setAutoSaveState('idle');
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
    }
  };

  const handleSaveAllGradebook = async () => {
    if (filteredGradebook.length === 0) return;
    setSavingGradebook(true);
    try {
      for (const s of filteredGradebook) {
        if (isOfflineActive) {
          queueMutation(`/api/admin/students/${s.id}`, 'PATCH', {
            scores: s.scores,
            nationalId: s.nationalId,
            gender: s.gender || 'M',
          });
        } else {
          await apiRequest(`/api/admin/students/${s.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              scores: s.scores,
              nationalId: s.nationalId,
              gender: s.gender || 'M',
            }),
          });
        }
      }
      showNotice(
        'success',
        `Qabxii fi Saala (M/F) barattoota ${filteredGradebook.length} milkaa'inaan olkaa'ameera (Saved).`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
    } finally {
      setSavingGradebook(false);
    }
  };

  const handleSaveRosterPatch = async (studentId: string, patch: RosterStudentPatch) => {
    if (isOfflineActive) {
      setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, ...patch } : s)));
      queueMutation(`/api/admin/students/${studentId}`, 'PATCH', patch);
      showNotice('success', 'Rosterni offline keessatti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ student: StudentRecord }>(`/api/admin/students/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (res.student) {
        setStudents((prev) => prev.map((s) => (s.id === studentId ? res.student : s)));
      }
      showNotice('success', 'Rostera / Certificate milkaa\'inaan olkaa\'ameera (Saved).');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.';
      showNotice('error', message);
      throw err;
    }
  };

  const handleSaveAllRosterPending = async (
    entries: Array<{ studentId: string; patch: RosterStudentPatch }>
  ) => {
    for (const item of entries) {
      await handleSaveRosterPatch(item.studentId, item.patch);
    }
  };

  const handleSaveSemesterControl = async (ctrl: SemesterControlConfig) => {
    if (isOfflineActive) {
      const nextSettings = { ...settings, semesterControl: ctrl };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/admin/semester-control', 'PUT', ctrl, 'Semester 1/2 Lock jijjiirame');
      showNotice('success', 'To\'annoon Semestera 1ffaa fi 2ffaa offline olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/semester-control', {
        method: 'PUT',
        body: JSON.stringify(ctrl),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'To\'annoon Semestera 1ffaa fi 2ffaa olkaa\'ameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
    }
  };

  const handleSaveRolePermissions = async (roles: RoleUseEntry[]) => {
    if (isOfflineActive) {
      const nextSettings = { ...settings, rolePermissions: roles };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/admin/role-permissions', 'PUT', { rolePermissions: roles }, 'Mirga fayyadamtootaa (Use)');
      showNotice('success', 'Tarreen mirga fayyadamtootaa (Use Matrix) offline olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/role-permissions', {
        method: 'PUT',
        body: JSON.stringify({ rolePermissions: roles }),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'Tarreen mirga fayyadamtootaa (Use Matrix) olkaa\'ameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
      throw err;
    }
  };

  const handleSaveGradingContext = async () => {
    const payload = {
      teacherName: settings.teacherName,
      subjectName: settings.subjectName,
      gradeLevel: settings.gradeLevel,
      reportDate: settings.reportDate,
      activeStream: settings.activeStream,
      activeSemester: settings.activeSemester || 'sem1',
    };
    if (isOfflineActive) {
      queueMutation('/api/staff/grading-context', 'PUT', payload);
      showNotice('success', 'Maqaan Barsiisaa, Kutaa, Gosa Barnootaa fi Semester offline olkaa\'ameera.');
      return;
    }
    setSavingGradingCtx(true);
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/staff/grading-context', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'Maqaan Barsiisaa, Kutaa, Gosa Barnootaa fi Semester olkaa\'ameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
    } finally {
      setSavingGradingCtx(false);
    }
  };

  const handleSaveQaccessaConfig = async (cfg: QaccessaConfig) => {
    if (isOfflineActive) {
      const nextSettings = { ...settings, qaccessaConfig: cfg };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/admin/qaccessa-config', 'PUT', cfg);
      showNotice('success', 'Qindaa\'inni Qaccessa offline keessatti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/qaccessa-config', {
        method: 'PUT',
        body: JSON.stringify(cfg),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'Qindaa\'inni Qaccessa milkaa\'inaan olkaa\'ameera (Saved).');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
      throw err;
    }
  };

  const openFullStudentEditor = (stu: StudentRecord) => {
    setEditingStudentId(stu.id);
    setStudentInfoDraft({
      fullName: stu.fullName,
      gender: stu.gender || 'M',
      nationalId: stu.nationalId,
      stream: stu.stream || settings.activeStream,
      section: stu.section || '',
      guardianPhone: stu.guardianPhone || '',
      conductSem1: stu.conductSem1 || 'A',
      conductSem2: stu.conductSem2 || '',
      absencesSem1: stu.absencesSem1 ?? 0,
      absencesSem2: stu.absencesSem2 ?? 0,
      note: stu.note || '',
      rosterNotes: [...(stu.rosterNotes || [])],
      customInfo: [...(stu.customInfo || [])],
    });
    setNewCustomLabel('');
    setNewCustomValue('');
    setNewInfoNoteText('');
  };

  const handleAddCustomInfoField = () => {
    if (!isAdmin) return;
    if (!newCustomLabel.trim() || !newCustomValue.trim()) return;
    const nextItem: CustomStudentInfoItem = {
      id: `ci-${Date.now()}`,
      label: newCustomLabel.trim(),
      value: newCustomValue.trim(),
      addedBy: user.fullName,
      createdAt: new Date().toISOString(),
    };
    setStudentInfoDraft((prev) => ({
      ...prev,
      customInfo: [...(prev.customInfo || []), nextItem],
    }));
    setNewCustomLabel('');
    setNewCustomValue('');
  };

  const handleAddRosterNoteInEditor = () => {
    if (!newInfoNoteText.trim()) return;
    setStudentInfoDraft((prev) => ({
      ...prev,
      rosterNotes: [...(prev.rosterNotes || []), newInfoNoteText.trim()],
    }));
    setNewInfoNoteText('');
  };

  const handleSaveFullStudentInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudentId) return;
    setSavingStudentInfo(true);
    try {
      await handleSaveRosterPatch(editingStudentId, {
        fullName: studentInfoDraft.fullName,
        gender: studentInfoDraft.gender,
        nationalId: studentInfoDraft.nationalId,
        section: studentInfoDraft.section,
        guardianPhone: studentInfoDraft.guardianPhone,
        conductSem1: studentInfoDraft.conductSem1,
        conductSem2: studentInfoDraft.conductSem2,
        absencesSem1: studentInfoDraft.absencesSem1,
        absencesSem2: studentInfoDraft.absencesSem2,
        note: studentInfoDraft.note,
        rosterNotes: studentInfoDraft.rosterNotes,
        customInfo: isAdmin ? studentInfoDraft.customInfo : undefined,
      });
      setEditingStudentId(null);
    } finally {
      setSavingStudentInfo(false);
    }
  };

  const handleBulkImportRoster = async (rows: ParsedStudentRow[]) => {
    if (rows.length === 0) return;
    if (isOfflineActive) {
      const now = new Date().toISOString();
      const base = students.length + 1;
      const localCreated: StudentRecord[] = rows.map((r, idx) => {
        const n = base + idx;
        return {
          id: `offline-roster-${Date.now()}-${idx}`,
          studentCode: `STU-${String(n).padStart(3, '0')}`,
          nationalId: r.nationalId || `NID-${String(1000 + n)}`,
          fullName: r.fullName,
          gender: r.gender || 'M',
          username: `stu.${n}`,
          parentUsername: `maatii.stu.${n}`,
          stream: settings.activeStream,
          scores: Object.fromEntries(settings.columns.map((c) => [c.id, 0])),
          subjectScores: {},
          conduct: "Baay'ee Gaarii / Very Good",
          conductSem1: 'A',
          createdAt: now,
          updatedAt: now,
        };
      });
      setStudents((prev) => [...prev, ...localCreated]);
      queueMutation(
        '/api/admin/students/bulk-import',
        'POST',
        { rows, targetColumnId: 'auto' },
        `Roster Import (${rows.length})`
      );
      showNotice('success', `Barattoonni ${localCreated.length} offline Roster irratti galmaa'aniiru.`);
      return;
    }
    try {
      const res = await apiRequest<{
        students: StudentRecord[];
        credentials: GeneratedCredential[];
      }>('/api/admin/students/bulk-import', {
        method: 'POST',
        body: JSON.stringify({ rows, targetColumnId: 'auto' }),
      });
      setStudents((prev) => [...prev, ...res.students]);
      setRecentCredentials(res.credentials);
      showNotice('success', `Barattoonni ${res.students.length} Roster irratti galmaa'aniiru.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Galmeen hin milkoofne.');
      throw err;
    }
  };

  const handleUpdateSemester = (
    studentId: string,
    semesterKey: 'semester1' | 'semester2',
    nextSem: SemesterScores
  ) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, [semesterKey]: nextSem } : s))
    );
    void handleStudentFieldPersist(studentId, { [semesterKey]: nextSem });
  };

  const handleAddStory = async (payload: {
    studentId?: string;
    nationalId: string;
    studentName: string;
    type: 'good' | 'bad';
    title: string;
    description: string;
    incidentDate: string;
  }) => {
    if (isOfflineActive) {
      const localStory: StudentStory = {
        id: `story-off-${Date.now()}`,
        studentId: payload.studentId || '',
        nationalId: payload.nationalId,
        studentName: payload.studentName,
        type: payload.type,
        title: payload.title,
        description: payload.description,
        academicYear: settings.academicYear,
        incidentDate: payload.incidentDate,
        authorName: user.fullName,
        authorRole: user.role === 'teacher' ? 'teacher' : 'admin',
        createdAt: new Date().toISOString(),
      };
      setStories((prev) => [localStory, ...prev]);
      queueMutation('/api/staff/stories', 'POST', payload, `Student Story: ${payload.studentName}`);
      showNotice('success', 'Seenaan barataa offline keessatti galmaa\'eera.');
      return;
    }
    try {
      const res = await apiRequest<{ story: StudentStory; stories: StudentStory[] }>(
        '/api/staff/stories',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setStories(res.stories);
      showNotice('success', 'Seenaan barataa online irratti galmaa\'eera (Delete gochuuf hayyama Admin barbaachisa).');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Galmeessuun hin milkoofne.');
      throw err;
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    if (isOfflineActive) {
      setStories((prev) => prev.filter((s) => s.id !== storyId));
      if (!storyId.startsWith('story-off-')) {
        queueMutation(`/api/admin/stories/${storyId}`, 'DELETE', undefined, 'Student Story haqi');
      }
      showNotice('success', 'Seenaan barataa offline haqameera.');
      return;
    }
    try {
      const res = await apiRequest<{ stories: StudentStory[] }>(`/api/admin/stories/${storyId}`, {
        method: 'DELETE',
      });
      setStories(res.stories);
      showNotice('success', 'Seenaan barataa hayyama Bulchaatiin (Admin) haqameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Hayyama Bulchaa (Admin) malee haquun hin danda\'amu.');
    }
  };

  const handleSaveRegistration = async (draft: RegistrationDraftPayload) => {
    if (isOfflineActive) {
      const now = new Date().toISOString();
      const localReg: StudentRegistrationRecord = {
        id: draft.id || `reg-off-${Date.now()}`,
        studentFullName: draft.studentFullName,
        motherFullName: draft.motherFullName,
        gender: draft.gender,
        studentDob: draft.studentDob,
        fatherDob: draft.fatherDob,
        motherDob: draft.motherDob,
        birthPlace: draft.birthPlace,
        currentAddress: draft.currentAddress,
        livingWith: draft.livingWith,
        familyPhone: draft.familyPhone,
        nationalId: draft.nationalId || `NID-REG-${students.length + registrations.length + 1}`,
        gradeStream: draft.gradeStream,
        section: draft.section,
        studentPhoto: draft.studentPhoto,
        certificateFile: draft.certificateFile,
        birthCertificateFile: draft.birthCertificateFile,
        nationalIdFile: draft.nationalIdFile,
        customFields: draft.customFields,
        notes: draft.notes,
        status: 'saved',
        savedBy: user.fullName,
        createdAt: now,
        updatedAt: now,
      };
      setRegistrations((prev) => {
        const exists = prev.some((r) => r.id === localReg.id);
        return exists ? prev.map((r) => (r.id === localReg.id ? localReg : r)) : [localReg, ...prev];
      });
      queueMutation('/api/staff/registrations/save', 'POST', draft, `Galmee: ${draft.studentFullName}`);
      showNotice('success', `Odeeffannoon ${draft.studentFullName} offline save ta'eera!`);
      return;
    }
    try {
      const res = await apiRequest<{
        registration: StudentRegistrationRecord;
        registrations: StudentRegistrationRecord[];
      }>('/api/staff/registrations/save', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      setRegistrations(res.registrations);
      showNotice(
        'success',
        `Odeeffannoon ${res.registration.studentFullName} save ta'eera! Barataa itti aanu galchuu dandeessa.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Save gochuun hin milkoofne.');
      throw err;
    }
  };

  const handleSubmitRegistrations = async () => {
    if (isOfflineActive) {
      const drafts = registrations.filter((r) => r.status === 'saved');
      const now = new Date().toISOString();
      const newStudents: StudentRecord[] = drafts.map((r, idx) => {
        const n = students.length + idx + 1;
        return {
          id: `stu-reg-${Date.now()}-${idx}`,
          studentCode: `STU-${String(n).padStart(3, '0')}`,
          nationalId: r.nationalId,
          fullName: r.studentFullName,
          gender: r.gender,
          username: `stu.${n}`,
          parentUsername: `maatii.stu.${n}`,
          stream: r.gradeStream,
          section: r.section,
          guardianPhone: r.familyPhone,
          note: r.notes,
          scores: Object.fromEntries(settings.columns.map((c) => [c.id, 0])),
          subjectScores: {},
          conduct: "Baay'ee Gaarii / Very Good",
          conductSem1: 'A',
          createdAt: now,
          updatedAt: now,
        };
      });
      if (newStudents.length > 0) {
        setStudents((prev) => [...prev, ...newStudents]);
      }
      setRegistrations((prev) => prev.map((r) => (r.status === 'saved' ? { ...r, status: 'submitted', updatedAt: now } : r)));
      queueMutation('/api/staff/registrations/submit', 'POST', {}, `Galmee Submit (${drafts.length})`);
      showNotice('success', `Galmeen barattoota ${drafts.length} offline irratti Submit ta'eera.`);
      return;
    }
    try {
      const res = await apiRequest<{
        submittedCount: number;
        registrations: StudentRegistrationRecord[];
        students: StudentRecord[];
        credentials: GeneratedCredential[];
      }>('/api/staff/registrations/submit', {
        method: 'POST',
      });
      setRegistrations(res.registrations);
      setStudents(res.students);
      if (res.credentials && res.credentials.length > 0) {
        setRecentCredentials(res.credentials);
      }
      showNotice(
        'success',
        `Galmeen barattoota ${res.submittedCount} milkaa'inaan Submit ta'ee gara sirnaatti galeera!`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Submit gochuun hin milkoofne.');
      throw err;
    }
  };

  const handleDeleteRegistration = async (regId: string) => {
    if (isOfflineActive) {
      setRegistrations((prev) => prev.filter((r) => r.id !== regId));
      if (!regId.startsWith('reg-off-')) {
        queueMutation(`/api/admin/registrations/${regId}`, 'DELETE', undefined, 'Galmee haqi');
      }
      showNotice('success', 'Galmeen barataa offline haqameera.');
      return;
    }
    try {
      const res = await apiRequest<{ registrations: StudentRegistrationRecord[] }>(
        `/api/admin/registrations/${regId}`,
        { method: 'DELETE' }
      );
      setRegistrations(res.registrations);
      showNotice('success', 'Galmeen barataa hayyama Adminiin haqameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haquun hin milkoofne.');
    }
  };

  const handleSaveEducationLevel = async (payload: {
    stream: GradeStreamKey;
    subjects?: SubjectItem[];
    levelNote?: string;
    studentUpdates?: Array<{
      studentId: string;
      assignStream?: boolean;
      subjectScores: Record<string, number>;
    }>;
    setActive?: boolean;
  }) => {
    if (isOfflineActive) {
      const nextSettings: AppSettings = {
        ...settings,
        activeStream: payload.setActive ? payload.stream : settings.activeStream,
        subjectsByStream: payload.subjects
          ? { ...settings.subjectsByStream, [payload.stream]: payload.subjects }
          : settings.subjectsByStream,
        educationLevelNotes:
          typeof payload.levelNote === 'string'
            ? { ...(settings.educationLevelNotes || {}), [payload.stream]: payload.levelNote }
            : settings.educationLevelNotes,
      };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      if (payload.studentUpdates?.length) {
        setStudents((prev) =>
          prev.map((stu) => {
            const upd = payload.studentUpdates!.find((u) => u.studentId === stu.id);
            if (!upd) return stu;
            return {
              ...stu,
              stream: upd.assignStream ? payload.stream : stu.stream,
              subjectScores: { ...(stu.subjectScores || {}), ...upd.subjectScores },
            };
          })
        );
      }
      queueMutation(
        '/api/staff/education-level',
        'PUT',
        payload,
        `Sadarkaa Barnootaa: ${payload.stream}`
      );
      showNotice('success', 'Sadarkaan barnootaa, gosoonni barnootaa fi qabxiin offline Save ta\'eera!');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings; students: StudentRecord[] }>(
        '/api/staff/education-level',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      setStudents(res.students);
      showNotice('success', 'Sadarkaan barnootaa, gosoonni barnootaa fi qabxiin milkaa\'inaan Save ta\'eera!');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Save gochuun hin milkoofne.');
      throw err;
    }
  };

  const handleSaveSavedLinks = async (links: SavedLinkItem[]) => {
    if (isOfflineActive) {
      const nextSettings = { ...settings, savedLinks: links };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/staff/saved-links', 'PUT', { savedLinks: links }, 'Saved Links');
      showNotice('success', 'Linkiin offline keessatti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings; savedLinks: SavedLinkItem[] }>(
        '/api/staff/saved-links',
        {
          method: 'PUT',
          body: JSON.stringify({ savedLinks: links }),
        }
      );
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'Linkiin sirritti olkaa\'ameera (Saved).');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Link olkaa\'uun hin milkoofne.');
      throw err;
    }
  };

  const handleLogProtocolEvent = async (module: string, action: string, summary: string) => {
    if (isOfflineActive) {
      appendLocalProtocol(module, action, summary, 'offline');
      queueMutation('/api/staff/protocol-logs', 'POST', { module, action, summary, mode: 'offline' }, summary);
      showNotice('success', 'Galmeen Protocol offline irratti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ protocolLogs: ProtocolLogEntry[] }>('/api/staff/protocol-logs', {
        method: 'POST',
        body: JSON.stringify({ module, action, summary, mode: 'online' }),
      });
      setProtocolLogs(res.protocolLogs);
      showNotice('success', 'Galmeen Protocol sarvara irratti mirkanaa\'eera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Galmeessuun hin milkoofne.');
    }
  };

  const handleSaveAcademicEvents = async (
    academicEvents: AcademicEventItem[],
    principalName?: string,
    registrarName?: string
  ) => {
    const payload = { academicEvents, principalName, registrarName };
    if (isOfflineActive) {
      const nextSettings: AppSettings = {
        ...settings,
        academicEvents,
        principalName: principalName ?? settings.principalName,
        registrarName: registrarName ?? settings.registrarName,
      };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/staff/academic-events', 'PUT', payload, `Kalendarii (${academicEvents.length})`);
      showNotice('success', 'Kalendariin & Beeksisa offline olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings; protocolLogs?: ProtocolLogEntry[] }>(
        '/api/staff/academic-events',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      if (res.protocolLogs) setProtocolLogs(res.protocolLogs);
      showNotice('success', 'Kalendariin Barnootaa & Mallattoon milkaa\'inaan Save ta\'eera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Save gochuun hin milkoofne.');
    }
  };

  React.useEffect(() => {
    if ((activeTab !== 'source' && activeTab !== 'security') || isOfflineActive) return;
    void apiRequest<NonNullable<typeof sourceOverview>>('/api/staff/source-overview')
      .then((res) => setSourceOverview(res))
      .catch(() => {
        // silent fallback to client counts
      });
  }, [activeTab, isOfflineActive]);

  const handleSavePaymentConfig = async (config: PaymentConfig) => {
    if (isOfflineActive) {
      const nextSettings = { ...settings, paymentConfig: config };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/admin/payment-config', 'PUT', config, 'Payment Config');
      showNotice('success', 'Herregni Baankii fi TeleBirr offline olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/payment-config', {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', 'Herregni Baankii fi TeleBirr milkaa\'inaan olkaa\'ameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Olkaa\'uun hin milkoofne.');
    }
  };

  const handleSubmitPayment = async (payload: {
    services: PaymentServiceKey[];
    amountEtb: number;
    method: string;
    accountUsed: string;
    referenceCode: string;
    senderAccount: string;
    country: string;
  }) => {
    if (isOfflineActive) {
      const localPay: PaymentRecord = {
        id: `pay-off-${Date.now()}`,
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        services: payload.services,
        amountEtb: payload.amountEtb,
        method: payload.method,
        accountUsed: payload.accountUsed,
        referenceCode: payload.referenceCode,
        senderAccount: payload.senderAccount,
        country: payload.country,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      setPayments((prev) => [localPay, ...prev]);
      setActiveServices((prev) => Array.from(new Set([...prev, ...payload.services])));
      queueMutation('/api/payments/submit', 'POST', payload, `Kaffaltii ${payload.amountEtb} ETB`);
      showNotice('success', `Kaffaltiin (${payload.amountEtb} ETB) offline galmaa'eera.`);
      return;
    }
    try {
      const res = await apiRequest<{
        payment: PaymentRecord;
        payments: PaymentRecord[];
        activeServices: PaymentServiceKey[];
      }>('/api/payments/submit', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setPayments(res.payments);
      setActiveServices(res.activeServices);
      showNotice(
        'success',
        `Kaffaltiin (${res.payment.amountEtb} ETB) mirkanaa'eera! Tajaajilli appilikeeshinii baay'ee Active ta'eera.`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Kaffaltii galchuun hin milkoofne.');
      throw err;
    }
  };

  const handleTogglePaymentStatus = async (
    paymentId: string,
    status: 'active' | 'pending' | 'revoked'
  ) => {
    if (isOfflineActive) {
      setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, status } : p)));
      queueMutation(`/api/admin/payments/${paymentId}`, 'PATCH', { status }, `Payment ${status}`);
      showNotice('success', 'Haalli kaffaltii offline haaromfameera.');
      return;
    }
    try {
      const res = await apiRequest<{ payments: PaymentRecord[] }>(
        `/api/admin/payments/${paymentId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      setPayments(res.payments);
      showNotice('success', 'Haalli kaffaltii haaromfameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haaromsuun hin milkoofne.');
    }
  };

  const handleUpdateUserWalletCredit = async (username: string, amountEtb: number) => {
    if (!isAdmin) return;
    try {
      const res = await apiRequest<{
        settings: AppSettings;
        walletCredits: Record<string, number>;
      }>('/api/admin/wallet/credit', {
        method: 'POST',
        body: JSON.stringify({ username, amountEtb }),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', `Balance fayyadamaa @${username} gara ${amountEtb} ETB tti olkaa'ameera.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Balance sirreessuun hin milkoofne.');
    }
  };

  const handleApplySemesterColumnsTemplate = () => {
    const nextCols = getSemesterAssessmentColumns();
    const nextSettings: AppSettings = {
      ...settings,
      columns: nextCols,
    };
    void handleSaveSettingsObject(
      nextSettings,
      'Foormiin 60% (Class work..Med exam 20%) + Final 40% = 100% hojiirra ooleera.'
    );
  };

  const handleUpdateSubjectScore = (studentId: string, subjectId: string, value: number) => {
    const cleanVal = Math.max(0, Math.round(value * 100) / 100);
    let nextSubjectScores: Record<string, number> = {};
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        nextSubjectScores = { ...(s.subjectScores || {}), [subjectId]: cleanVal };
        return { ...s, subjectScores: nextSubjectScores };
      })
    );
    void handleStudentFieldPersist(studentId, { subjectScores: nextSubjectScores });
  };

  const handleUpdateConduct = (studentId: string, conduct: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, conduct } : s))
    );
    void handleStudentFieldPersist(studentId, { conduct });
  };

  const handleSaveSettingsObject = async (nextSettings: AppSettings, successMsg: string) => {
    setSettings(nextSettings);
    setSettingsDraft(nextSettings);
    if (isOfflineActive) {
      queueMutation('/api/admin/settings', 'PUT', nextSettings);
      showNotice('success', `${successMsg} (Offline)`);
      return;
    }
    setSavingSettings(true);
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(nextSettings),
      });
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      showNotice('success', successMsg);
    } catch (err) {
      queueMutation('/api/admin/settings', 'PUT', nextSettings);
      showNotice('error', err instanceof Error ? err.message : 'Offline keessatti kuufameera.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddCustomLanguage = async (newLang: CustomLanguage) => {
    const nextSettings: AppSettings = {
      ...settings,
      customLanguages: [...(settings.customLanguages || []), newLang],
    };
    await handleSaveSettingsObject(nextSettings, `Afaan haaraan "${newLang.name}" dabalameera.`);
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (isOfflineActive) {
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      setReports((prev) => prev.filter((r) => r.studentId !== studentId));
      setAttendance((prev) => prev.filter((a) => a.studentId !== studentId));
      setActivities((prev) => prev.filter((a) => a.studentId !== studentId));
      setDeletingId(null);
      if (!studentId.startsWith('offline') && !studentId.startsWith('stu-reg-')) {
        queueMutation(`/api/admin/students/${studentId}`, 'DELETE', undefined, 'Barataa haqi');
      }
      showNotice('success', 'Barataan offline haqameera.');
      return;
    }
    try {
      await apiRequest(`/api/admin/students/${studentId}`, { method: 'DELETE' });
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      setReports((prev) => prev.filter((r) => r.studentId !== studentId));
      setAttendance((prev) => prev.filter((a) => a.studentId !== studentId));
      setActivities((prev) => prev.filter((a) => a.studentId !== studentId));
      setDeletingId(null);
      showNotice('success', 'Barataan haqameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haquun hin milkoofne.');
    }
  };

  const handleClearAllStudents = async () => {
    if (isOfflineActive) {
      setStudents([]);
      setReports([]);
      setAttendance([]);
      setActivities([]);
      setRecentCredentials([]);
      setConfirmClearAll(false);
      queueMutation('/api/admin/students/clear-all', 'POST', {}, 'Barattoota hunda haqi');
      showNotice('success', 'Barattoonni hundumtuu offline haqamaniiru.');
      return;
    }
    try {
      await apiRequest('/api/admin/students/clear-all', { method: 'POST' });
      setStudents([]);
      setReports([]);
      setAttendance([]);
      setActivities([]);
      setRecentCredentials([]);
      setConfirmClearAll(false);
      showNotice('success', 'Barattoonni hundumtuu haqamaniiru.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleResetStudentPassword = async (studentId: string) => {
    try {
      const res = await apiRequest<{ credential: GeneratedCredential }>(
        `/api/admin/students/${studentId}/reset-password`,
        { method: 'POST', body: JSON.stringify({}) }
      );
      setRecentCredentials((prev) => [
        res.credential,
        ...prev.filter((c) => c.studentId !== studentId),
      ]);
      showNotice(
        'success',
        `${res.credential.fullName}: Barataa (${res.credential.temporaryPassword}) · Maatii (${res.credential.parentTemporaryPassword})`
      );
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleResetAllPasswords = async () => {
    try {
      const res = await apiRequest<{ credentials: GeneratedCredential[] }>(
        '/api/admin/students/reset-all-passwords',
        { method: 'POST' }
      );
      setRecentCredentials(res.credentials);
      showNotice('success', 'Barattootaa fi maatii hundumaaf jechi darbii haaraan qophaa\'eera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleMarkAttendance = async (
    studentId: string,
    status: AttendanceStatus,
    note?: string
  ) => {
    const payload = {
      studentId,
      date: attendanceDate,
      status,
      note: note ?? '',
    };
    const updateLocalAttendance = () => {
      setAttendance((prev) => {
        const filtered = prev.filter((a) => !(a.studentId === studentId && a.date === attendanceDate));
        return [
          ...filtered,
          {
            id: `att-${studentId}-${attendanceDate}`,
            studentId,
            date: attendanceDate,
            status,
            note: note ?? '',
            markedBy: user.fullName,
            updatedAt: new Date().toISOString(),
          },
        ];
      });
      if (status === 'online') {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId
              ? { ...s, lastOnlineAt: new Date().toISOString(), onlineCheckInDate: attendanceDate }
              : s
          )
        );
      }
    };

    if (isOfflineActive) {
      updateLocalAttendance();
      queueMutation('/api/staff/attendance', 'POST', payload);
      return;
    }

    try {
      const res = await apiRequest<{ attendance: AttendanceRecord[] }>('/api/staff/attendance', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAttendance(res.attendance);
      if (status === 'online') {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId
              ? { ...s, lastOnlineAt: new Date().toISOString(), onlineCheckInDate: attendanceDate }
              : s
          )
        );
      }
    } catch (err) {
      updateLocalAttendance();
      queueMutation('/api/staff/attendance', 'POST', payload);
      showNotice('error', err instanceof Error ? err.message : 'Offline keessatti kuufameera.');
    }
  };

  const handleBulkAttendance = async (status: AttendanceStatus) => {
    if (students.length === 0) return;
    const payload = {
      date: attendanceDate,
      status,
      note: bulkAttNote.trim(),
    };
    const applyLocalBulk = () => {
      const nowIso = new Date().toISOString();
      setAttendance((prev) => {
        const otherDates = prev.filter((a) => a.date !== attendanceDate);
        const created: AttendanceRecord[] = students.map((s) => ({
          id: `att-${s.id}-${attendanceDate}`,
          studentId: s.id,
          date: attendanceDate,
          status,
          note: bulkAttNote.trim(),
          markedBy: user.fullName,
          updatedAt: nowIso,
        }));
        return [...otherDates, ...created];
      });
      if (status === 'online') {
        setStudents((prev) =>
          prev.map((s) => ({ ...s, lastOnlineAt: nowIso, onlineCheckInDate: attendanceDate }))
        );
      }
    };

    if (isOfflineActive) {
      applyLocalBulk();
      queueMutation('/api/staff/attendance-bulk', 'POST', payload);
      showNotice('success', 'Hirmaannaan barattoota hundumaa offline irratti guutameera.');
      return;
    }

    try {
      const res = await apiRequest<{ attendance: AttendanceRecord[]; updatedCount: number }>(
        '/api/staff/attendance-bulk',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setAttendance(res.attendance);
      if (status === 'online') {
        const nowIso = new Date().toISOString();
        setStudents((prev) =>
          prev.map((s) => ({ ...s, lastOnlineAt: nowIso, onlineCheckInDate: attendanceDate }))
        );
      }
      showNotice('success', `Hirmaannaan barattoota ${res.updatedCount} online irratti guutameera.`);
    } catch (err) {
      applyLocalBulk();
      queueMutation('/api/staff/attendance-bulk', 'POST', payload);
      showNotice('error', err instanceof Error ? err.message : 'Offline keessatti kuufameera.');
    }
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = activityStudentId || students[0]?.id;
    if (!targetId || !activitySummary.trim()) return;
    const payload = {
      studentId: targetId,
      category: activityCategory,
      summary: activitySummary.trim(),
    };
    if (isOfflineActive) {
      const stu = students.find((s) => s.id === targetId);
      const localAct: ActivityLogEntry = {
        id: `act-off-${Date.now()}`,
        studentId: targetId,
        studentName: stu?.fullName || 'Barataa',
        authorName: user.fullName,
        authorRole: user.role === 'teacher' ? 'teacher' : 'admin',
        category: activityCategory,
        summary: payload.summary,
        createdAt: new Date().toISOString(),
      };
      setActivities((prev) => [localAct, ...prev]);
      setActivitySummary('');
      queueMutation('/api/staff/activities', 'POST', payload, `Sochii: ${localAct.studentName}`);
      showNotice('success', 'Sochiin barataa offline galmaa\'eera.');
      return;
    }
    try {
      const res = await apiRequest<{ activity: ActivityLogEntry }>('/api/staff/activities', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setActivities((prev) => [res.activity, ...prev]);
      setActivitySummary('');
      showNotice('success', 'Sochiin barataa galmaa\'eera (Maatiif ni mul\'ata).');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Galmeessuun hin milkoofne.');
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim()) return;
    const payload = {
      fullName: newTeacherName.trim(),
      subject: newTeacherSubject.trim(),
      phone: newTeacherPhone.trim(),
    };
    if (isOfflineActive) {
      const n = teachers.length + 1;
      const now = new Date().toISOString();
      const localTeacher: TeacherRecord = {
        id: `tch-off-${Date.now()}`,
        teacherCode: `TCH-${String(n).padStart(3, '0')}`,
        fullName: payload.fullName,
        username: `bars.${n}`,
        subject: payload.subject || settings.subjectName,
        phone: payload.phone,
        createdAt: now,
        updatedAt: now,
      };
      setTeachers((prev) => [...prev, localTeacher]);
      setNewTeacherName('');
      setNewTeacherPhone('');
      queueMutation('/api/admin/teachers', 'POST', payload, `Barsiisaa: ${localTeacher.fullName}`);
      showNotice('success', `Barsiisaan ${localTeacher.fullName} offline dabalamaniiru.`);
      return;
    }
    try {
      const res = await apiRequest<{
        teacher: TeacherRecord;
        credential: GeneratedTeacherCredential;
      }>('/api/admin/teachers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setTeachers((prev) => [...prev, res.teacher]);
      setRecentTeacherCreds((prev) => [res.credential, ...prev]);
      setNewTeacherName('');
      setNewTeacherPhone('');
      showNotice('success', `Barsiisaan ${res.teacher.fullName} dabalamaniiru.`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Barsiisaa dabaluun hin milkoofne.');
    }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    if (isOfflineActive) {
      setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      if (!teacherId.startsWith('tch-off-')) {
        queueMutation(`/api/admin/teachers/${teacherId}`, 'DELETE', undefined, 'Barsiisaa haqi');
      }
      showNotice('success', 'Barsiisaan offline haqameera.');
      return;
    }
    try {
      await apiRequest(`/api/admin/teachers/${teacherId}`, { method: 'DELETE' });
      setTeachers((prev) => prev.filter((t) => t.id !== teacherId));
      showNotice('success', 'Barsiisaan haqameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haquun hin milkoofne.');
    }
  };

  const handleResetTeacherPassword = async (teacherId: string) => {
    try {
      const res = await apiRequest<{ credential: GeneratedTeacherCredential }>(
        `/api/admin/teachers/${teacherId}/reset-password`,
        { method: 'POST' }
      );
      setRecentTeacherCreds((prev) => [
        res.credential,
        ...prev.filter((c) => c.teacherId !== teacherId),
      ]);
      showNotice('success', `Password haaraan ${res.credential.fullName}: ${res.credential.temporaryPassword}`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleDeleteTeacherConduct = async (conductId: string) => {
    if (isOfflineActive) {
      setTeacherConducts((prev) => prev.filter((c) => c.id !== conductId));
      if (!conductId.startsWith('tc-off-')) {
        queueMutation(`/api/admin/teacher-conducts/${conductId}`, 'DELETE', undefined, 'Naamusa barsiisaa haqi');
      }
      showNotice('success', 'Galmeen naamusa barsiisaa offline haqameera.');
      return;
    }
    try {
      const res = await apiRequest<{ teacherConducts: TeacherConductRecord[] }>(
        `/api/admin/teacher-conducts/${conductId}`,
        { method: 'DELETE' }
      );
      setTeacherConducts(res.teacherConducts);
      showNotice('success', 'Galmeen naamusa barsiisaa hayyama Adminiin haqameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Haquun hin milkoofne.');
    }
  };

  const sendChatMessage = async (
    targetStudentId: string,
    textRaw: string,
    audioDataUrl?: string,
    audioDurationSec?: number
  ) => {
    const text = textRaw.trim();
    if (!text && !audioDataUrl) return;
    if (isOfflineActive) {
      const now = new Date().toISOString();
      const flagged = detectBadChatContent(text, settings.chatBannedWords);
      const stu = students.find((s) => s.id === targetStudentId);
      const localMsg: ChatMessage = {
        id: `chat-off-${Date.now()}`,
        studentId: targetStudentId,
        studentName: stu?.fullName || (targetStudentId === 'all' ? 'Hundumaaf' : ''),
        senderName: user.fullName,
        senderRole: user.role,
        text: text || (audioDataUrl ? 'Ergaa Sagalee (Voice Note)' : ''),
        messageType: audioDataUrl ? 'voice' : 'text',
        audioDataUrl,
        audioDurationSec,
        flaggedBad: flagged.isBad,
        flaggedReason: flagged.isBad ? flagged.matchedTerms.join(', ') : undefined,
        createdAt: now,
      };
      setChats((prev) => [...prev, localMsg]);
      if (flagged.isBad) {
        const localTC: TeacherConductRecord = {
          id: `tc-off-${Date.now()}`,
          teacherId: user.id,
          teacherName: user.fullName,
          username: user.username,
          type: 'bad',
          title: 'Haasaa Hin Malle Chatti Irratti (Offline)',
          description: `Jechoonni hin malle argamaniiru: ${flagged.matchedTerms.join(', ')}`,
          messageText: text,
          incidentDate: now.slice(0, 10),
          createdAt: now,
        };
        setTeacherConducts((prev) => [localTC, ...prev]);
      }
      queueMutation(
        '/api/admin/chat',
        'POST',
        { studentId: targetStudentId, text, audioDataUrl, audioDurationSec },
        'Ergaa Chatti / Voice'
      );
      return;
    }
    setSendingChat(true);
    try {
      const res = await apiRequest<{
        message: ChatMessage;
        flaggedBad?: boolean;
        teacherIncident?: TeacherConductRecord | null;
        teacherConducts?: TeacherConductRecord[];
      }>('/api/admin/chat', {
        method: 'POST',
        body: JSON.stringify({
          studentId: targetStudentId,
          text,
          audioDataUrl,
          audioDurationSec,
        }),
      });
      setChats((prev) => [...prev, res.message]);
      if (res.teacherConducts) {
        setTeacherConducts(res.teacherConducts);
      }
      if (res.flaggedBad) {
        showNotice(
          'error',
          'Hubachiisa: Ergaan chatti kun jecha hin malle waan qabuuf ofumaan Galmee Naamusa Barsiisaa jalatti galmaa\'eera!'
        );
      }
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Ergaan hin deemne.');
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() && !chatAudio) return;
    await sendChatMessage(chatTargetId, chatInput, chatAudio || undefined, chatAudioDur || undefined);
    setChatInput('');
    setChatAudio('');
    setChatAudioDur(0);
  };

  const handleSaveEditAll = async (payload: {
    students: Array<Partial<StudentRecord> & { id: string }>;
    teachers?: Array<Partial<TeacherRecord> & { id: string }>;
    deleteStudentIds?: string[];
  }) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      if (payload.deleteStudentIds && payload.deleteStudentIds.length > 0) {
        const delSet = new Set(payload.deleteStudentIds);
        setStudents((prev) => prev.filter((s) => !delSet.has(s.id)));
      }
      if (payload.students.length > 0) {
        const patchMap = new Map(payload.students.map((p) => [p.id, p]));
        setStudents((prev) =>
          prev.map((s) => (patchMap.has(s.id) ? { ...s, ...patchMap.get(s.id) } : s))
        );
      }
      if (payload.teachers && payload.teachers.length > 0) {
        const tMap = new Map(payload.teachers.map((p) => [p.id, p]));
        setTeachers((prev) =>
          prev.map((tr) => (tMap.has(tr.id) ? { ...tr, ...tMap.get(tr.id) } : tr))
        );
      }
      queueMutation('/api/staff/edit-all', 'PUT', payload, 'Edit All Bulk Update');
      setAutoSaveState('saved');
      showNotice('success', 'Edit All offline irratti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{
        students: StudentRecord[];
        teachers: TeacherRecord[];
        sufficientLogs?: SufficientWorkLog[];
      }>('/api/staff/edit-all', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setStudents(res.students);
      setTeachers(res.teachers);
      if (res.sufficientLogs) setSufficientLogs(res.sufficientLogs);
      setAutoSaveState('saved');
      showNotice('success', 'Jijjiiramni Edit All hunduu milkaa\'inaan olkaa\'ameera!');
    } catch (err) {
      setAutoSaveState('idle');
      showNotice('error', err instanceof Error ? err.message : 'Edit All olkaa\'uun hin milkoofne.');
      throw err;
    }
  };

  const handleQuickAddStudent = async (
    fullName: string,
    nationalId?: string,
    gender: StudentGender = 'M'
  ) => {
    const payload = { fullName, nationalId: nationalId || '', gender };
    if (isOfflineActive) {
      const n = students.length + 1;
      const now = new Date().toISOString();
      const localStu: StudentRecord = {
        id: `offline-stu-${Date.now()}`,
        studentCode: `STU-${String(n).padStart(3, '0')}`,
        nationalId: nationalId || `NID-${String(1000 + n)}`,
        fullName,
        gender,
        username: `stu.${n}`,
        parentUsername: `maatii.stu.${n}`,
        stream: settings.activeStream,
        scores: Object.fromEntries(settings.columns.map((c) => [c.id, 0])),
        subjectScores: {},
        conduct: "Baay'ee Gaarii / Very Good",
        conductSem1: 'A',
        absencesSem1: 0,
        absencesSem2: 0,
        createdAt: now,
        updatedAt: now,
      };
      setStudents((prev) => [...prev, localStu]);
      queueMutation('/api/admin/students', 'POST', payload, `Edit All Add: ${fullName}`);
      return;
    }
    const res = await apiRequest<{ student: StudentRecord; credential: GeneratedCredential }>(
      '/api/admin/students',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    setStudents((prev) => [...prev, res.student]);
    setRecentCredentials((prev) => [res.credential, ...prev]);
    showNotice('success', `Barataan ${res.student.fullName} dabalameera.`);
  };

  const handleNidScanAttendance = async (payload: {
    date: string;
    roomName: string;
    maxDistanceMeters: number;
    centerLat?: number;
    centerLng?: number;
    autoMarkAbsentRemaining: boolean;
    scannedIds: Array<{
      nationalId: string;
      studentId?: string;
      distanceMeters?: number;
      status?: string;
      note?: string;
    }>;
  }) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      queueMutation('/api/staff/nid/scan-attendance', 'POST', payload, 'NID Classroom Scan');
      setAutoSaveState('saved');
      showNotice('success', 'NID Scan offline keessatti galmaa\'eera.');
      return;
    }
    const res = await apiRequest<{
      attendance: AttendanceRecord[];
      recordEvents?: RecordEventItem[];
      sufficientLogs?: SufficientWorkLog[];
      presentCount?: number;
      permissionCount?: number;
      absentCount?: number;
      summary?: { presentCount: number; permissionCount: number; absentCount: number };
    }>('/api/staff/nid/scan-attendance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAttendance(res.attendance);
    if (res.recordEvents) setRecordEvents(res.recordEvents);
    if (res.sufficientLogs) setSufficientLogs(res.sufficientLogs);
    setAutoSaveState('saved');
    const pCount = res.summary?.presentCount ?? res.presentCount ?? 0;
    const permCount = res.summary?.permissionCount ?? res.permissionCount ?? 0;
    const aCount = res.summary?.absentCount ?? res.absentCount ?? 0;
    showNotice(
      'success',
      `NID Scan xumurameera: Present ✓ (${pCount}) · Permission (${permCount}) · Absent (${aCount})`
    );
  };

  const handleNidImportAttendance = async (
    date: string,
    rows: Array<{ key: string; status: string; note?: string }>
  ) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      queueMutation('/api/staff/nid/attendance-import', 'POST', { date, rows }, 'Attendance Copy-Paste');
      setAutoSaveState('saved');
      showNotice('success', 'Attendance offline keessatti olkaa\'ameera.');
      return;
    }
    const res = await apiRequest<{
      attendance: AttendanceRecord[];
      matchedCount?: number;
      updatedCount?: number;
      unmatchedKeys?: string[];
      sufficientLogs?: SufficientWorkLog[];
    }>('/api/staff/nid/attendance-import', {
      method: 'POST',
      body: JSON.stringify({ date, rows }),
    });
    setAttendance(res.attendance);
    if (res.sufficientLogs) setSufficientLogs(res.sufficientLogs);
    setAutoSaveState('saved');
    const total = res.matchedCount ?? res.updatedCount ?? rows.length;
    showNotice('success', `✓ Hirmaannaan barattoota ${total} galmaa'eera.`);
  };

  const handleDeleteAttendanceRow = async (attendanceId: string) => {
    if (isOfflineActive) {
      setAttendance((prev) => prev.filter((a) => a.id !== attendanceId));
      queueMutation(`/api/staff/attendance/${attendanceId}`, 'DELETE', undefined, 'Delete Attendance');
      return;
    }
    const res = await apiRequest<{ attendance: AttendanceRecord[] }>(
      `/api/staff/attendance/${attendanceId}`,
      { method: 'DELETE' }
    );
    setAttendance(res.attendance);
  };

  const handleAddRecordEvent = async (payload: {
    scope: RecordEventScope;
    eventType: RecordEventType;
    studentId?: string;
    personName?: string;
    title: string;
    description: string;
    location: string;
  }) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const localEv: RecordEventItem = {
        id: `ev-off-${Date.now()}`,
        scope: payload.scope,
        eventType: payload.eventType,
        studentId: payload.studentId,
        personName: payload.personName || 'Barataa / Hawaasa',
        title: payload.title,
        description: payload.description,
        location: payload.location,
        eventDate: now.toISOString().slice(0, 10),
        exactTime: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
        recordedBy: user.fullName,
        createdAt: now.toISOString(),
      };
      setRecordEvents((prev) => [localEv, ...prev]);
      queueMutation('/api/staff/record-events', 'POST', payload, `Record Event: ${payload.title}`);
      setAutoSaveState('saved');
      showNotice('success', 'Record Event offline galmaa\'eera.');
      return;
    }
    const res = await apiRequest<{ recordEvents: RecordEventItem[] }>('/api/staff/record-events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setRecordEvents(res.recordEvents);
    setAutoSaveState('saved');
    showNotice('success', 'Record Event sirriitti galmaa\'eera.');
  };

  const handleDeleteRecordEvent = async (id: string) => {
    if (!isAdmin) return;
    if (isOfflineActive) {
      setRecordEvents((prev) => prev.filter((e) => e.id !== id));
      queueMutation(`/api/admin/record-events/${id}`, 'DELETE', undefined, 'Delete Record Event');
      return;
    }
    const res = await apiRequest<{ recordEvents: RecordEventItem[] }>(
      `/api/admin/record-events/${id}`,
      { method: 'DELETE' }
    );
    setRecordEvents(res.recordEvents);
    showNotice('success', 'Galmeen Record Event haqameera.');
  };

  const handleUnblockAppEnter = async (key: string) => {
    if (!isAdmin) return;
    const res = await apiRequest<{
      appEnterAlerts: AppEnterAlert[];
      loginSecurityStates?: Record<string, LoginSecurityState>;
    }>(`/api/admin/app-enter/${encodeURIComponent(key)}/unblock`, { method: 'POST' });
    setAppEnterAlerts(res.appEnterAlerts);
    if (res.loginSecurityStates) setLoginSecurityStates(res.loginSecurityStates);
    showNotice('success', `Fayyadamaan (${key}) hayyama Adminiin banameera (Unblocked).`);
  };

  const handleResolveAppEnter = async (id: string) => {
    if (!isAdmin) return;
    const res = await apiRequest<{ appEnterAlerts: AppEnterAlert[] }>(
      `/api/admin/app-enter/${encodeURIComponent(id)}/resolve`,
      { method: 'POST' }
    );
    setAppEnterAlerts(res.appEnterAlerts);
  };

  const handleUpdateFunnyConfig = async (next: FunnyConfig) => {
    if (!isAdmin) return;
    setAutoSaveState('saving');
    const nextSettings = { ...settings, funnyConfig: next };
    setSettings(nextSettings);
    setSettingsDraft(nextSettings);
    if (isOfflineActive) {
      queueMutation('/api/admin/funny-config', 'PUT', next, 'Funny Hub Config');
      setAutoSaveState('saved');
      showNotice('success', 'Qindaa\'inni Funny offline olkaa\'ameera.');
      return;
    }
    const res = await apiRequest<{ settings: AppSettings }>('/api/admin/funny-config', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
    setSettings(res.settings);
    setSettingsDraft(res.settings);
    setAutoSaveState('saved');
    showNotice('success', 'Qindaa\'inni Funny Hub haaromfameera.');
  };

  const handleSaveNeteNotes = async (notes: NeteNoteItem[]) => {
    setAutoSaveState('saving');
    setNeteNotes(notes);
    if (isOfflineActive) {
      queueMutation('/api/staff/nete-notes', 'PUT', { notes }, 'Nete Notes Save');
      setAutoSaveState('saved');
      return;
    }
    const res = await apiRequest<{ neteNotes: NeteNoteItem[] }>('/api/staff/nete-notes', {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    });
    setNeteNotes(res.neteNotes);
    setAutoSaveState('saved');
  };

  const handleSaveUnifiedStudentProfile = async (payload: UnifiedStudentProfileSavePayload) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      const now = new Date().toISOString();
      setStudents((prev) =>
        prev.map((s) =>
          s.id === payload.studentId
            ? {
                ...s,
                fullName: payload.fullName,
                gender: payload.gender,
                nationalId: payload.nationalId,
                studentCode: payload.studentCode,
                stream: payload.stream,
                section: payload.section,
                guardianPhone: payload.guardianPhone,
                conduct: payload.conduct,
                conductSem1: payload.conductSem1 || undefined,
                conductSem2: payload.conductSem2 || undefined,
                absencesSem1: payload.absencesSem1,
                absencesSem2: payload.absencesSem2,
                note: payload.note,
                rosterNotes: payload.rosterNotes,
                customInfo: payload.customInfo,
                updatedAt: now,
              }
            : s
        )
      );
      queueMutation(
        `/api/staff/profile-edit/student/${payload.studentId}`,
        'PUT',
        payload,
        `Profile Edit: ${payload.fullName}`
      );
      setAutoSaveState('saved');
      showNotice('success', `Profile barataa ${payload.fullName} offline irratti olkaa'ameera.`);
      return;
    }
    try {
      const res = await apiRequest<{
        student: StudentRecord;
        students: StudentRecord[];
        registrations?: StudentRegistrationRecord[];
        sufficientLogs?: SufficientWorkLog[];
      }>(`/api/staff/profile-edit/student/${payload.studentId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setStudents(res.students);
      if (res.registrations) setRegistrations(res.registrations);
      if (res.sufficientLogs) setSufficientLogs(res.sufficientLogs);
      setAutoSaveState('saved');
      showNotice('success', `Profile barataa ${res.student.fullName} bakka tokkotti olkaa'ameera.`);
    } catch (err) {
      setAutoSaveState('idle');
      showNotice('error', err instanceof Error ? err.message : 'Profile olkaa\'uun hin milkoofne.');
      throw err;
    }
  };

  const handleSaveMyProfile = async (payload: MyProfileSavePayload) => {
    setAutoSaveState('saving');
    if (isOfflineActive) {
      onUserUpdated({ ...user, fullName: payload.fullName });
      const nextSettings: AppSettings = {
        ...settings,
        ...(isAdmin && payload.appOwnerName !== undefined ? { appOwnerName: payload.appOwnerName } : {}),
        ...(payload.schoolName !== undefined ? { schoolName: payload.schoolName } : {}),
        ...(payload.principalName !== undefined ? { principalName: payload.principalName } : {}),
        ...(payload.registrarName !== undefined ? { registrarName: payload.registrarName } : {}),
        ...(payload.teacherName !== undefined ? { teacherName: payload.teacherName } : {}),
        ...(payload.subjectName !== undefined ? { subjectName: payload.subjectName } : {}),
        ...(payload.gradeLevel !== undefined ? { gradeLevel: payload.gradeLevel } : {}),
        ...(payload.academicYear !== undefined ? { academicYear: payload.academicYear } : {}),
        ...(payload.reportDate !== undefined ? { reportDate: payload.reportDate } : {}),
      };
      setSettings(nextSettings);
      setSettingsDraft(nextSettings);
      queueMutation('/api/staff/my-profile', 'PUT', payload, `My Profile: ${payload.fullName}`);
      setAutoSaveState('saved');
      showNotice('success', 'Profile koo offline irratti olkaa\'ameera.');
      return;
    }
    try {
      const res = await apiRequest<{
        user: AuthUser;
        token: string;
        settings: AppSettings;
        teachers: TeacherRecord[];
      }>('/api/staff/my-profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      if (res.token) setAuthToken(res.token);
      onUserUpdated(res.user);
      setSettings(res.settings);
      setSettingsDraft(res.settings);
      if (res.teachers) setTeachers(res.teachers);
      setAutoSaveState('saved');
      showNotice('success', 'Profile koo fi Abbaan Appilikeeshinii haaromfameera.');
    } catch (err) {
      setAutoSaveState('idle');
      showNotice('error', err instanceof Error ? err.message : 'Profile haaromsuun hin milkoofne.');
      throw err;
    }
  };

  const handleSaveTeachersBulkFromProfile = async (
    teacherUpdates: Array<Partial<TeacherRecord> & { id: string }>
  ) => {
    await handleSaveEditAll({ students: [], teachers: teacherUpdates });
  };

  const handleQuickAddWorkerFromProfile = async (payload: {
    fullName: string;
    subject: string;
    phone?: string;
    roleTitle?: string;
    department?: string;
  }) => {
    if (isOfflineActive) {
      const n = teachers.length + 1;
      const now = new Date().toISOString();
      const localTeacher: TeacherRecord = {
        id: `tch-off-${Date.now()}`,
        teacherCode: `TCH-${String(n).padStart(3, '0')}`,
        fullName: payload.fullName,
        username: `bars.${n}`,
        subject: payload.subject || settings.subjectName,
        roleTitle: payload.roleTitle || 'Barsiisaa',
        department: payload.department || '',
        status: 'active',
        phone: payload.phone || '',
        createdAt: now,
        updatedAt: now,
      };
      setTeachers((prev) => [...prev, localTeacher]);
      queueMutation('/api/admin/teachers', 'POST', payload, `Hojjetaa: ${localTeacher.fullName}`);
      showNotice('success', `${localTeacher.fullName} offline irratti dabalameera.`);
      return;
    }
    const res = await apiRequest<{
      teacher: TeacherRecord;
      credential: GeneratedTeacherCredential;
    }>('/api/admin/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setTeachers((prev) => [...prev, res.teacher]);
    setRecentTeacherCreds((prev) => [res.credential, ...prev]);
    showNotice('success', `Hojjetaan ${res.teacher.fullName} milkaa'inaan dabalameera.`);
  };

  const handleSaveCustomMenuTitles = async (customMenuTitles: Record<string, string>) => {
    const cleanMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(customMenuTitles)) {
      if (v && v.trim()) cleanMap[k] = v.trim();
    }
    if (isOfflineActive) {
      const next = { ...settings, customMenuTitles: cleanMap };
      setSettings(next);
      setSettingsDraft(next);
      queueMutation('/api/admin/menu-labels', 'PUT', { customMenuTitles: cleanMap }, 'Menu Names');
      showNotice('success', 'Maqaan tarree Menu offline irratti olkaa\'ameera.');
      return;
    }
    const res = await apiRequest<{ settings: AppSettings }>('/api/admin/menu-labels', {
      method: 'PUT',
      body: JSON.stringify({ customMenuTitles: cleanMap }),
    });
    setSettings(res.settings);
    setSettingsDraft(res.settings);
    showNotice('success', 'Maqaan tarree Menu sirriitti haaromfameera.');
  };

  const handleLogSufficientWork = async (payload: {
    category: SufficientWorkCategory;
    actionTitle: string;
    details: string;
    subject: string;
    classStream: string;
    studentsAffected: number;
    evidenceNote?: string;
  }) => {
    const res = await apiRequest<{
      entry: SufficientWorkLog;
      sufficientLogs: SufficientWorkLog[];
    }>('/api/staff/sufficient/log-work', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSufficientLogs(res.sufficientLogs);
    showNotice('success', `Hojiin "${res.entry.title}" Sufficient keessatti galmaa'eera (+${res.entry.pointsEarned} pts).`);
  };

  const handleVerifySufficientLog = async (
    logId: string,
    status: 'verified' | 'flagged',
    reason?: string
  ) => {
    const res = await apiRequest<{
      log: SufficientWorkLog;
      sufficientLogs: SufficientWorkLog[];
    }>(`/api/admin/sufficient/${encodeURIComponent(logId)}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status, reason }),
    });
    setSufficientLogs(res.sufficientLogs);
    showNotice(
      status === 'verified' ? 'success' : 'error',
      status === 'verified'
        ? `Hojiin "${res.log.title}" mirkanaa'eera ✓`
        : `Hojiin "${res.log.title}" shakkii corruption irratti flag ta'eera ⚠`
    );
  };

  const handleVerifySufficientChain = async () => {
    return apiRequest<{ intact: boolean; totalEntries: number; brokenIds: string[] }>(
      '/api/staff/sufficient/verify-chain'
    );
  };

  const handleFetchServerHealth = async () => {
    const res = await apiRequest<{ metrics: ServerHealthMetrics }>('/api/admin/server-health');
    return res.metrics;
  };

  const handleDownloadSchoolBackup = async () => {
    const data = await apiRequest<Record<string, unknown>>('/api/admin/backup-export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mite-eco-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showNotice('success', 'Backup guutuu mana barumsaa (.json) milkaa\'inaan buufameera.');
  };

  const handleSaveUpdatePrefs = async (prefs: {
    autoSyncOnOnline: boolean;
    autoUpdateIntervalMin: number;
  }) => {
    await handleSaveSettingsObject(
      { ...settings, ...prefs },
      'Qindaa\'inni Auto-Sync fi Update Schedule olkaa\'ameera.'
    );
  };

  const handleRefreshDashboardAll = async () => {
    if (isOfflineActive) return;
    const refreshed = await apiRequest<{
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
    }>('/api/admin/dashboard');
    setSettings(refreshed.settings);
    setSettingsDraft(refreshed.settings);
    setTeachers(refreshed.teachers);
    setStudents(refreshed.students);
    setAttendance(refreshed.attendance);
    setActivities(refreshed.activities);
    setReports(refreshed.errorReports);
    setChats(refreshed.chatMessages);
    if (refreshed.stories) setStories(refreshed.stories);
    if (refreshed.teacherConducts) setTeacherConducts(refreshed.teacherConducts);
    if (refreshed.payments) setPayments(refreshed.payments);
    if (refreshed.activeServices) setActiveServices(refreshed.activeServices);
    if (refreshed.balanceStatus) setBalanceStatus(refreshed.balanceStatus);
    if (refreshed.libraryItems) setLibraryItems(refreshed.libraryItems);
    if (refreshed.registrations) setRegistrations(refreshed.registrations);
    if (refreshed.protocolLogs) setProtocolLogs(refreshed.protocolLogs);
    if (refreshed.recordEvents) setRecordEvents(refreshed.recordEvents);
    if (refreshed.appEnterAlerts) setAppEnterAlerts(refreshed.appEnterAlerts);
    if (refreshed.neteNotes) setNeteNotes(refreshed.neteNotes);
    if (refreshed.loginSecurityStates) setLoginSecurityStates(refreshed.loginSecurityStates);
    if (refreshed.sufficientLogs) setSufficientLogs(refreshed.sufficientLogs);
  };

  const handleResolveReport = async (
    report: ErrorReport,
    status: 'resolved' | 'rejected'
  ) => {
    const replyText =
      replyMap[report.id] ||
      (status === 'resolved'
        ? 'Qabxiin kee sirreeffameera.'
        : 'Ilaalamee qabxiin sirrii ta\'uun mirkanaa\'eera.');
    const scoreInput = fixScoreMap[report.id];
    const updatedScore =
      status === 'resolved' && scoreInput !== undefined && scoreInput !== ''
        ? Number(scoreInput)
        : undefined;
    const payload = { status, adminReply: replyText, updatedScore };

    if (isOfflineActive) {
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id
            ? { ...r, status, adminReply: replyText, resolvedAt: new Date().toISOString() }
            : r
        )
      );
      if (updatedScore !== undefined && !Number.isNaN(updatedScore)) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === report.studentId
              ? { ...s, scores: { ...s.scores, [report.columnId]: updatedScore } }
              : s
          )
        );
      }
      queueMutation(`/api/admin/error-reports/${report.id}`, 'PATCH', payload, `Komii: ${report.studentName}`);
      showNotice('success', 'Komichi offline keessatti sirreeffameera.');
      return;
    }
    try {
      const res = await apiRequest<{ report: ErrorReport; students: StudentRecord[] }>(
        `/api/admin/error-reports/${report.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      setReports((prev) => prev.map((r) => (r.id === report.id ? res.report : r)));
      setStudents(res.students);
      showNotice('success', status === 'resolved' ? 'Komichi sirreeffameera.' : 'Deebiin ergameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Dogongora uumame.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSaveSettingsObject(settingsDraft, 'Qindaa\'inni (Settings) olkaa\'ameera.');
  };

  const handleUpdateAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ ok: boolean; user?: AuthUser; token?: string }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: adminCurrentPass,
            newUsername: isAdmin ? adminNewUsername : undefined,
            newPassword: adminNewPass,
          }),
        }
      );
      if (res.user) onUserUpdated(res.user);
      setAdminCurrentPass('');
      setAdminNewPass('');
      showNotice('success', 'Eenyummaan haaromfameera.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Jijjiiruun hin milkoofne.');
    }
  };

  const customLangs = settings.customLanguages || [];
  const t = (key: Parameters<typeof translate>[1]) => translate(lang, key, customLangs);

  const unresolvedAppEnterCount = useMemo(
    () => appEnterAlerts.filter((a) => !a.resolved).length,
    [appEnterAlerts]
  );

  const corruptionFlagCount = useMemo(
    () => sufficientLogs.filter((l) => l.verificationStatus === 'flagged' || (l.corruptionFlag && l.verificationStatus !== 'verified')).length,
    [sufficientLogs]
  );

  const rawNavItems: { id: AdminTab; defaultLabel: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'gradebook', defaultLabel: t('gradebook'), icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'sufficient', defaultLabel: t('sufficientMenu'), icon: <ShieldCheck className="w-4 h-4" />, badge: corruptionFlagCount > 0 ? corruptionFlagCount : undefined },
    { id: 'profile_edit', defaultLabel: t('profileEditMenu'), icon: <User className="w-4 h-4" /> },
    { id: 'edit_all', defaultLabel: t('editAllMenu'), icon: <Edit3 className="w-4 h-4" /> },
    { id: 'nid', defaultLabel: t('nidMenu'), icon: <QrCode className="w-4 h-4" /> },
    { id: 'record_event', defaultLabel: t('recordEventMenu'), icon: <FileWarning className="w-4 h-4" /> },
    ...(isAdmin
      ? [
          {
            id: 'app_enter' as const,
            defaultLabel: t('appEnterMenu'),
            icon: <ShieldAlert className="w-4 h-4" />,
            badge: unresolvedAppEnterCount > 0 ? unresolvedAppEnterCount : undefined,
          },
        ]
      : []),
    { id: 'all_history', defaultLabel: t('allHistoryMenu'), icon: <History className="w-4 h-4" /> },
    { id: 'roster', defaultLabel: t('roster'), icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'qaccessa', defaultLabel: t('qaccessa'), icon: <Calculator className="w-4 h-4" /> },
    { id: 'transfer', defaultLabel: t('transferSheet'), icon: <ArrowRightLeft className="w-4 h-4" /> },
    { id: 'categories', defaultLabel: t('categoriesExcel'), icon: <ClipboardPaste className="w-4 h-4" /> },
    { id: 'certificates', defaultLabel: t('endCertificate'), icon: <Award className="w-4 h-4" /> },
    { id: 'stories', defaultLabel: t('studentStory'), icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'registration', defaultLabel: t('registrationStudent'), icon: <UserPlus className="w-4 h-4" /> },
    { id: 'curriculum', defaultLabel: t('curriculumFinfinnee'), icon: <Layers className="w-4 h-4" /> },
    { id: 'attendance', defaultLabel: t('attendanceActivity'), icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'teachers', defaultLabel: t('teachersCounts'), icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'status', defaultLabel: t('status'), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'chat', defaultLabel: t('chat'), icon: <MessageSquare className="w-4 h-4" /> },
    {
      id: 'reports',
      defaultLabel: t('errorReports'),
      icon: <AlertCircle className="w-4 h-4" />,
      badge: stats.pendingReports > 0 ? stats.pendingReports : undefined,
    },
    { id: 'credentials', defaultLabel: t('credentials'), icon: <Users className="w-4 h-4" /> },
    ...(isAdmin
      ? [{ id: 'store_user' as const, defaultLabel: t('storeUserMenu'), icon: <UserCheck className="w-4 h-4" /> }]
      : []),
    { id: 'labirar', defaultLabel: t('labirar'), icon: <Library className="w-4 h-4" /> },
    { id: 'funny', defaultLabel: t('funnyMenu'), icon: <Tv className="w-4 h-4" /> },
    { id: 'nete', defaultLabel: t('neteMenu'), icon: <StickyNote className="w-4 h-4" /> },
    { id: 'use', defaultLabel: t('useMenu'), icon: <UserCog className="w-4 h-4" /> },
    { id: 'bank', defaultLabel: t('bankTelebirr'), icon: <Landmark className="w-4 h-4" /> },
    { id: 'protocol', defaultLabel: t('protocolMenu'), icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'calendar', defaultLabel: t('calendarMenu'), icon: <Calendar className="w-4 h-4" /> },
    { id: 'source', defaultLabel: t('sourceMenu'), icon: <Code2 className="w-4 h-4" /> },
    { id: 'security', defaultLabel: t('securityMenu'), icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'system', defaultLabel: t('systemMenu'), icon: <Cpu className="w-4 h-4" /> },
    { id: 'app', defaultLabel: t('appMenu'), icon: <Smartphone className="w-4 h-4" /> },
    { id: 'link', defaultLabel: t('linkMenu'), icon: <Link2 className="w-4 h-4" /> },
    { id: 'update', defaultLabel: t('updateMenu'), icon: <RefreshCw className="w-4 h-4" /> },
    { id: 'about', defaultLabel: t('aboutMenu'), icon: <Info className="w-4 h-4" /> },
    ...(isAdmin ? [{ id: 'settings' as const, defaultLabel: t('settings'), icon: <SettingsIcon className="w-4 h-4" /> }] : []),
  ];

  const navItems = rawNavItems.map((item) => ({
    ...item,
    label: settings.customMenuTitles?.[item.id]?.trim() || item.defaultLabel,
  }));

  const requiresPayment = !isAdmin && Boolean(settings.paymentConfig?.requirePaymentForUsers);
  const assessmentLocked = requiresPayment && !activeServices.includes('assessment');
  const medLocked = requiresPayment && !activeServices.includes('med_exam');
  const finalLocked = requiresPayment && !activeServices.includes('final_exam');
  const rosterLocked = requiresPayment && !activeServices.includes('roster');
  const editFeeLocked = requiresPayment && !activeServices.includes('edit_access');

  const categoryTabList = useMemo(() => {
    const sorted = [...computedStudents].sort((a, b) => a.rank - b.rank || a.fullName.localeCompare(b.fullName));
    if (categoryView === 'low') return sorted.filter((s) => s.isLow);
    if (categoryView === 'midOnly') return sorted.filter((s) => s.isMidOnly);
    if (categoryView === 'midPlus') return sorted.filter((s) => s.isMidPlus);
    return sorted.filter((s) => s.isHighPlus);
  }, [computedStudents, categoryView]);

  const activeThreadMessages = useMemo(() => {
    if (chatTargetId === 'all') {
      return chats.filter((m) => m.studentId === 'all');
    }
    return chats.filter((m) => m.studentId === chatTargetId);
  }, [chats, chatTargetId]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const dayAttendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const entry of attendance) {
      if (entry.date === attendanceDate) {
        map.set(entry.studentId, entry);
      }
    }
    return map;
  }, [attendance, attendanceDate]);

  const activeCertStudent = useMemo(
    () => computedStudents.find((s) => s.id === certStudentId) || computedStudents[0] || null,
    [computedStudents, certStudentId]
  );

  const handleCopyAppLink = () => {
    const url = window.location.origin;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url);
      showNotice('success', `Link Winner Country copy ta'eera: ${url}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Vertical Left Sidebar */}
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
              <div className="text-[11px] font-semibold text-emerald-700 truncate">
                {isAdmin
                  ? `Mitiku Mamo · 0 ETB Free`
                  : `Balance: ${balanceStatus?.balanceEtb ?? 0} ETB`}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {isAdmin ? 'Bulchaa (Admin)' : 'Barsiisaa'} · {user.username}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="lg:hidden px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            {t('logout')}
          </button>
        </div>

        {/* Strict Vertical Menu */}
        <nav className="p-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono-nums text-xs font-semibold text-red-700 bg-red-100 px-1.5 py-0.5 rounded">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('profile_edit')}
              className="mt-1 flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50/70 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Hojjettoota &amp; Maqaa Menu Edit</span>
            </button>
          )}
        </nav>

        <div className="mt-auto">
          <LanguageSidebarControl
            lang={lang}
            onChangeLang={onChangeLang}
            customLanguages={customLangs}
            canAddLanguage={isAdmin}
            onAddCustomLanguage={handleAddCustomLanguage}
          />

          <div className="p-4 border-t border-slate-200 space-y-2">
            <div
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center justify-between ${
                isOfflineActive
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {isOfflineActive ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                <span>{isOfflineActive ? t('offlineMode') : t('onlineMode')}</span>
              </span>
            </div>

            {isAdmin && isOnline && !offlineMode && (
              <button
                type="button"
                onClick={() => setForceOfflineMode((v) => !v)}
                className="w-full py-1.5 px-3 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{forceOfflineMode ? 'Online Mode Deebisi' : 'Offline Mode Bani (Admin)'}</span>
              </button>
            )}

            {offlineQueueCount > 0 && isOnline && !offlineMode && !forceOfflineMode && (
              <button
                type="button"
                onClick={handleSyncOffline}
                disabled={syncingOffline}
                className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingOffline ? 'animate-spin' : ''}`} />
                <span>{t('syncNow')} ({offlineQueueCount})</span>
              </button>
            )}

            <div className="flex justify-between text-xs text-slate-600 pt-1">
              <span>Barattoota: <strong className="font-mono-nums text-slate-900">{stats.totalCount}</strong></span>
              <span>Barsiisota: <strong className="font-mono-nums text-slate-900">{stats.teacherCount}</strong></span>
            </div>

            <button
              type="button"
              onClick={handleCopyAppLink}
              className="w-full py-1.5 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{t('copyAppLink')}</span>
            </button>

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

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              Winner Country (By Mitiku Mamo) / {settings.schoolName} / {DEFAULT_FINFINNEE_CURRICULUM[settings.activeStream || 'grade10']?.labelOm} / Barattoota {stats.totalCount} · Barsiisota {stats.teacherCount}
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Mitiku Mamo · 0 ETB (100% Free)</span>
              </span>
            )}
            {settings.autoSaveEnabled !== false && (
              <span className="text-xs font-medium text-slate-500">
                {autoSaveState === 'saving'
                  ? 'Auto-saving...'
                  : autoSaveState === 'saved'
                    ? '✓ Auto-Saved'
                    : 'Auto-Save Active'}
              </span>
            )}
            <button
              onClick={() => exportCategorizedWorkbook(computedStudents, settings, lang)}
              disabled={computedStudents.length === 0}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('exportProvisionalExcel')}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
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
            <button onClick={() => setNotice(null)} className="p-1 hover:opacity-75 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {recentCredentials.length > 0 && (
          <div className="mx-6 mt-4 bg-white border border-emerald-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Eenyummaa Barataa fi Maatii Haaraa ({recentCredentials.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  National ID, Username Barataa fi Maatii Excelitti buufachuun qoodi.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportCredentialsExcel(recentCredentials, settings)}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel Eenyummaa Buufadhu</span>
                </button>
                <button
                  onClick={() => setRecentCredentials([])}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cufi
                </button>
              </div>
            </div>
            <div className="mt-3 max-h-44 overflow-y-auto border-t border-slate-100 pt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
              {recentCredentials.map((cred) => (
                <div
                  key={cred.studentId}
                  className="text-xs px-3 py-2 bg-slate-50 rounded-lg flex flex-col gap-1"
                >
                  <div className="flex justify-between font-medium text-slate-900">
                    <span>{cred.fullName}</span>
                    <span className="font-mono-nums text-slate-500">NID: {cred.nationalId}</span>
                  </div>
                  <div className="font-mono-nums text-slate-600 flex justify-between">
                    <span>Barataa: {cred.username} / <strong>{cred.temporaryPassword}</strong></span>
                    <span>Maatii: {cred.parentUsername} / <strong>{cred.parentTemporaryPassword}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* TOP PINNED PROFILE CARD (Smooth-scrolled into view when any profile is clicked) */}
          {focusedStudentId && (() => {
            const stu = computedStudents.find((item) => item.id === focusedStudentId);
            if (!stu) return null;
            const stuStories = stories.filter((st) => st.studentId === stu.id || st.nationalId === stu.nationalId);
            return (
              <div className="bg-white border border-emerald-300 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-emerald-700">
                    Focused Profile · {stu.nationalId} · {stu.studentCode}
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {stu.fullName} ({stu.gender === 'F' ? 'Dhalaa' : 'Dhiira'})
                  </h2>
                  <div className="text-xs text-slate-600 font-mono-nums">
                    Qabxii: <strong>{stu.total}</strong>/{stu.maxTotal} ({stu.percentage}%) · Sem 1: {stu.sem1.total100}% · Sem 2: {stu.sem2.total100}% · Avg: {stu.combinedAverage100}% · Amala: {stu.conductSem1 || 'A'} · Seenaa: {stuStories.length}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCertStudentId(stu.id);
                      setActiveTab('certificates');
                    }}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    The end Certificate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openFullStudentEditor(stu);
                      setActiveTab('gradebook');
                    }}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Edit Info / +Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocusedStudentId(null)}
                    className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Cufi
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ---------------- TAB 1: GRADEBOOK ---------------- */}
          {activeTab === 'gradebook' && (
            <>
              {requiresPayment && (assessmentLocked || medLocked || finalLocked || rosterLocked || editFeeLocked) && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-amber-900">
                        Kaffaltii Fayyadamaa (Bank Account &amp; TeleBirr)
                      </div>
                      <p className="text-xs text-amber-800 mt-0.5">
                        Assessment: {SERVICE_FEES.assessment.amountEtb} ETB · Med Exam: {SERVICE_FEES.med_exam.amountEtb} ETB · Final Exam: {SERVICE_FEES.final_exam.amountEtb} ETB · Roster: {SERVICE_FEES.roster.amountEtb} ETB · Waan Kaminuu Edit Gochuuf: <strong>{SERVICE_FEES.edit_access.amountEtb} ETB</strong>. Erga kaffaltee baay&apos;ee Active ta&apos;a.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bank')}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Bank Account &amp; TeleBirr Bani →
                  </button>
                </div>
              )}

              {assessmentLocked ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Assessment (15 ETB) Dura Kaffaluu Qabda
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Abbaan Appilikeeshinii (<strong>Mitiku Mamo</strong>) qofatu zero balance (0 ETB) dhaan bilisaan hojjeta. Fayyadamtoonni biroon garuu qarshii {SERVICE_FEES.assessment.amountEtb} gara TeleBirr ykn Bank Accountitti erguun bani.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('bank')}
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Amma Kaffalii Bani
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Abbaa Appilikeeshinii Taanaan Admin Login Bani →
                    </button>
                  </div>

                  <form
                    onSubmit={handleUnlockAsOwner}
                    className="max-w-md mx-auto pt-4 border-t border-slate-200 text-left space-y-2.5 text-xs"
                  >
                    <div className="font-semibold text-emerald-800">
                      Yoo Abbaa Appilikeeshinii (Mitiku Mamo) taate asitti 0 ETB bilisaan bani:
                    </div>
                    <input
                      type="text"
                      value={ownerVerifyEmail}
                      onChange={(e) => setOwnerVerifyEmail(e.target.value)}
                      placeholder="Email Abbaa (mitmamo84@gmail.com)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      required
                    />
                    <input
                      type="password"
                      value={ownerVerifyPassword}
                      onChange={(e) => setOwnerVerifyPassword(e.target.value)}
                      placeholder="Password Admin (yoo jiraate)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={verifyingOwner}
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg cursor-pointer"
                    >
                      {verifyingOwner ? 'Mirkaneeffamaa jira...' : 'Hayyama Abbaa (0 ETB Free) Bani'}
                    </button>
                  </form>
                </div>
              ) : (
                <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Barattoota / Saala (M/F)</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {stats.totalCount} <span className="text-sm font-normal text-slate-400">/ {stats.teacherCount} bars.</span>
                  </div>
                  <div className="text-xs font-mono-nums text-slate-500 mt-1">
                    Dhiira (M): {stats.maleCount} · Dhalaa (F): {stats.femaleCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    {settings.thresholds.lowMax} fi {settings.thresholds.lowMax} gadi
                  </div>
                  <div className="font-mono-nums text-2xl font-bold text-red-600 mt-1">
                    {stats.lowCount}
                  </div>
                  <div className="text-xs font-mono-nums text-slate-500 mt-1">
                    M: {stats.maleLow} · F: {stats.femaleLow}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    {settings.thresholds.midMin} fi {settings.thresholds.midMin} ol
                  </div>
                  <div className="font-mono-nums text-2xl font-bold text-sky-700 mt-1">
                    {stats.midPlusCount}
                  </div>
                  <div className="text-xs font-mono-nums text-slate-500 mt-1">
                    M: {stats.maleMidPlus} · F: {stats.femaleMidPlus}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">
                    {settings.thresholds.highMin} fi {settings.thresholds.highMin} ol
                  </div>
                  <div className="font-mono-nums text-2xl font-bold text-emerald-700 mt-1">
                    {stats.highCount}
                  </div>
                  <div className="text-xs font-mono-nums text-slate-500 mt-1">
                    M: {stats.maleHigh} · F: {stats.femaleHigh}
                  </div>
                </div>
              </div>

              {/* Male & Female Average Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">Barattoota Dhiiraa (Male / Dhiira)</div>
                    <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
                      Baay&apos;ina: {stats.maleCount} · Avg: {stats.maleAvgPct}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGenderFilter(genderFilter === 'M' ? 'all' : 'M')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      genderFilter === 'M'
                        ? 'bg-sky-700 text-white'
                        : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
                    }`}
                  >
                    {genderFilter === 'M' ? 'Hunduma Mul\'isi' : 'Dhiira Qofa'}
                  </button>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">Barattoota Dhalaa (Female / Dhalaa)</div>
                    <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
                      Baay&apos;ina: {stats.femaleCount} · Avg: {stats.femaleAvgPct}%
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGenderFilter(genderFilter === 'F' ? 'all' : 'F')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      genderFilter === 'F'
                        ? 'bg-purple-700 text-white'
                        : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
                    }`}
                  >
                    {genderFilter === 'F' ? 'Hunduma Mul\'isi' : 'Dhalaa Qofa'}
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      setShowPastePanel(!showPastePanel);
                      setShowAddSingle(false);
                    }}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Maqaa Copy-Paste / Excel Galchi</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowAddSingle(!showAddSingle);
                      setShowPastePanel(false);
                    }}
                    className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Barataa Tokko Dabali</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAllGradebook}
                    disabled={savingGradebook || filteredGradebook.length === 0}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingGradebook ? 'Olkaa\'aa jira...' : 'Save Qabxii (Olkaa\'i)'}</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleApplySemesterColumnsTemplate}
                      className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Foormii 60% / 40% (100%)</span>
                    </button>
                  )}
                  {students.length === 0 && (
                    <button
                      onClick={handleSeedDemo}
                      className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Fakkeenya Barattootaa 10 Galchi</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Maqaa ykn National ID..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 w-52"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                    {[
                      { id: 'all', label: 'Hunduma' },
                      { id: 'low', label: `${settings.thresholds.lowMax} gadi` },
                      { id: 'midOnly', label: `${settings.thresholds.midMin}-${settings.thresholds.highMin - 1}` },
                      { id: 'midPlus', label: `${settings.thresholds.midMin} ol` },
                      { id: 'high', label: `${settings.thresholds.highMin} ol` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setGradeFilter(tab.id as typeof gradeFilter)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                          gradeFilter === tab.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Upfront Teacher / Grade / Subject / Semester Setup Before Grading */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Qophii Duraa — Jalqaba Utuu Qabxii Hin Guutin Guuti (Teacher · Grade · Subject · Semester)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Barsiisaan maqaa isaa, kutaa, gosa barnootaa fi semestera al tokko guutee save yoo godhe qabxiin bakka hundatti ofumaan calculate ta&apos;a.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingGradingCtx}
                      onClick={handleSaveGradingContext}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingGradingCtx ? 'Olkaa\'aa...' : 'Save Setup (Olkaa\'i)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => exportCategorizedWorkbook(computedStudents, settings, lang)}
                      disabled={computedStudents.length === 0}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Qabxii Hojjetame Download</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Maqaa Barsiisaa
                    </label>
                    <input
                      type="text"
                      value={settings.teacherName || ''}
                      onChange={(e) => setSettings({ ...settings, teacherName: e.target.value })}
                      placeholder="Maqaa Barsiisaa..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Kutaa (Grade &amp; Stream)
                    </label>
                    <select
                      value={settings.activeStream || 'grade10'}
                      onChange={(e) => {
                        const nextStream = e.target.value as GradeStreamKey;
                        const label = DEFAULT_FINFINNEE_CURRICULUM[nextStream]?.labelOm || settings.gradeLevel;
                        setSettings({
                          ...settings,
                          activeStream: nextStream,
                          gradeLevel: label,
                        });
                      }}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {Object.values(DEFAULT_FINFINNEE_CURRICULUM).map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.labelOm}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Gosa Barnootaa
                    </label>
                    <input
                      type="text"
                      value={settings.subjectName || ''}
                      onChange={(e) => setSettings({ ...settings, subjectName: e.target.value })}
                      placeholder="Gosa Barnootaa..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Semester
                    </label>
                    <select
                      value={settings.activeSemester || 'sem1'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          activeSemester: e.target.value as 'sem1' | 'sem2' | 'both',
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="sem1">Semester 1ffaa</option>
                      <option value="sem2">Semester 2ffaa</option>
                      <option value="both">Lamaanuu (Sem 1 &amp; Sem 2)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Guyyaa Gabaasaa
                    </label>
                    <input
                      type="date"
                      value={settings.reportDate || todayStr}
                      onChange={(e) => setSettings({ ...settings, reportDate: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              </div>

              {showPastePanel && (
                <form
                  onSubmit={handleBulkPasteImport}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Maqaa, National ID fi Qabxii Copy-Paste ykn Excel Irraa Galchi
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Tarree maqaa paste godhi (Fkn: <span className="font-mono-nums">Caalaa Bultii, ET-104201, 4, 5, 8, 7</span>) yookaan faayila Excel (kolumnii <strong className="text-slate-700">National ID</strong> qabu) ol-kaa&apos;i.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPastePanel(false);
                        setUploadedRows(null);
                      }}
                      className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pb-2 border-b border-slate-100">
                    <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Faayila Excel (.xlsx / .csv) Ol-kaa&apos;i</span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleExcelFileChange}
                        className="hidden"
                      />
                    </label>
                    {uploadedRows && (
                      <button
                        type="button"
                        onClick={() => setUploadedRows(null)}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Faayila haqiiti paste fayyadami
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7">
                      <textarea
                        rows={8}
                        value={pasteText}
                        onChange={(e) => {
                          setUploadedRows(null);
                          setPasteText(e.target.value);
                        }}
                        placeholder={`Fakkeenyaaf:\nCaalaa Bultii\tET-104201\t4\t5\t8\t7\nBontuu Toleeraa\tET-104202\t3\t2\t4\t4\n\nYookaan maqaa qofa:\n1. Caalaa Bultii\n2. Bontuu Toleeraa`}
                        className="w-full p-3.5 text-sm font-mono-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>

                    <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Yoo qabxiin 1 qofti paste ta&apos;e, eessa haa galu?
                          </label>
                          <select
                            value={pasteTargetCol}
                            onChange={(e) => setPasteTargetCol(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="auto">Ofumaan tarreedhaan guuti (Auto)</option>
                            {settings.columns.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} (/{c.maxScore})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Jecha Darbii waliinii (filannoo)
                          </label>
                          <input
                            type="text"
                            value={pasteDefaultPass}
                            onChange={(e) => setPasteDefaultPass(e.target.value)}
                            placeholder="Duwwaa dhiisii ofumaan akka uumu godhi"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="pt-2 border-t border-slate-100">
                          <div className="text-xs font-semibold text-slate-800">
                            Bu&apos;aa Mul&apos;atu: Barattoota {parsedPreview.length} argameera
                          </div>
                          {parsedPreview.length > 0 && (
                            <div className="mt-2 max-h-28 overflow-y-auto space-y-1">
                              {parsedPreview.slice(0, 6).map((row, idx) => (
                                <div key={idx} className="text-xs text-slate-600 flex justify-between gap-2">
                                  <span className="truncate">{idx + 1}. {row.fullName}</span>
                                  <span className="font-mono-nums text-slate-500 shrink-0">
                                    {row.nationalId ? `${row.nationalId} · ` : ''}
                                    {row.parsedScores.length > 0 ? row.parsedScores.join(', ') : '0'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={importing || parsedPreview.length === 0}
                        className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        {importing ? 'Galchaa jira...' : `Barattoota ${parsedPreview.length} Galchi`}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {showAddSingle && (
                <form
                  onSubmit={handleAddSingleStudent}
                  className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-4 items-end"
                >
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Maqaa Barataa *
                    </label>
                    <input
                      type="text"
                      value={newStudentName}
                      onChange={(e) => setNewStudentName(e.target.value)}
                      placeholder="Fkn: Abdii Caalaa"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Saala (M/F)
                    </label>
                    <select
                      value={newStudentGender}
                      onChange={(e) => setNewStudentGender(e.target.value as StudentGender)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="M">Dhiira (M)</option>
                      <option value="F">Dhalaa (F)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      National ID *
                    </label>
                    <input
                      type="text"
                      value={newStudentNid}
                      onChange={(e) => setNewStudentNid(e.target.value)}
                      placeholder="Fkn: ET-104215"
                      className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Username (filannoo)
                    </label>
                    <input
                      type="text"
                      value={newStudentUsername}
                      onChange={(e) => setNewStudentUsername(e.target.value)}
                      placeholder="Ofumaan uumama"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Password (filannoo)
                    </label>
                    <input
                      type="text"
                      value={newStudentPassword}
                      onChange={(e) => setNewStudentPassword(e.target.value)}
                      placeholder="Ofumaan uumama"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Dabali
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddSingle(false)}
                      className="px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Dhiisi
                    </button>
                  </div>
                </form>
              )}

              {/* Full Student Information Editor & Admin + Add Custom Info Panel inside Qabxii Barataa */}
              {editingStudentId && (
                <form
                  onSubmit={handleSaveFullStudentInfo}
                  className="bg-white border border-emerald-200 rounded-xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        Odeeffannoo Barataa Guutuu (Full Student Info) — {studentInfoDraft.fullName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Odeeffannoo barataa guutummaadhaa guututti galmeessi yookaan fooyyessi. Bulchaan (Admin) bakka + Add irratti yaada dabalataa add gochuu danda&apos;a.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingStudentId(null)}
                      className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Maqaa Guutuu</label>
                      <input
                        type="text"
                        value={studentInfoDraft.fullName || ''}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, fullName: e.target.value }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Saala (Dhiira / Dhalaa)</label>
                      <select
                        value={studentInfoDraft.gender || 'M'}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, gender: e.target.value as StudentGender }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="M">M (Dhiira)</option>
                        <option value="F">F (Dhalaa)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Lakk. National ID</label>
                      <input
                        type="text"
                        value={studentInfoDraft.nationalId || ''}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, nationalId: e.target.value }))
                        }
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Kutaa Xiqqaa (Section)</label>
                      <input
                        type="text"
                        value={studentInfoDraft.section || ''}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, section: e.target.value }))
                        }
                        placeholder="Fkn: A, B, C"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Bilbila Maatii</label>
                      <input
                        type="text"
                        value={studentInfoDraft.guardianPhone || ''}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, guardianPhone: e.target.value }))
                        }
                        placeholder="09..."
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Amala Sem 1 (A-D)</label>
                      <select
                        value={studentInfoDraft.conductSem1 || 'A'}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, conductSem1: e.target.value as ConductGrade | '' }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Amala Sem 2 (A-D)</label>
                      <select
                        value={studentInfoDraft.conductSem2 || ''}
                        onChange={(e) =>
                          setStudentInfoDraft((p) => ({ ...p, conductSem2: e.target.value as ConductGrade | '' }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">-</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Guyyaa Hafe (Sem 1 / Sem 2)</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={0}
                          value={studentInfoDraft.absencesSem1 ?? 0}
                          onChange={(e) =>
                            setStudentInfoDraft((p) => ({ ...p, absencesSem1: Number(e.target.value) || 0 }))
                          }
                          placeholder="S1"
                          className="w-1/2 px-2.5 py-2 font-mono-nums border border-slate-300 rounded-lg"
                        />
                        <input
                          type="number"
                          min={0}
                          value={studentInfoDraft.absencesSem2 ?? 0}
                          onChange={(e) =>
                            setStudentInfoDraft((p) => ({ ...p, absencesSem2: Number(e.target.value) || 0 }))
                          }
                          placeholder="S2"
                          className="w-1/2 px-2.5 py-2 font-mono-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block font-medium text-slate-700 mb-1">Yaada Waliigalaa (General Note)</label>
                    <input
                      type="text"
                      value={studentInfoDraft.note || ''}
                      onChange={(e) =>
                        setStudentInfoDraft((p) => ({ ...p, note: e.target.value }))
                      }
                      placeholder="Yaada ykn hubachiisa dabalataa..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  {/* Roster Notes & Admin Custom + Add Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3 border-t border-slate-100 text-xs">
                    <div className="space-y-2">
                      <div className="font-semibold text-slate-800">Yaada Dabalataa (Notes)</div>
                      {(studentInfoDraft.rosterNotes || []).map((n, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
                          <span>{n}</span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                setStudentInfoDraft((p) => ({
                                  ...p,
                                  rosterNotes: (p.rosterNotes || []).filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newInfoNoteText}
                          onChange={(e) => setNewInfoNoteText(e.target.value)}
                          placeholder="Yaada haaraa..."
                          className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={handleAddRosterNoteInEditor}
                          className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-semibold text-slate-800">
                        Odeeffannoo Dabalataa Bulchaan Dabalu (Admin + Add Info)
                      </div>
                      {(studentInfoDraft.customInfo || []).map((ci) => (
                        <div key={ci.id} className="flex items-center justify-between gap-2 bg-emerald-50/70 px-3 py-1.5 rounded border border-emerald-200">
                          <span>
                            <strong className="text-slate-900">{ci.label}:</strong> {ci.value}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                setStudentInfoDraft((p) => ({
                                  ...p,
                                  customInfo: (p.customInfo || []).filter((x) => x.id !== ci.id),
                                }))
                              }
                              className="text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      {isAdmin ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newCustomLabel}
                            onChange={(e) => setNewCustomLabel(e.target.value)}
                            placeholder="Mata duree (fkn: Teessoo)"
                            className="w-2/5 px-3 py-1.5 border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={newCustomValue}
                            onChange={(e) => setNewCustomValue(e.target.value)}
                            placeholder="Odeeffannoo..."
                            className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomInfoField}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ Add</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-slate-500">
                          Odeeffannoo haaraa + Add gochuu kan danda&apos;u Bulchaa (Admin) qofa.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingStudentId(null)}
                      className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Dhiisi
                    </button>
                    <button
                      type="submit"
                      disabled={savingStudentInfo}
                      className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingStudentInfo ? 'Olkaa\'aa...' : 'Odeeffannoo Guutuu Olkaa\'i'}</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {computedStudents.length === 0 ? (
                  <div className="p-12 text-center">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Barattoonni ammaaf hin galmoofne
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                      Maqaa barattootaa copy-paste gochuun jalqabi, yookaan fakkeenya barattootaa 10 galchuun hojii sirnichaa ilaali.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                      <button
                        onClick={() => setShowPastePanel(true)}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Maqaa Copy-Paste Galchi
                      </button>
                      <button
                        onClick={handleSeedDemo}
                        className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Fakkeenya Barattootaa 10 Galchi
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3 px-4 whitespace-nowrap">National ID</th>
                            <th className="py-3 px-4 whitespace-nowrap">Maqaa Barataa</th>
                            <th className="py-3 px-3 whitespace-nowrap">Saala</th>
                            {settings.columns.map((col) => (
                              <th key={col.id} className="py-3 px-3 text-right whitespace-nowrap">
                                {col.name} <span className="text-slate-400 font-normal">(/{col.maxScore})</span>
                              </th>
                            ))}
                            <th className="py-3 px-3 text-right whitespace-nowrap">Ida&apos;ama</th>
                            <th className="py-3 px-3 text-right whitespace-nowrap">%</th>
                            <th className="py-3 px-3 text-center whitespace-nowrap">Qabxii</th>
                            <th className="py-3 px-3 text-center whitespace-nowrap">Sadarkaa</th>
                            <th className="py-3 px-4 whitespace-nowrap">Ramaddii</th>
                            <th className="py-3 px-3 text-right whitespace-nowrap">Gocha</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredGradebook.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2 px-4">
                                <input
                                  type="text"
                                  value={s.nationalId}
                                  onChange={(e) => handleNationalIdChangeLocal(s.id, e.target.value)}
                                  onBlur={() => handleStudentFieldPersist(s.id, { nationalId: s.nationalId })}
                                  className="w-28 px-2 py-1 font-mono-nums text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600"
                                />
                              </td>
                              <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleSelectProfile(s.id)}
                                  className="text-left hover:text-emerald-700 hover:underline cursor-pointer"
                                  title="Profile gara oliitti bani"
                                >
                                  <div>{s.fullName}</div>
                                </button>
                                <div className="text-xs font-mono-nums text-slate-400 font-normal">{s.studentCode}</div>
                              </td>
                              <td className="py-2 px-3">
                                <select
                                  value={s.gender || 'M'}
                                  onChange={(e) => handleGenderChangeLocal(s.id, e.target.value as StudentGender)}
                                  className="px-2 py-1 text-xs font-mono-nums border border-slate-200 rounded bg-white"
                                >
                                  <option value="M">M</option>
                                  <option value="F">F</option>
                                </select>
                              </td>
                              {settings.columns.map((col) => (
                                <td key={col.id} className="py-2 px-3 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.5"
                                    value={s.scores[col.id] ?? 0}
                                    onChange={(e) =>
                                      handleScoreChangeLocal(s.id, col.id, e.target.value)
                                    }
                                    onBlur={() => handleStudentFieldPersist(s.id, { scores: s.scores })}
                                    className="w-16 px-2 py-1 text-right font-mono-nums text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                                  />
                                </td>
                              ))}
                              <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-slate-900 whitespace-nowrap">
                                {s.total}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-600 whitespace-nowrap">
                                {s.percentage}%
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono-nums font-semibold text-slate-800 whitespace-nowrap">
                                {s.letterGrade}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono-nums text-xs text-slate-600 whitespace-nowrap">
                                #{s.rank}
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap text-xs font-medium">
                                <span
                                  className={
                                    s.isHighPlus
                                      ? 'text-emerald-700'
                                      : s.isMidPlus
                                        ? 'text-sky-700'
                                        : 'text-red-600'
                                  }
                                >
                                  {s.categoryLabel}
                                </span>
                                <span className="text-slate-300 mx-1.5">·</span>
                                <span className="text-slate-500 font-normal">{s.statusLabel}</span>
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openFullStudentEditor(s)}
                                    className="px-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded flex items-center gap-1 cursor-pointer"
                                    title="Odeeffannoo Guutuu / + Add"
                                  >
                                    <FileText className="w-3 h-3" />
                                    <span>Info / +Add</span>
                                  </button>
                                  {deletingId === s.id ? (
                                    <span className="inline-flex items-center gap-1">
                                      <button
                                        onClick={() => handleDeleteStudent(s.id)}
                                        className="text-xs text-red-700 font-semibold hover:underline cursor-pointer"
                                      >
                                        Haqi
                                      </button>
                                      <button
                                        onClick={() => setDeletingId(null)}
                                        className="text-xs text-slate-500 hover:underline cursor-pointer"
                                      >
                                        Dhiisi
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => setDeletingId(s.id)}
                                      className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                                      title="Haqi"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
                      <span>
                        Barattoota {filteredGradebook.length} keessaa {computedStudents.length} mul&apos;achaa jira · National ID fi qabxiin ofumaan olkaa&apos;ama.
                      </span>
                      {isAdmin && (confirmClearAll ? (
                        <span className="flex items-center gap-2">
                          <span className="text-red-700 font-medium">Hunduma haquu mirkaneeffattaa?</span>
                          <button
                            onClick={handleClearAllStudents}
                            className="text-red-700 font-semibold hover:underline cursor-pointer"
                          >
                            Eeyyee, Haqi
                          </button>
                          <button
                            onClick={() => setConfirmClearAll(false)}
                            className="text-slate-600 hover:underline cursor-pointer"
                          >
                            Lakki
                          </button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmClearAll(true)}
                          className="text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          Barattoota hundumaa qulqulleessi
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
                </>
              )}
            </>
          )}

          {/* ---------------- TAB 1A: OFFICIAL ROSTER ---------------- */}
          {activeTab === 'roster' && (
            <RosterView
              students={computedStudents}
              attendance={attendance}
              settings={settings}
              lang={lang}
              isAdmin={isAdmin}
              activeServices={activeServices}
              onGoToBankTab={() => setActiveTab('bank')}
              onSaveRosterField={handleSaveRosterPatch}
              onSaveAllPending={handleSaveAllRosterPending}
              onSaveSemesterControl={handleSaveSemesterControl}
              onBulkImportRoster={handleBulkImportRoster}
            />
          )}

          {/* ---------------- TAB 1A-2: QACCESSA (PASS/FAIL & CUSTOM QUERY) ---------------- */}
          {activeTab === 'qaccessa' && (
            <QaccessaView
              students={computedStudents}
              settings={settings}
              isAdmin={isAdmin}
              activeServices={activeServices}
              onGoToBankTab={() => setActiveTab('bank')}
              onSaveQaccessaConfig={handleSaveQaccessaConfig}
            />
          )}

          {/* ---------------- TAB 1B: TRANSFER SHEET (SEM 1 & 2 60/40/100) ---------------- */}
          {activeTab === 'transfer' && (
            <TransferSheetView
              students={computedStudents}
              settings={settings}
              isAdmin={isAdmin}
              activeServices={activeServices}
              onGoToBankTab={() => setActiveTab('bank')}
              onUpdateSemester={handleUpdateSemester}
            />
          )}

          {/* ---------------- TAB 2: CATEGORIZATION & EXCEL ---------------- */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Qabxii Ofumaan Addaan Baasuu &amp; Excel (National ID Waliin)
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Bakka kanatti daangaa <span className="font-medium text-slate-900">{settings.thresholds.lowMax} fi {settings.thresholds.lowMax} gadi</span>, <span className="font-medium text-slate-900">{settings.thresholds.midMin} fi {settings.thresholds.midMin} ol</span>, <span className="font-medium text-slate-900">{settings.thresholds.highMin} fi {settings.thresholds.highMin} ol</span>, akkasumas maqaa barsiisaa, guyyaa fi gosa barnootaa kallattiin edit godhii download godhi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportCategorizedWorkbook(computedStudents, settings, lang)}
                    disabled={computedStudents.length === 0}
                    className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Qabxii Hojjetame Download (Excel)</span>
                  </button>
                </div>

                {/* Inline Threshold & Official Protocol Editor */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-end">
                  <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Maqaa Barsiisaa
                    </label>
                    <input
                      type="text"
                      value={settings.teacherName || ''}
                      onChange={(e) => setSettings({ ...settings, teacherName: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Gosa Barnootaa
                    </label>
                    <input
                      type="text"
                      value={settings.subjectName || ''}
                      onChange={(e) => setSettings({ ...settings, subjectName: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Guyyaa
                    </label>
                    <input
                      type="date"
                      value={settings.reportDate || todayStr}
                      onChange={(e) => setSettings({ ...settings, reportDate: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-red-700 mb-1">
                      Gadi (≤)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={settings.thresholds.lowMax}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          thresholds: {
                            ...settings.thresholds,
                            lowMax: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-sky-700 mb-1">
                      Ol (≥)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={settings.thresholds.midMin}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          thresholds: {
                            ...settings.thresholds,
                            midMin: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-emerald-700 mb-1">
                      Ol&apos;aanaa (≥)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={settings.thresholds.highMin}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          thresholds: {
                            ...settings.thresholds,
                            highMin: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span>Bu&apos;uura ramaddii:</span>
                    <select
                      value={settings.thresholds.basis}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          thresholds: {
                            ...settings.thresholds,
                            basis: e.target.value as 'total' | 'percentage',
                          },
                        })
                      }
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="total">Ida&apos;ama Qabxii (Total)</option>
                      <option value="percentage">Dhibbeentaa (%)</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      handleSaveSettingsObject(
                        settings,
                        'Daangaan ramaddii fi oddeeffannoon protocol olkaa\'ameera.'
                      )
                    }
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Jijjiirama Olkaa&apos;i
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    key: 'low' as const,
                    title: `${settings.thresholds.lowMax} fi ${settings.thresholds.lowMax} gadi`,
                    desc: `Qabxiin ≤ ${settings.thresholds.lowMax}`,
                    count: stats.lowCount,
                    male: stats.maleLow,
                    female: stats.femaleLow,
                    accent: 'text-red-600',
                  },
                  {
                    key: 'midOnly' as const,
                    title: `${settings.thresholds.midMin} hanga ${settings.thresholds.highMin - 1}`,
                    desc: `Qabxiin ${settings.thresholds.midMin} – ${settings.thresholds.highMin - 1}`,
                    count: stats.midOnlyCount,
                    male: stats.maleMidOnly,
                    female: stats.femaleMidOnly,
                    accent: 'text-slate-800',
                  },
                  {
                    key: 'midPlus' as const,
                    title: `${settings.thresholds.midMin} fi ${settings.thresholds.midMin} ol`,
                    desc: `Qabxiin ≥ ${settings.thresholds.midMin}`,
                    count: stats.midPlusCount,
                    male: stats.maleMidPlus,
                    female: stats.femaleMidPlus,
                    accent: 'text-sky-700',
                  },
                  {
                    key: 'high' as const,
                    title: `${settings.thresholds.highMin} fi ${settings.thresholds.highMin} ol`,
                    desc: `Qabxiin ≥ ${settings.thresholds.highMin}`,
                    count: stats.highCount,
                    male: stats.maleHigh,
                    female: stats.femaleHigh,
                    accent: 'text-emerald-700',
                  },
                ].map((box) => (
                  <div
                    key={box.key}
                    className={`bg-white border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                      categoryView === box.key ? 'border-emerald-600' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs text-slate-500">{box.desc}</div>
                      <div className="font-display text-base font-bold text-slate-900 mt-1">
                        {box.title}
                      </div>
                      <div className={`font-mono-nums text-3xl font-bold mt-2 ${box.accent}`}>
                        {box.count}
                      </div>
                      <div className="text-xs font-mono-nums text-slate-500 mt-1">
                        Dhiira: {box.male} · Dhalaa: {box.female}
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setCategoryView(box.key)}
                        className="text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer"
                      >
                        Tarree Ilaali
                      </button>
                      <button
                        type="button"
                        onClick={() => exportSingleCategoryExcel(computedStudents, settings, box.key)}
                        disabled={box.count === 0}
                        className="text-xs font-semibold text-emerald-700 hover:underline disabled:opacity-40 cursor-pointer"
                      >
                        Excel Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">
                    {categoryView === 'low' && `${settings.thresholds.lowMax} fi ${settings.thresholds.lowMax} gadi`}
                    {categoryView === 'midOnly' && `${settings.thresholds.midMin} hanga ${settings.thresholds.highMin - 1}`}
                    {categoryView === 'midPlus' && `${settings.thresholds.midMin} fi ${settings.thresholds.midMin} ol`}
                    {categoryView === 'high' && `${settings.thresholds.highMin} fi ${settings.thresholds.highMin} ol`}
                    <span className="text-slate-400 font-normal ml-2">
                      ({categoryTabList.length} barattoota · Qabxii asitti sirreessuun ni danda&apos;ama)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportSingleCategoryExcel(computedStudents, settings, categoryView)}
                    disabled={categoryTabList.length === 0}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ramaddii Kana Download (Excel)</span>
                  </button>
                </div>

                {categoryTabList.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Barataan ramaddii kana keessatti argamu hin jiru.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">National ID</th>
                          <th className="py-3 px-4">Maqaa Barataa</th>
                          {settings.columns.map((c) => (
                            <th key={c.id} className="py-3 px-3 text-right">{c.name}</th>
                          ))}
                          <th className="py-3 px-3 text-right">Ida&apos;ama</th>
                          <th className="py-3 px-3 text-right">%</th>
                          <th className="py-3 px-4">Sadarkaa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {categoryTabList.map((s) => (
                          <tr key={s.id}>
                            <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-600">{s.nationalId}</td>
                            <td className="py-2.5 px-4 font-medium text-slate-900">{s.fullName}</td>
                            {settings.columns.map((c) => (
                              <td key={c.id} className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.5"
                                  value={s.scores[c.id] ?? 0}
                                  onChange={(e) => handleScoreChangeLocal(s.id, c.id, e.target.value)}
                                  onBlur={() => handleStudentFieldPersist(s.id, { scores: s.scores })}
                                  className="w-16 px-2 py-1 text-right font-mono-nums text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600"
                                />
                              </td>
                            ))}
                            <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-slate-900">{s.total}</td>
                            <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-600">{s.percentage}%</td>
                            <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-600">#{s.rank}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- TAB 2B: CERTIFICATES & REPORT CARDS ---------------- */}
          {activeTab === 'certificates' && (
            <div className="space-y-6">
              <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Xumura Qabxii fi Certificate Barataa (Complete Report Card)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gosoota barnootaa Finfinnee kutaa 9–12 irratti qabxii barataa tokkoon tokkoon galchi ykn edit godhii Certificate guutuu maxxansi.
                  </p>
                </div>
                {computedStudents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={activeCertStudent?.id || ''}
                      onChange={(e) => setCertStudentId(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {computedStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          #{s.rank} · {s.fullName} ({s.gender === 'F' ? 'F' : 'M'} · {s.nationalId})
                        </option>
                      ))}
                    </select>
                    {activeCertStudent && (
                      <select
                        value={activeCertStudent.stream || settings.activeStream || 'grade10'}
                        onChange={(e) => {
                          const nextStream = e.target.value as GradeStreamKey;
                          setStudents((prev) =>
                            prev.map((st) =>
                              st.id === activeCertStudent.id ? { ...st, stream: nextStream } : st
                            )
                          );
                          void handleStudentFieldPersist(activeCertStudent.id, { stream: nextStream });
                        }}
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {(Object.keys(DEFAULT_FINFINNEE_CURRICULUM) as GradeStreamKey[]).map((key) => (
                          <option key={key} value={key}>
                            {DEFAULT_FINFINNEE_CURRICULUM[key].labelOm}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>

              {!activeCertStudent ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
                  Certificate baasuuf dura barattoota galmeessi.
                </div>
              ) : (
                <CertificateView
                  student={activeCertStudent}
                  settings={settings}
                  attendance={attendance}
                  stories={stories.filter(
                    (st) =>
                      st.studentId === activeCertStudent.id ||
                      st.nationalId.toLowerCase() === activeCertStudent.nationalId.toLowerCase()
                  )}
                  lang={lang}
                  totalStudents={computedStudents.length}
                  editable={true}
                  isAdmin={isAdmin}
                  onUpdateSubjectScore={handleUpdateSubjectScore}
                  onUpdateConduct={handleUpdateConduct}
                  onSaveRosterPatch={handleSaveRosterPatch}
                />
              )}
            </div>
          )}

          {/* ---------------- TAB 2D: STUDENT STORY & NATIONAL ID REGISTRY ---------------- */}
          {activeTab === 'stories' && (
            <StudentStoryView
              stories={stories}
              students={students}
              settings={settings}
              isAdmin={isAdmin}
              canWrite={true}
              onAddStory={handleAddStory}
              onDeleteStory={handleDeleteStory}
            />
          )}

          {/* ---------------- TAB 2E: REGISTRATION STUDENT ---------------- */}
          {activeTab === 'registration' && (
            <RegistrationStudentView
              registrations={registrations}
              settings={settings}
              isAdmin={isAdmin}
              activeServices={activeServices}
              onGoToBankTab={() => setActiveTab('bank')}
              onSaveRegistration={handleSaveRegistration}
              onSubmitRegistrations={handleSubmitRegistrations}
              onDeleteRegistration={handleDeleteRegistration}
            />
          )}

          {/* ---------------- TAB 2C: SADARKAA BARNOOTAA (KG -> PhD) ---------------- */}
          {activeTab === 'curriculum' && (
            <EducationLevelsView
              settings={settings}
              students={computedStudents}
              lang={lang}
              isAdmin={isAdmin}
              activeServices={activeServices}
              onGoToBankTab={() => setActiveTab('bank')}
              onSaveSettingsObject={handleSaveSettingsObject}
              onSaveEducationLevel={handleSaveEducationLevel}
            />
          )}

          {/* ---------------- TABS: PROTOCOL & AUDIT / ACADEMIC CALENDAR ---------------- */}
          {(activeTab === 'protocol' || activeTab === 'calendar') && (
            <ProtocolAndCalendarView
              mode={activeTab}
              isAdmin={isAdmin}
              isOffline={isOfflineActive}
              offlineQueueCount={offlineQueueCount}
              settings={settings}
              computedStudents={computedStudents}
              teachers={teachers}
              stories={stories}
              reports={reports}
              registrations={registrations}
              protocolLogs={protocolLogs}
              onLogProtocolEvent={handleLogProtocolEvent}
              onSaveAcademicEvents={handleSaveAcademicEvents}
            />
          )}

          {/* ---------------- TABS: SOURCE, SECURITY, SYSTEM, APP, LINK ---------------- */}
          {(activeTab === 'source' ||
            activeTab === 'security' ||
            activeTab === 'system' ||
            activeTab === 'app' ||
            activeTab === 'link') && (
            <SystemModulesView
              mode={activeTab}
              user={user}
              settings={settings}
              isAdmin={isAdmin}
              isOnline={!isOfflineActive}
              offlineQueueCount={offlineQueueCount}
              syncingOffline={syncingOffline}
              activeServices={activeServices}
              lang={lang}
              sourceOverview={sourceOverview}
              counts={{
                students: students.length,
                teachers: teachers.length,
                attendance: attendance.length,
                stories: stories.length,
                registrations: registrations.length,
                library: libraryItems.length,
                reports: reports.length,
                chats: chats.length,
              }}
              onSyncOffline={handleSyncOffline}
              onSaveSettingsObject={handleSaveSettingsObject}
              onSaveSavedLinks={handleSaveSavedLinks}
              onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
            />
          )}

          {/* ---------------- TAB 3: ATTENDANCE & ACTIVITY ---------------- */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Online Hordofaa Jira</div>
                  <div className="font-mono-nums text-2xl font-bold text-emerald-700 mt-1">
                    {stats.onlineCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Guyyaa {attendanceDate}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Kutaa Keessatti Argame</div>
                  <div className="font-mono-nums text-2xl font-bold text-sky-700 mt-1">
                    {stats.presentCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Argamera</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Barfaateera (Late)</div>
                  <div className="font-mono-nums text-2xl font-bold text-amber-600 mt-1">
                    {stats.lateCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Turtiidhaan dhufe</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500">Hafeera (Absent)</div>
                  <div className="font-mono-nums text-2xl font-bold text-red-600 mt-1">
                    {stats.absentCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Maatiif beeksifama</div>
                </div>
              </div>

              {/* 2-Meter National ID Auto-Tick & Student Attendance Copy-Paste Form */}
              <AttendanceToolsPanel
                students={computedStudents}
                attendance={attendance}
                attendanceDate={attendanceDate}
                settings={settings}
                onScanAttendance={handleNidScanAttendance}
                onImportAttendance={handleNidImportAttendance}
                onMarkAttendance={handleMarkAttendance}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Attendance Table */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Hirmaannaa fi Hordoffii Online Barattootaa
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Barsiisaa: <strong className="text-slate-700">{settings.teacherName || 'Admin'}</strong> · Gosa Barnootaa: <strong className="text-slate-700">{settings.subjectName}</strong> · Guyyaa: <strong className="font-mono-nums text-slate-700">{attendanceDate}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={attendanceDate}
                          onChange={(e) => setAttendanceDate(e.target.value)}
                          className="px-3 py-1.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => exportAttendanceExcel(computedStudents, attendance, attendanceDate, settings)}
                          disabled={computedStudents.length === 0}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Excel Download</span>
                        </button>
                      </div>
                    </div>

                    {/* Bulk Online Attendance Fill Bar */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <input
                        type="text"
                        value={bulkAttNote}
                        onChange={(e) => setBulkAttNote(e.target.value)}
                        placeholder="Yaada hirmaannaa online (fkn: Kutaa online sa'aatii 1ffaa)..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                      />
                      <button
                        type="button"
                        onClick={() => handleBulkAttendance('online')}
                        disabled={students.length === 0}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Hunduma Online Godhi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkAttendance('present')}
                        disabled={students.length === 0}
                        className="px-3 py-1.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Hunduma Argame Godhi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBulkAttendance('absent')}
                        disabled={students.length === 0}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Hunduma Hafe Godhi
                      </button>
                    </div>
                  </div>

                  {computedStudents.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Barattoonni hin galmoofne.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3 px-4">Barataa &amp; National ID</th>
                            <th className="py-3 px-4">Online Check-in</th>
                            <th className="py-3 px-4 text-right">Haala Hirmaannaa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {computedStudents.map((s) => {
                            const entry = dayAttendanceMap.get(s.id);
                            const currentStatus = entry?.status;
                            const isOnlineToday = s.onlineCheckInDate === attendanceDate;
                            return (
                              <tr key={s.id}>
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-900">{s.fullName}</div>
                                  <div className="text-xs font-mono-nums text-slate-500">
                                    {s.nationalId} · {s.studentCode}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  {isOnlineToday && s.lastOnlineAt ? (
                                    <span className="text-emerald-700 font-medium">
                                      Online · {new Date(s.lastOnlineAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">Online hin mirkanoofne</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex flex-wrap justify-end items-center gap-1 p-1 bg-slate-100 rounded-lg">
                                    {(
                                      [
                                        { id: 'online', label: '✓ Online', activeCls: 'bg-emerald-700 text-white' },
                                        { id: 'present', label: '✓ Argame', activeCls: 'bg-sky-700 text-white' },
                                        { id: 'permission', label: 'Hayyama', activeCls: 'bg-amber-700 text-white' },
                                        { id: 'late', label: 'Barfate', activeCls: 'bg-amber-600 text-white' },
                                        { id: 'absent', label: 'Hafe', activeCls: 'bg-red-600 text-white' },
                                      ] as const
                                    ).map((opt) => (
                                      <button
                                        key={opt.id}
                                        onClick={() => handleMarkAttendance(s.id, opt.id)}
                                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                                          currentStatus === opt.id
                                            ? opt.activeCls
                                            : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Activity Log for Parents */}
                <div className="lg:col-span-4 space-y-4">
                  <form
                    onSubmit={handleLogActivity}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Sochii Barataa Maatiif Galmeessi
                    </h3>
                    <p className="text-xs text-slate-500">
                      Barataan har&apos;a maal akka hojjete (hojii manaa, amala, hirmaannaa) maatiin mana taa&apos;ee akka argu barreessi.
                    </p>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Barataa Filadhu
                      </label>
                      <select
                        value={activityStudentId || students[0]?.id || ''}
                        onChange={(e) => setActivityStudentId(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.fullName} ({s.nationalId})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Gosa Sochii
                      </label>
                      <select
                        value={activityCategory}
                        onChange={(e) =>
                          setActivityCategory(e.target.value as ActivityLogEntry['category'])
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="academic">Barnoota Daree (Academic)</option>
                        <option value="homework">Hojii Manaa (Homework)</option>
                        <option value="attendance">Hordoffii &amp; Argama</option>
                        <option value="behavior">Amala &amp; Naamusa</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ibsa Sochii *
                      </label>
                      <textarea
                        rows={3}
                        value={activitySummary}
                        onChange={(e) => setActivitySummary(e.target.value)}
                        placeholder="Fkn: Hojii manaa guutuu hojjetee dhiyeesseera, daree keessatti hirmaannaa gaarii qaba."
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={students.length === 0}
                      className="w-full py-2 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Sochii Galmeessi
                    </button>
                  </form>

                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <h4 className="text-sm font-bold text-slate-900">
                      Sochiiwwan Dhihoo ({activities.length})
                    </h4>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {activities.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4">Sochiin galmaa&apos;e hin jiru.</p>
                      ) : (
                        activities.slice(0, 12).map((act) => (
                          <div key={act.id} className="py-2.5 text-xs space-y-1">
                            <div className="flex justify-between text-slate-500">
                              <strong className="text-slate-800">{act.studentName}</strong>
                              <span>{new Date(act.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-slate-700">{act.summary}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 4: TEACHERS & COUNTS ---------------- */}
          {activeTab === 'teachers' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Baay&apos;ina Barattootaa</div>
                  <div className="font-mono-nums text-3xl font-bold text-slate-900 mt-1">
                    {stats.totalCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Barattoota galmaa&apos;an</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Baay&apos;ina Barsiisotaa</div>
                  <div className="font-mono-nums text-3xl font-bold text-emerald-700 mt-1">
                    {stats.teacherCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Bulchaa 1 + Barsiisota {teachers.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Baay&apos;ina Maatii Barataa</div>
                  <div className="font-mono-nums text-3xl font-bold text-sky-700 mt-1">
                    {stats.totalCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Eenyummaa seensaa qaban</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Hordoffii Online Har&apos;aa</div>
                  <div className="font-mono-nums text-3xl font-bold text-slate-900 mt-1">
                    {students.filter((s) => s.onlineCheckInDate === todayStr).length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Barattoota har&apos;a seenan</div>
                </div>
              </div>

              {recentTeacherCreds.length > 0 && (
                <div className="bg-white border border-emerald-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Eenyummaa Seensaa Barsiisotaa ({recentTeacherCreds.length})
                    </h3>
                    <button
                      onClick={() => exportTeacherCredentialsExcel(recentTeacherCreds, settings)}
                      className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Excel Buufadhu</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {recentTeacherCreds.map((tc) => (
                      <div key={tc.teacherId} className="text-xs bg-slate-50 px-3 py-2 rounded-lg flex justify-between">
                        <span className="font-medium text-slate-800">{tc.fullName}</span>
                        <span className="font-mono-nums text-slate-600">
                          {tc.username} / <strong className="text-slate-900">{tc.temporaryPassword}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {isAdmin && (
                  <form
                    onSubmit={handleAddTeacher}
                    className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 self-start"
                  >
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Barsiisaa Haaraa Dabali
                    </h3>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Maqaa Guutuu Barsiisaa *
                      </label>
                      <input
                        type="text"
                        value={newTeacherName}
                        onChange={(e) => setNewTeacherName(e.target.value)}
                        placeholder="Fkn: Barsiisaa Kumaalaa"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Gosa Barumsaa
                      </label>
                      <input
                        type="text"
                        value={newTeacherSubject}
                        onChange={(e) => setNewTeacherSubject(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Lakk. Bilbilaa (filannoo)
                      </label>
                      <input
                        type="text"
                        value={newTeacherPhone}
                        onChange={(e) => setNewTeacherPhone(e.target.value)}
                        placeholder="09..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Barsiisaa Dabali
                    </button>
                  </form>
                )}

                <div className={`${isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-xl overflow-hidden`}>
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Tarree Barsiisotaa ({teachers.length})
                    </h3>
                  </div>
                  {teachers.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      Barsiisaan dabalataa hin galmoofne (Bulchaan hojii hundumaa to&apos;achaa jira).
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">Koodii</th>
                          <th className="py-3 px-4">Maqaa</th>
                          <th className="py-3 px-4">Gosa Barumsaa</th>
                          <th className="py-3 px-4">Username</th>
                          {isAdmin && <th className="py-3 px-4 text-right">Gocha</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {teachers.map((t) => (
                          <tr key={t.id}>
                            <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-500">{t.teacherCode}</td>
                            <td className="py-2.5 px-4 font-medium text-slate-900">{t.fullName}</td>
                            <td className="py-2.5 px-4 text-xs text-slate-600">{t.subject}</td>
                            <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-700">{t.username}</td>
                            {isAdmin && (
                              <td className="py-2.5 px-4 text-right space-x-2">
                                <button
                                  onClick={() => handleResetTeacherPassword(t.id)}
                                  className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
                                >
                                  Password Haaraa
                                </button>
                                <button
                                  onClick={() => handleDeleteTeacher(t.id)}
                                  className="text-xs text-red-600 hover:underline cursor-pointer"
                                >
                                  Haqi
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Teacher Chat Misconduct / Conduct Records (Auto-Recorded from Online Chat) */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Galmee Naamusa Chatti Barsiisotaa ({teacherConducts.length})
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    Barsiisaan yoo chatti irratti jecha hin malle fayyadame ofumaan asitti galmaa&apos;a
                  </span>
                </div>
                {teacherConducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Galmeen badii chatti barsiisotaa hin jiru (Naamusa gaarii).
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {teacherConducts.map((tc) => (
                      <div key={tc.id} className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900">
                            {tc.teacherName} ({tc.username}) · <span className="font-mono-nums text-slate-500">{tc.incidentDate}</span>
                          </div>
                          <div className="text-red-700 font-medium">{tc.title}</div>
                          <div className="text-slate-600">{tc.description}</div>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteTeacherConduct(tc.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                          >
                            Haqi (Admin)
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- TAB 5: STATUS ---------------- */}
          {activeTab === 'status' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Giddugaleessa Kutaa</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {stats.avgScore} <span className="text-sm font-normal text-slate-400">/ {stats.maxPossible}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{stats.avgPercent}% giddugaleessaan</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Harkaa Dabran ({settings.thresholds.midMin} ol)</div>
                  <div className="font-mono-nums text-2xl font-bold text-emerald-700 mt-1">
                    {stats.passRate}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{stats.midPlusCount} keessaa {stats.totalCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Baay&apos;ina Barataa &amp; Barsiisaa</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {stats.totalCount} · {stats.teacherCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Barattoota · Barsiisota</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Komii Eegaa Jiru</div>
                  <div className="font-mono-nums text-2xl font-bold text-amber-600 mt-1">
                    {stats.pendingReports}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Deebii eegaa jiru</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Raabsama Qabxii Barattootaa (Score Distribution)
                </h2>
                {[
                  {
                    label: `${settings.thresholds.highMin} fi ${settings.thresholds.highMin} ol (Ol'aanaa)`,
                    count: stats.highCount,
                    color: 'bg-emerald-600',
                  },
                  {
                    label: `${settings.thresholds.midMin} – ${settings.thresholds.highMin - 1} (Gahaa)`,
                    count: stats.midOnlyCount,
                    color: 'bg-sky-600',
                  },
                  {
                    label: `${settings.thresholds.lowMax} fi ${settings.thresholds.lowMax} gadi (Xiyyeeffannoo)`,
                    count: stats.lowCount,
                    color: 'bg-red-600',
                  },
                ].map((bar) => {
                  const pct = stats.totalCount > 0 ? Math.round((bar.count / stats.totalCount) * 100) : 0;
                  return (
                    <div key={bar.label} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>{bar.label}</span>
                        <span className="font-mono-nums">{bar.count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${bar.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">NID Hirmaannaa Har&apos;aa ({todayStr})</div>
                  <div className="font-mono-nums text-lg font-bold text-slate-900 mt-1">
                    ✓ {attendance.filter((a) => a.date === todayStr && (a.status === 'present' || a.status === 'online')).length} · Perm {attendance.filter((a) => a.date === todayStr && a.status === 'permission').length} · Abs {attendance.filter((a) => a.date === todayStr && a.status === 'absent').length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Present · Permission · Absent</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Record Events (Inside / Outside)</div>
                  <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
                    {recordEvents.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Inside: {recordEvents.filter((e) => e.scope === 'inside_school').length} · Outside: {recordEvents.filter((e) => e.scope === 'outside_school').length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">App Enter Alerts &amp; All History</div>
                  <div className="font-mono-nums text-2xl font-bold text-rose-700 mt-1">
                    {unresolvedAppEnterCount} Alerts · {chats.length} Chats
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Voice Notes: {chats.filter((c) => c.messageType === 'voice' || Boolean(c.audioDataUrl)).length} · Auto-Save: {settings.autoSaveEnabled !== false ? 'ON' : 'OFF'}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Funny Hub &amp; Nete Notes</div>
                  <div className="font-mono-nums text-2xl font-bold text-emerald-700 mt-1">
                    {settings.funnyConfig?.enabled !== false ? 'Funny ON' : 'Funny OFF'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Nete Notes: {neteNotes.length} saved
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-bold text-slate-900 mb-4">
                    Barattoota Qabxii Ol&apos;aanaa ({settings.thresholds.highMin} fi {settings.thresholds.highMin} ol)
                  </h3>
                  {computedStudents.filter((s) => s.isHighPlus).length === 0 ? (
                    <p className="text-xs text-slate-500">Barataan ramaddii kana keessa jiru hin jiru.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {computedStudents
                        .filter((s) => s.isHighPlus)
                        .sort((a, b) => b.total - a.total)
                        .slice(0, 8)
                        .map((s) => (
                          <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                            <button
                              type="button"
                              onClick={() => handleSelectProfile(s.id)}
                              className="font-medium text-slate-800 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                            >
                              #{s.rank} · {s.fullName}
                            </button>
                            <span className="font-mono-nums font-semibold text-emerald-700">
                              {s.total} ({s.percentage}%)
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-bold text-slate-900 mb-4">
                    Xiyyeeffannoo Barbaadu ({settings.thresholds.lowMax} fi {settings.thresholds.lowMax} gadi)
                  </h3>
                  {computedStudents.filter((s) => s.isLow).length === 0 ? (
                    <p className="text-xs text-slate-500">Barataan {settings.thresholds.lowMax} gadi jiru hin jiru.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {computedStudents
                        .filter((s) => s.isLow)
                        .sort((a, b) => a.total - b.total)
                        .slice(0, 8)
                        .map((s) => (
                          <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                            <button
                              type="button"
                              onClick={() => handleSelectProfile(s.id)}
                              className="font-medium text-slate-800 hover:text-emerald-700 hover:underline text-left cursor-pointer"
                            >
                              {s.fullName}
                            </button>
                            <span className="font-mono-nums font-semibold text-red-600">
                              {s.total} ({s.percentage}%)
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 6: CHAT (TEXT + VOICE) ---------------- */}
          {activeTab === 'chat' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Bakka Ergaa (Barataa &amp; Maatii)</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('all_history')}
                    className="text-emerald-700 hover:underline cursor-pointer"
                  >
                    All History →
                  </button>
                </div>
                <div className="divide-y divide-slate-100 overflow-y-auto max-h-[480px]">
                  <button
                    onClick={() => setChatTargetId('all')}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors cursor-pointer ${
                      chatTargetId === 'all' ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div>Hundumaaf (Beeksisa)</div>
                    <div className="text-xs text-slate-500 font-normal mt-0.5">
                      Barattootaa fi maatii hundaaf mul&apos;ata
                    </div>
                  </button>
                  {students.map((s) => {
                    const msgCount = chats.filter((m) => m.studentId === s.id).length;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setChatTargetId(s.id)}
                        className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          chatTargetId === s.id ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{s.fullName}</div>
                          <div className="text-xs text-slate-500 font-normal">{s.nationalId}</div>
                        </div>
                        {msgCount > 0 && (
                          <span className="font-mono-nums text-xs text-slate-500 shrink-0">
                            {msgCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-8 flex flex-col justify-between">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {chatTargetId === 'all'
                        ? 'Beeksisa Barattootaa fi Maatii Hundumaaf'
                        : students.find((s) => s.id === chatTargetId)?.fullName || 'Barataa'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {chatTargetId === 'all'
                        ? 'Ergaan text fi sagalee asitti ergitu All History keessatti kuufama'
                        : 'Marii dhuunfaa (Text & Voice Note) barataa fi maatii isaa waliin'}
                    </div>
                  </div>
                  <Mic className="w-4 h-4 text-emerald-700" />
                </div>

                <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/50">
                  {activeThreadMessages.length === 0 ? (
                    <div className="text-center py-12 text-xs text-slate-500">
                      Ergaan ammaaf hin jiru. Ergaa jalqabaa barreessi ykn sagalee waraabi.
                    </div>
                  ) : (
                    activeThreadMessages.map((msg) => {
                      const isStaff = msg.senderRole === 'admin' || msg.senderRole === 'teacher';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                        >
                          <div className="text-xs text-slate-500 mb-1">
                            {msg.senderName} ({msg.senderRole}) ·{' '}
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div
                            className={`max-w-md px-4 py-2.5 rounded-xl text-sm ${
                              msg.flaggedBad
                                ? 'bg-red-700 text-white'
                                : isStaff
                                  ? 'bg-emerald-700 text-white'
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
                                ⚠ Auto-Recorded to Certificate / Conduct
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
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ergaa barreessi..."
                      className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="submit"
                      disabled={sendingChat || (!chatInput.trim() && !chatAudio)}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ergi</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ---------------- TAB 7: ERROR REPORTS ---------------- */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Komii fi Sirreeffama Dogongora Qabxii
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Barataan yoo dogongorri qabxii isaa irratti uumame asitti gabaasa. Qabxii sirreessuun deebii kenni.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {[
                    { id: 'pending', label: 'Eegaa jiru' },
                    { id: 'resolved', label: 'Sirreeffame' },
                    { id: 'rejected', label: 'Hin fudhatamne' },
                    { id: 'all', label: 'Hunduma' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setReportFilter(tab.id as typeof reportFilter)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        reportFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredReports.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
                  Komiin ramaddii kana keessatti argamu hin jiru.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReports.map((r) => (
                    <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-slate-500">
                            {r.studentCode} · {r.columnName} · {new Date(r.createdAt).toLocaleDateString()}
                          </div>
                          <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                            {r.studentName}
                          </h3>
                        </div>
                        <div className="text-xs font-semibold">
                          {r.status === 'pending' && <span className="text-amber-700">Eegaa jira</span>}
                          {r.status === 'resolved' && <span className="text-emerald-700">Sirreeffameera</span>}
                          {r.status === 'rejected' && <span className="text-red-700">Hin fudhatamne</span>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-3.5 rounded-lg">
                        <div>
                          <span className="text-slate-500">Qabxii Ammaa: </span>
                          <strong className="font-mono-nums text-slate-900">{r.currentScore}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Kan Barataan Yaadu: </span>
                          <strong className="font-mono-nums text-slate-900">
                            {r.expectedScore !== undefined ? r.expectedScore : 'Hin ibsamne'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Gosa Qormaataa: </span>
                          <strong className="text-slate-900">{r.columnName}</strong>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700">{r.message}</p>

                      {r.status === 'pending' ? (
                        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                          <div className="lg:col-span-3">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Qabxii Haaraa (yoo sirreeffamu)
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              value={fixScoreMap[r.id] ?? (r.expectedScore !== undefined ? String(r.expectedScore) : '')}
                              onChange={(e) =>
                                setFixScoreMap((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              placeholder="Fkn: 12"
                              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div className="lg:col-span-5">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Deebii Bulchaa
                            </label>
                            <input
                              type="text"
                              value={replyMap[r.id] || ''}
                              onChange={(e) =>
                                setReplyMap((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              placeholder="Sababa ykn deebii barataaf barreessi..."
                              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div className="lg:col-span-4 flex gap-2">
                            <button
                              onClick={() => handleResolveReport(r, 'resolved')}
                              className="flex-1 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Sirreessii Cufi</span>
                            </button>
                            <button
                              onClick={() => handleResolveReport(r, 'rejected')}
                              className="py-2 px-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Dhiisi
                            </button>
                          </div>
                        </div>
                      ) : (
                        r.adminReply && (
                          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">Deebii Bulchaa: </span>
                            {r.adminReply}
                          </div>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------- TAB 8: CREDENTIALS ---------------- */}
          {activeTab === 'credentials' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Eenyummaa Barataa, Maatii fi National ID
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Barataan Lakk. National ID isaatiin qabxii isaa bana; maatiin immoo Username Maatii fayyadamuun mana taa&apos;ee mucaa isaa hordofa.
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={handleResetAllPasswords}
                    disabled={students.length === 0}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Hundumaaf Jecha Darbii Haaraa Kenni</span>
                  </button>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                {students.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Barattoonni hin galmoofne.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">National ID</th>
                        <th className="py-3 px-4">Maqaa Barataa</th>
                        <th className="py-3 px-4">Username Barataa</th>
                        <th className="py-3 px-4">Username Maatii</th>
                        <th className="py-3 px-4 text-right">Jecha Darbii</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-700">{s.nationalId}</td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">{s.fullName}</td>
                          <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-700">{s.username}</td>
                          <td className="py-2.5 px-4 font-mono-nums text-xs text-sky-700">{s.parentUsername}</td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              onClick={() => handleResetStudentPassword(s.id)}
                              className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                            >
                              Password Haaraa Kenni
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ---------------- TAB 8A-1: LABIRAR (HINDI BOOKS & VIDEOS) ---------------- */}
          {activeTab === 'labirar' && (
            <LibraryView
              isAdmin={isAdmin}
              isOffline={isOfflineActive}
              onQueueOfflineMutation={queueMutation}
              onLibraryChange={setLibraryItems}
              initialItems={libraryItems}
              initialCategories={settings.libraryCategories}
            />
          )}

          {/* ---------------- TAB 8A-2: USE (ROLE PERMISSIONS MATRIX) ---------------- */}
          {activeTab === 'use' && (
            <RoleUseView
              settings={settings}
              isAdmin={isAdmin}
              onSaveRolePermissions={handleSaveRolePermissions}
            />
          )}

          {/* ---------------- TAB: ALL HISTORY (TEXT + VOICE) ---------------- */}
          {activeTab === 'all_history' && (
            <AllHistoryView
              chatMessages={chats}
              students={computedStudents}
              onSendChat={sendChatMessage}
              onSelectProfile={handleSelectProfile}
            />
          )}

          {/* ---------------- TAB: EDIT ALL (MASTER BULK EDITOR) ---------------- */}
          {activeTab === 'edit_all' && (
            <EditAllView
              students={computedStudents}
              teachers={teachers}
              settings={settings}
              isAdmin={isAdmin}
              onSaveEditAll={handleSaveEditAll}
              onAddStudent={handleQuickAddStudent}
              onSelectProfile={handleSelectProfile}
            />
          )}

          {/* ---------------- TAB: NID CLASSROOM SCAN & ATTENDANCE ---------------- */}
          {activeTab === 'nid' && (
            <NidAttendanceView
              students={computedStudents}
              attendance={attendance}
              settings={settings}
              onScanAttendance={handleNidScanAttendance}
              onImportAttendance={handleNidImportAttendance}
              onUpdateAttendance={(stuId, d, st, note) => {
                setAttendanceDate(d);
                return handleMarkAttendance(stuId, st, note);
              }}
              onDeleteAttendance={handleDeleteAttendanceRow}
              onSelectProfile={handleSelectProfile}
            />
          )}

          {/* ---------------- TAB: RECORD EVENT (INSIDE/OUTSIDE/NID/SECURITY) ---------------- */}
          {activeTab === 'record_event' && (
            <RecordEventView
              events={recordEvents}
              students={computedStudents}
              isAdmin={isAdmin}
              onAddEvent={handleAddRecordEvent}
              onDeleteEvent={handleDeleteRecordEvent}
            />
          )}

          {/* ---------------- TAB: APP ENTER (SECURITY GUARD & UNBLOCK) ---------------- */}
          {activeTab === 'app_enter' && isAdmin && (
            <AppEnterView
              alerts={appEnterAlerts}
              securityStates={loginSecurityStates}
              isAdmin={isAdmin}
              onUnblock={handleUnblockAppEnter}
              onResolveAlert={handleResolveAppEnter}
            />
          )}

          {/* ---------------- TAB: FUNNY HUB (TIKTOK, GEMINI, CHATGPT & SOCIAL) ---------------- */}
          {activeTab === 'funny' && (
            <FunnyHubView
              funnyConfig={settings.funnyConfig}
              isAdmin={isAdmin}
              onUpdateFunnyConfig={handleUpdateFunnyConfig}
            />
          )}

          {/* ---------------- TAB: NETE (COLORFUL NOTES) ---------------- */}
          {activeTab === 'nete' && (
            <NeteNotesView
              notes={neteNotes}
              authorName={user.fullName}
              onSaveNotes={handleSaveNeteNotes}
            />
          )}

          {/* ---------------- TAB: STORE USER (ADMIN REGISTRY) ---------------- */}
          {activeTab === 'store_user' && isAdmin && (
            <StoreUserView
              token={getAuthToken() || ''}
              onRefreshDashboard={handleRefreshDashboardAll}
            />
          )}

          {/* ---------------- TAB 8B: BANK ACCOUNT & TELE BIRR ---------------- */}
          {activeTab === 'bank' && (
            <BankPaymentView
              user={user}
              settings={settings}
              payments={payments}
              activeServices={activeServices}
              isAdmin={isAdmin}
              balanceStatus={balanceStatus}
              onSavePaymentConfig={handleSavePaymentConfig}
              onSubmitPayment={handleSubmitPayment}
              onTogglePaymentStatus={handleTogglePaymentStatus}
              onUpdateUserWalletCredit={handleUpdateUserWalletCredit}
            />
          )}

          {/* ---------------- TAB: SUFFICIENT (COMPETENCY & ANTI-CORRUPTION) ---------------- */}
          {activeTab === 'sufficient' && (
            <SufficientView
              user={user}
              isAdmin={isAdmin}
              teachers={teachers}
              students={computedStudents}
              attendance={attendance}
              stories={stories}
              sufficientLogs={sufficientLogs}
              settings={settings}
              onLogOnlineWork={handleLogSufficientWork}
              onVerifySufficientLog={handleVerifySufficientLog}
              onVerifyChain={handleVerifySufficientChain}
              onFetchServerHealth={handleFetchServerHealth}
              onDownloadBackup={handleDownloadSchoolBackup}
              onSelectStudent={(sid) => {
                setFocusedStudentId(sid);
                setActiveTab('profile_edit');
              }}
            />
          )}

          {/* ---------------- TAB: PROFILE EDIT (UNIFIED SINGLE PLACE) ---------------- */}
          {activeTab === 'profile_edit' && (
            <ProfileEditView
              user={user}
              isAdmin={isAdmin}
              settings={settings}
              students={computedStudents}
              registrations={registrations}
              teachers={teachers}
              stories={stories}
              menuItems={rawNavItems.map((m) => ({ id: m.id, defaultLabel: m.defaultLabel }))}
              onSaveStudentProfile={handleSaveUnifiedStudentProfile}
              onSaveMyProfile={handleSaveMyProfile}
              onSaveTeachersBulk={handleSaveTeachersBulkFromProfile}
              onAddTeacher={handleQuickAddWorkerFromProfile}
              onSaveCustomMenuTitles={handleSaveCustomMenuTitles}
              onAddStory={handleAddStory}
              onDeleteStory={handleDeleteStory}
              onSelectProfile={handleSelectProfile}
            />
          )}

          {/* ---------------- TAB: UPDATE (VERSION CHECK & ONLINE AUTO-SYNC) ---------------- */}
          {activeTab === 'update' && (
            <AppUpdateView
              isAdmin={isAdmin}
              isOnline={isOnline}
              offlineQueueCount={offlineQueueCount}
              syncingOffline={syncingOffline}
              settings={settings}
              onSyncOffline={handleSyncOffline}
              onSaveUpdatePrefs={handleSaveUpdatePrefs}
              onIdeasUpdated={(nextIdeas: AppIdeaUpdateItem[]) => {
                setSettings((prev) => ({ ...prev, appIdeas: nextIdeas }));
                setSettingsDraft((prev) => ({ ...prev, appIdeas: nextIdeas }));
              }}
            />
          )}

          {/* ---------------- TAB: ABOUT (HISTORY, BOLD OWNER & FULL GUIDE) ---------------- */}
          {activeTab === 'about' && (
            <AppAboutView
              settings={settings}
              lang={lang}
              onNavigateTab={(tab) => setActiveTab(tab as AdminTab)}
            />
          )}

          {/* ---------------- TAB 9: SETTINGS ---------------- */}
          {activeTab === 'settings' && isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveSettings}
                className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Qindaa&apos;ina Appilikeeshinii (Settings)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Maqaa mana barumsaa, gosa qormaataa, daangaa addaan baasuu (9 / 10 / 15), fi gaaffii National ID to&apos;adhu.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Maqaa Mana Barumsaa
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.schoolName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, schoolName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Gosa Barumsaa (Subject)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.subjectName}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, subjectName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kutaa (Grade)
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.gradeLevel}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, gradeLevel: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bara Barnootaa
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.academicYear}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, academicYear: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Maqaa Barsiisaa
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.teacherName || ''}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, teacherName: e.target.value })}
                      placeholder="Maqaa Barsiisaa / Teacher Name"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Guyyaa Gabaasaa (Report Date)
                    </label>
                    <input
                      type="date"
                      value={settingsDraft.reportDate || todayStr}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, reportDate: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Gosa Qormaataa fi Qabxii Ol&apos;aanaa
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            columns: [
                              { id: 'c1', name: 'Qormaata 1', maxScore: 5 },
                              { id: 'c2', name: 'Hojii Manaa', maxScore: 5 },
                              { id: 'c3', name: 'Walakkaa', maxScore: 5 },
                              { id: 'c4', name: 'Xumuraa', maxScore: 5 },
                            ],
                          })
                        }
                        className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                      >
                        Waliigala /20
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            columns: [
                              { id: 'c1', name: 'Qormaata 1', maxScore: 5 },
                              { id: 'c2', name: 'Hojii Manaa', maxScore: 5 },
                              { id: 'c3', name: 'Walakkaa', maxScore: 10 },
                              { id: 'c4', name: 'Xumuraa', maxScore: 10 },
                            ],
                          })
                        }
                        className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                      >
                        Waliigala /30
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            columns: getSemesterAssessmentColumns(),
                          })
                        }
                        className="px-2.5 py-1 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded font-medium cursor-pointer"
                      >
                        Foormii 60%+40% (/100)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            columns: [
                              { id: 'c1', name: 'Qormaata 1', maxScore: 10 },
                              { id: 'c2', name: 'Hojii Manaa', maxScore: 20 },
                              { id: 'c3', name: 'Walakkaa', maxScore: 25 },
                              { id: 'c4', name: 'Xumuraa', maxScore: 45 },
                            ],
                          })
                        }
                        className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                      >
                        Waliigala /100
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {settingsDraft.columns.map((col, idx) => (
                      <div key={col.id} className="flex items-center gap-3">
                        <input
                          type="text"
                          value={col.name}
                          onChange={(e) => {
                            const updated = [...settingsDraft.columns];
                            updated[idx] = { ...col, name: e.target.value };
                            setSettingsDraft({ ...settingsDraft, columns: updated });
                          }}
                          className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                        />
                        <input
                          type="number"
                          min={1}
                          value={col.maxScore}
                          onChange={(e) => {
                            const updated = [...settingsDraft.columns];
                            updated[idx] = { ...col, maxScore: Number(e.target.value) || 1 };
                            setSettingsDraft({ ...settingsDraft, columns: updated });
                          }}
                          className="w-24 px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg text-right"
                        />
                        {settingsDraft.columns.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsDraft({
                                ...settingsDraft,
                                columns: settingsDraft.columns.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSettingsDraft({
                        ...settingsDraft,
                        columns: [
                          ...settingsDraft.columns,
                          { id: `c${Date.now()}`, name: `Qormaata ${settingsDraft.columns.length + 1}`, maxScore: 10 },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    + Gosa Qormaataa Dabali
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Daangaa Addaan Baasuu (9 gadi / 10 ol / 15 ol)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Gadi (≤)</label>
                      <input
                        type="number"
                        value={settingsDraft.thresholds.lowMax}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            thresholds: { ...settingsDraft.thresholds, lowMax: Number(e.target.value) },
                          })
                        }
                        className="w-full px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Gidduu (≥)</label>
                      <input
                        type="number"
                        value={settingsDraft.thresholds.midMin}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            thresholds: { ...settingsDraft.thresholds, midMin: Number(e.target.value) },
                          })
                        }
                        className="w-full px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Ol&apos;aanaa (≥)</label>
                      <input
                        type="number"
                        value={settingsDraft.thresholds.highMin}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            thresholds: { ...settingsDraft.thresholds, highMin: Number(e.target.value) },
                          })
                        }
                        className="w-full px-3 py-1.5 text-sm font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Bu&apos;uura Addaan Baasuu</label>
                      <select
                        value={settingsDraft.thresholds.basis}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            thresholds: { ...settingsDraft.thresholds, basis: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="total">Ida&apos;ama Waliigalaa</option>
                        {settingsDraft.columns.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Dhibbeentaa Assessment Semesteraa (8%, 3%, 4%, 5%, Med 20%, Final 40%...) — Admin Only
                        </h3>
                        <p className="text-xs text-slate-500">
                          Admin qofti dhibbeentaa fi qabxii qormaata semesteraa jijjiiruu ykn haaraa dabaluu danda&apos;a.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            semesterComponents: [
                              ...(settingsDraft.semesterComponents && settingsDraft.semesterComponents.length > 0
                                ? settingsDraft.semesterComponents
                                : SEMESTER_COMPONENTS),
                              {
                                id: `comp_${Date.now()}`,
                                nameOm: 'Assessment Haaraa (8%)',
                                nameEn: 'New Assessment',
                                maxScore: 8,
                                group: 'ca',
                              },
                            ],
                          })
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
                      >
                        + Assessment % Dabali
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(settingsDraft.semesterComponents && settingsDraft.semesterComponents.length > 0
                        ? settingsDraft.semesterComponents
                        : SEMESTER_COMPONENTS
                      ).map((comp: SemesterComponentDef, idx: number, arr: SemesterComponentDef[]) => (
                        <div key={comp.id} className="grid grid-cols-12 gap-2 items-center text-xs">
                          <input
                            type="text"
                            value={comp.nameOm}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...comp, nameOm: e.target.value };
                              setSettingsDraft({ ...settingsDraft, semesterComponents: next });
                            }}
                            className="col-span-5 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                          />
                          <select
                            value={comp.group}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...comp, group: e.target.value as 'ca' | 'med' | 'final' };
                              setSettingsDraft({ ...settingsDraft, semesterComponents: next });
                            }}
                            className="col-span-3 px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="ca">Continuous (CA)</option>
                            <option value="med">Med Exam</option>
                            <option value="final">Final Exam</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            step="0.5"
                            value={comp.maxScore}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...comp, maxScore: Math.max(1, Number(e.target.value) || 1) };
                              setSettingsDraft({ ...settingsDraft, semesterComponents: next });
                            }}
                            className="col-span-3 px-2.5 py-1.5 font-mono-nums border border-slate-300 rounded-lg text-right"
                          />
                          <div className="col-span-1 text-right">
                            {arr.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsDraft({
                                    ...settingsDraft,
                                    semesterComponents: arr.filter((_, i) => i !== idx),
                                  })
                                }
                                className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Hayyama Portaalii Barattootaa fi Nageenyaa
                    </h3>
                    {[
                      { key: 'autoSaveEnabled' as const, label: 'Auto-Save: Waan hojjetamu hunda ofumaan olkaa\'aa deemi' },
                      { key: 'requireNationalIdForScores' as const, label: 'Barataan qabxii isaa ilaaluuf Lakk. National ID akka galchu gaafadhu' },
                      { key: 'showRankToStudents' as const, label: 'Sadarkaa (Rank) barattootaaf mul\'isi' },
                      { key: 'allowStudentChat' as const, label: 'Barattoonni chatti irratti ergaa akka ergan hayyami' },
                      { key: 'allowErrorReports' as const, label: 'Barattoonni komii/dogongora qabxii akka gabaasan hayyami' },
                      { key: 'allowStudentPasswordChange' as const, label: 'Barattoonni jecha darbii ofii akka jijjiirratan hayyami' },
                    ].map((item) => (
                      <label key={item.key} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.key === 'autoSaveEnabled' ? settingsDraft.autoSaveEnabled !== false : settingsDraft[item.key]}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, [item.key]: e.target.checked })
                          }
                          className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>

                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    Jechoota Chatti Hin Malle (Extra Banned Chat Words — Comma Separated)
                  </label>
                  <input
                    type="text"
                    value={(settingsDraft.chatBannedWords || []).join(', ')}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        chatBannedWords: e.target.value
                          .split(',')
                          .map((w) => w.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Fkn: arrabsoo1, arrabsoo2"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <p className="text-xs text-slate-500">
                    Barataan ykn barsiisaan jechoota kana chatti irratti yoo barreesse ofumaan Certificate / Galmee Naamusaa jalatti galmaa&apos;a.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {savingSettings ? 'Olkaa\'amaa jira...' : 'Qindaa\'ina Olkaa\'i'}
                </button>
              </form>

              <form
                onSubmit={handleUpdateAdminCredentials}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Eenyummaa Bulchaa Jijjiiri
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Username fi Password Bulchaa (Admin) haaromsi.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Password Ammaa
                  </label>
                  <input
                    type="password"
                    value={adminCurrentPass}
                    onChange={(e) => setAdminCurrentPass(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Username Haaraa
                  </label>
                  <input
                    type="text"
                    value={adminNewUsername}
                    onChange={(e) => setAdminNewUsername(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Password Haaraa
                  </label>
                  <input
                    type="password"
                    value={adminNewPass}
                    onChange={(e) => setAdminNewPass(e.target.value)}
                    placeholder="Yoo xiqqaate qubee 6"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Eenyummaa Haaromsi
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
