import React, { useEffect, useState } from 'react';
import { User, ArrowRight, ShieldCheck, BookOpen, Eye, EyeOff, WifiOff, Search, UserPlus, Library, Tv, Info, KeyRound, CheckCircle2 } from 'lucide-react';
import { apiRequest, setAuthToken } from '../utils/api';
import { loadOfflineAdminCache, saveOfflineOwnerCredentials, useOnlineStatus, verifyOfflineOwnerCredentials } from '../utils/pwa';
import { PWAInstallButton } from './PWAInstallButton';
import { LibraryView } from './LibraryView';
import { FunnyHubView } from './WorkspaceHubViews';
import { AppAboutView } from './AppGuideAndUpdateViews';
import type { AppSettings, AuthUser, FunnyConfig, StudentStory, UserRole } from '../types';

interface AuthViewProps {
  needsAdminSetup: boolean;
  schoolName: string;
  subjectName: string;
  lang: string;
  onChangeLang: (code: string) => void;
  onAuthenticated: (user: AuthUser, settings: AppSettings) => void;
  onSetupCompleted: () => void;
  onEnterOfflineAdmin: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  needsAdminSetup,
  schoolName,
  subjectName,
  lang,
  onChangeLang,
  onAuthenticated,
  onSetupCompleted,
  onEnterOfflineAdmin,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'forgot' | 'register' | 'story' | 'library' | 'funny' | 'about'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('Mitiku Mamo');
  const [skipSetupToTabs, setSkipSetupToTabs] = useState(false);
  const [regSubject, setRegSubject] = useState('');
  const [forgotRole, setForgotRole] = useState<UserRole>('admin');
  const [forgotVerifyKey, setForgotVerifyKey] = useState('');
  const [forgotOldId, setForgotOldId] = useState('');
  const [forgotNewUsername, setForgotNewUsername] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [funnyConfig, setFunnyConfig] = useState<FunnyConfig | undefined>(undefined);

  useEffect(() => {
    void apiRequest<{ funnyConfig?: FunnyConfig }>('/api/public/funny')
      .then((res) => {
        if (res.funnyConfig) setFunnyConfig(res.funnyConfig);
      })
      .catch(() => {
        // ignore offline public fetch
      });
  }, []);

  // Public Student Story lookup by National ID
  const [storyNid, setStoryNid] = useState('');
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyErr, setStoryErr] = useState<string | null>(null);
  const [storyData, setStoryData] = useState<{
    student: { fullName: string; nationalId: string; schoolName: string; academicYear: string };
    stories: StudentStory[];
  } | null>(null);

  const isOnline = useOnlineStatus();
  const offlineSnapshot = loadOfflineAdminCache();

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Jechi darbii lamaan wal hin simu.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser; settings: AppSettings }>(
        '/api/auth/claim-admin',
        {
          method: 'POST',
          body: JSON.stringify({ username, password, fullName: fullName.trim() || 'Mitiku Mamo' }),
        }
      );
      setAuthToken(data.token);
      void saveOfflineOwnerCredentials(data.user.username, password, data.user.fullName);
      onSetupCompleted();
      onAuthenticated(data.user, data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dogongora uumameera.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser; settings: AppSettings }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        }
      );
      setAuthToken(data.token);
      if (data.user.role === 'admin') {
        void saveOfflineOwnerCredentials(data.user.username, password, data.user.fullName);
      }
      onAuthenticated(data.user, data.settings);
    } catch (err) {
      if (!navigator.onLine) {
        const offlineMatch = await verifyOfflineOwnerCredentials(username, password);
        if (offlineMatch.matched && offlineSnapshot) {
          onEnterOfflineAdmin();
          return;
        }
      }
      setError(err instanceof Error ? err.message : 'Seensi hin milkoofne.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Jechi darbii lamaan wal hin simu.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser; settings: AppSettings }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            username: username.trim(),
            password,
            subject: regSubject.trim(),
          }),
        }
      );
      setAuthToken(data.token);
      onAuthenticated(data.user, data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Galmeen hin milkoofne.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);
    if (forgotNewPassword !== forgotConfirmPassword) {
      setError('Password haaraan lamaan wal hin simu.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{ ok: boolean; token: string; user: AuthUser; settings: AppSettings }>(
        '/api/auth/forgot-reset',
        {
          method: 'POST',
          body: JSON.stringify({
            role: forgotRole,
            verificationKey: forgotVerifyKey.trim(),
            oldIdentifier: forgotOldId.trim(),
            newUsername: forgotNewUsername.trim(),
            newPassword: forgotNewPassword,
          }),
        }
      );
      setAuthToken(data.token);
      if (data.user.role === 'admin') {
        void saveOfflineOwnerCredentials(data.user.username, forgotNewPassword, data.user.fullName);
      }
      setForgotSuccess('Username fi Password haaraan galmaa\'aniiru! Amma seenaa jirta...');
      onSetupCompleted();
      onAuthenticated(data.user, data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Haaromsuun hin milkoofne.');
    } finally {
      setLoading(false);
    }
  };

  const handleStoryLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyNid.trim()) return;
    setStoryErr(null);
    setStoryLoading(true);
    try {
      const res = await apiRequest<{
        found: boolean;
        student: { fullName: string; nationalId: string; schoolName: string; academicYear: string };
        stories: StudentStory[];
      }>(`/api/public/student-story-lookup?nationalId=${encodeURIComponent(storyNid.trim())}`);
      setStoryData(res);
    } catch (err) {
      setStoryData(null);
      setStoryErr(err instanceof Error ? err.message : 'Barataan hin argamne.');
    } finally {
      setStoryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Bar */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Winner Country
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 whitespace-nowrap">
            <span>{schoolName}</span>
            <span aria-hidden="true">·</span>
            <span>Created by <strong className="text-slate-800">Mitiku Mamo</strong></span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[
                { code: 'om', label: 'Afaan Oromoo' },
                { code: 'en', label: 'English' },
                { code: 'am', label: 'አማርኛ' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onChangeLang(l.code)}
                  className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    lang === l.code ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <PWAInstallButton lang={lang} />
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-8 lg:p-10">
            <div className="text-xs font-medium text-emerald-700 mb-3">
              Winner Country · Created by <strong>Mitiku Mamo</strong> · Global Education &amp; Certificate System
            </div>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-tight max-w-2xl text-balance">
              {lang === 'en'
                ? 'Calculate scores, generate full certificates, and export provisional protocol Excel.'
                : lang === 'am'
                  ? 'የተማሪዎችን ውጤት በራስ-ሰር ያስሉ፣ ሙሉ ሰርተፍኬት እና ጊዜያዊ Excel ያዘጋጁ።'
                  : 'Qabxii barataa ofumaan herregi, certificate guutuu baasi, Excel protocol qopheessi.'}
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              {lang === 'en'
                ? 'Copy-paste student names and exact scores truthfully without altering values. Built-in Finfinnee Grade 9–12 Natural & Social Science subjects, offline Admin mode, and Parent portal.'
                : lang === 'am'
                  ? 'የተማሪዎችን ስም እና ውጤት ሳይቀየር በቀጥታ Copy-Paste ያስገቡ። የአዲስ አበባ 9–12 ትምህርቶች፣ Offline Admin እና የወላጅ ገጽ ተካተዋል።'
                  : 'Maqaa fi qabxii barataa utuu hin jijjiirin copy-paste godhi. Barnoota Magaalaa Finfinnee kutaa 9–12 (Natural & Social), Certificate guutuu, fi Admin Offline qaba.'}
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-100">
              <div>
                <div className="text-sm font-semibold text-slate-900">Copy-Paste Haqaa</div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Qabxiin copy-paste godhame tokko iyyuu utuu hin jijjiiramin ofumaan qindaa&apos;a.
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Certificate &amp; Finfinnee 9–12</div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Kutaa 9–12 (Natural &amp; Social) guutuu waliin certificate fi kaardii ofumaan baasa.
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Admin Offline &amp; Protocol</div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Bulchaan offline hojjeta; Excel immoo protocol provisional eeggatee qophaa&apos;a.
                </p>
              </div>
            </div>
          </div>

          <div className="relative h-56 lg:h-64 bg-slate-100 border-t border-slate-200">
            {!imgFailed ? (
              <img
                src="/src/assets/images/academic_ledger_hero_1796839828167.jpg"
                alt="Winner Country gabatee qabxii"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-emerald-50 text-slate-500 text-sm">
                Winner Country Academic Ledger · Mitiku Mamo
              </div>
            )}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5 flex flex-col justify-center bg-white border border-slate-200 rounded-xl p-8 lg:p-10 space-y-6">
          {offlineSnapshot && (!isOnline || !needsAdminSetup) && (
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-300">
                <span className="flex items-center gap-1.5">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>{isOnline ? 'Admin Offline Snapshot Jira' : 'Offline Jirta — Admin Offline Bani'}</span>
                </span>
                <span className="font-mono-nums text-slate-400">
                  {offlineSnapshot.students.length} barattoota
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Bulchaan (Admin) osoo interneetii hin qabaatin qabxii hojjechuu, certificate baasuu fi Excel buufachuu ni danda&apos;a.
              </p>
              <button
                type="button"
                onClick={onEnterOfflineAdmin}
                className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Admin Offline Mode Bani ({offlineSnapshot.adminFullName})
              </button>
            </div>
          )}

          {needsAdminSetup && !skipSetupToTabs ? (
            <div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Mitiku Mamo (Abbaa Appilikeeshinii) · 0 ETB (100% Free &amp; Full Permission)</strong>: Password fi Username kee galchuun kaffaltii tokko malee bilisaan bani.
                </div>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Abbaa Appilikeeshinii Winner Country (Mitiku Mamo) Qopheessi</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Seensa Bulchaa Jalqabaa (100% Free · Zero Balance)
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Abbaan create application kanaa <strong>Mitiku Mamo</strong> dha. Zero balance dhaan guutummaatti hojjechuuf Username fi Password jalqabaa qopheessi.
              </p>

              <form onSubmit={handleClaimAdmin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Maqaa Guutuu Bulchaa
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Mitiku Mamo"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Username (Maqaa Fayyadamaa)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      autoComplete="username"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password (Jecha Darbii)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Yoo xiqqaate qubee 6"
                      autoComplete="new-password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                      aria-label="Mul'isi ykn dhoksi"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password Mirkanneessi
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Jecha darbii irra deebi'i"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    required
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{loading ? 'Qopheessaa jira...' : 'Bulchaa Qopheessii Bilisaan Seeni (0 ETB)'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSkipSetupToTabs(true);
                    setAuthTab('login');
                    setError(null);
                  }}
                  className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Duraan Akkaawuntii Qabdaa? Gara Login / Forgot / Labirar Seeni →
                </button>
              </form>
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authTab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Login (Seeni)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('forgot');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authTab === 'forgot' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Forgot Pass/User
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authTab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Fayyadamaa Haaraa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('story');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authTab === 'story' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Student Story
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('library');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                    authTab === 'library' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Library className="w-3.5 h-3.5" />
                  <span>Labirar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('funny');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                    authTab === 'funny' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>Funny</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('about');
                    setError(null);
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                    authTab === 'about' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>About</span>
                </button>
              </div>

              {authTab === 'login' && (
                <>
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      Abbaa Appilikeeshinii (<strong>Mitiku Mamo</strong>): Zero Balance (<strong>0 ETB</strong>) dhaan 100% bilisaan banama!
                    </span>
                  </div>
                  <div className="text-xs font-medium text-emerald-700 mb-1.5">
                    Winner Country · Created by <strong>Mitiku Mamo</strong>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Gara Winner Country Seeni
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Maqaa fayyadamaa (Username) fi jecha darbii (Password) kee galchuun seeni.
                  </p>

                  <form onSubmit={handleLogin} className="mt-5 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Username (Maqaa Fayyadamaa)
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Username kee galchi"
                          autoComplete="username"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-sm font-medium text-slate-700">
                          Password (Jecha Darbii)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('forgot');
                            setError(null);
                          }}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                        >
                          Forgot Password &amp; Username?
                        </button>
                      </div>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password kee galchi"
                          autoComplete="current-password"
                          className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                          aria-label="Mul'isi ykn dhoksi"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full mt-2 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Mirkaneeffamaa jira...' : 'Login (Seeni)'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('forgot');
                        setError(null);
                      }}
                      className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Password fi Username Wallaalee? (Asitti Haaraa Galchi)</span>
                    </button>
                  </form>
                </>
              )}

              {authTab === 'forgot' && (
                <>
                  <div className="text-xs font-medium text-emerald-700 mb-1.5 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Forgot Password &amp; Username (Utuu Ittiin Hin Seenin Dura)</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Password fi Username Haaraa Galchi
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Yoo password ykn username kee wallaalte, eenyummaa kee mirkaneessuun utuu hin seenin dura username fi password haaraa asitti dabali.
                  </p>

                  <form onSubmit={handleForgotReset} className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Gahee Akkaawuntii (Role)
                      </label>
                      <select
                        value={forgotRole}
                        onChange={(e) => setForgotRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="admin">Abbaa Appilikeeshinii / Admin (Mitiku Mamo)</option>
                        <option value="teacher">Barsiisaa (Teacher)</option>
                        <option value="student">Barataa (Student)</option>
                        <option value="parent">Maatii Barataa (Parent)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {forgotRole === 'admin'
                          ? 'Mirkaneessa Abbaa Appilikeeshinii (Email ykn Recovery Code) *'
                          : forgotRole === 'teacher'
                            ? 'Teacher Code ykn Lakkoofsa Bilbilaa *'
                            : 'National ID ykn Student Code *'}
                      </label>
                      <input
                        type="text"
                        value={forgotVerifyKey}
                        onChange={(e) => setForgotVerifyKey(e.target.value)}
                        placeholder={
                          forgotRole === 'admin'
                            ? 'Fkn: mitmamo84@gmail.com ykn Mitiku Mamo'
                            : forgotRole === 'teacher'
                              ? 'Fkn: TCH-001 ykn 09...'
                              : 'Fkn: ET-104201'
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Username / Maqaa Duraa (yoo yaadatte — dirqama miti)
                      </label>
                      <input
                        type="text"
                        value={forgotOldId}
                        onChange={(e) => setForgotOldId(e.target.value)}
                        placeholder="Username duraa ykn duwwaa dhiisi"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Username Haaraa *
                      </label>
                      <input
                        type="text"
                        value={forgotNewUsername}
                        onChange={(e) => setForgotNewUsername(e.target.value)}
                        placeholder="Username haaraa galchi (3+ qubee)"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="password"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="Password haaraa (6+ qubee) *"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        required
                      />
                      <input
                        type="password"
                        value={forgotConfirmPassword}
                        onChange={(e) => setForgotConfirmPassword(e.target.value)}
                        placeholder="Password haaraa mirkaneessi *"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        required
                      />
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {error}
                      </div>
                    )}
                    {forgotSuccess && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                        {forgotSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Haaromsaa jira...' : 'Username & Password Haaraa Olkaa\'ii Seeni'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}

              {authTab === 'register' && (
                <>
                  <div className="text-xs font-medium text-emerald-700 mb-1.5 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Fayyadamaa Haaraa (Seeni &amp; Bank / TeleBirr Irratti Fayyadami)</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Akkaawuntii Haaraa Uummadhu
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Password mataa kee qopheessii seeni; tajaajila Assessment (15 Birr), Med (20 Birr), Final (50 Birr) fi Roster (100 Birr) Bank/TeleBirr irratti kaffaluun active godhadhu.
                  </p>

                  <form onSubmit={handleRegister} className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Maqaa Guutuu *"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      required
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username haaraa *"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                      <input
                        type="text"
                        value={regSubject}
                        onChange={(e) => setRegSubject(e.target.value)}
                        placeholder="Gosa Barnootaa"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password (6+ qubee) *"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Password Mirkanneessi *"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        required
                      />
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Galmaa\'aa jira...' : 'Galmaa\'ii Seeni'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}

              {authTab === 'story' && (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-emerald-700 mb-1">
                      Student Story · National ID Lookup
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      National ID dhaan Seenaa Barataa Ilaali
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">
                      Osoo waraqaa hin baatin National ID qofaan seenaa barataa online dubbisi.
                    </p>
                  </div>

                  <form onSubmit={handleStoryLookup} className="flex gap-2">
                    <input
                      type="text"
                      value={storyNid}
                      onChange={(e) => setStoryNid(e.target.value)}
                      placeholder="National ID (ET-104201)..."
                      className="flex-1 px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
                      required
                    />
                    <button
                      type="submit"
                      disabled={storyLoading}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{storyLoading ? '...' : 'Ilaali'}</span>
                    </button>
                  </form>

                  {storyErr && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                      {storyErr}
                    </div>
                  )}

                  {storyData && (
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 max-h-60 overflow-y-auto">
                      <div className="text-xs font-bold text-slate-900">
                        {storyData.student.fullName} · <span className="font-mono-nums">{storyData.student.nationalId}</span>
                      </div>
                      {storyData.stories.length === 0 ? (
                        <p className="text-xs text-emerald-800">
                          Seenaa Gaarii: Barataan kun naamusa gaariin barate; seenaan badaa tokkoyyuu hin galmoofne.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-200 text-xs">
                          {storyData.stories.map((st) => (
                            <div key={st.id} className="py-2 space-y-0.5">
                              <div className={st.type === 'good' ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                                {st.type === 'good' ? 'Seenaa Gaarii' : 'Seenaa Badaa'} — {st.title} ({st.incidentDate})
                              </div>
                              <p className="text-slate-700">{st.description}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {authTab === 'library' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-600">
                    Kitaabota Afaan Hindi (हिन्दी), qajeelfama Finfinnee 9–12, fi viidiyoowwan Labirar asii gaditti tolaan dubbisii buufadhu.
                  </div>
                  <div className="max-h-[420px] overflow-y-auto pr-1">
                    <LibraryView isAdmin={false} compact />
                  </div>
                </div>
              )}

              {authTab === 'funny' && (
                <div className="max-h-[440px] overflow-y-auto pr-1">
                  <FunnyHubView funnyConfig={funnyConfig} isAdmin={false} />
                </div>
              )}

              {authTab === 'about' && (
                <div className="max-h-[460px] overflow-y-auto pr-1">
                  <AppAboutView settings={{ schoolName, subjectName }} lang={lang} compact />
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                Abbaan Appilikeeshinii (<strong>Mitiku Mamo</strong>) zero balance (0 ETB) dhaan hojjeta; fayyadamtoonni biroon ayyama argachuuf balance qabaachuu qabu.
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span><strong>Winner Country</strong> · Created by <strong>Mitiku Mamo</strong></span>
          <span>Global Active · Zero-Balance Owner · Offline &amp; Data Sync</span>
        </div>
      </footer>
    </div>
  );
};

