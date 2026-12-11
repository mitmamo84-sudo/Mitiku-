import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  HelpCircle,
  Info,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiRequest } from '../utils/api';
import type { AppIdeaUpdateItem, AppSettings } from '../types';

// ================= 1. UPDATE MENU VIEW =================

interface AppUpdateViewProps {
  isAdmin: boolean;
  isOnline: boolean;
  offlineQueueCount: number;
  syncingOffline: boolean;
  settings: AppSettings;
  onSyncOffline: () => Promise<void>;
  onSaveUpdatePrefs: (prefs: {
    autoSyncOnOnline: boolean;
    autoUpdateIntervalMin: number;
  }) => Promise<void>;
  onIdeasUpdated?: (ideas: AppIdeaUpdateItem[], newVersion?: string) => void;
}

interface VersionPayload {
  version: string;
  startedAt: string;
  serverTime: string;
  appName?: string;
  creatorName?: string;
}

export const AppUpdateView: React.FC<AppUpdateViewProps> = ({
  isAdmin,
  isOnline,
  offlineQueueCount,
  syncingOffline,
  settings,
  onSyncOffline,
  onSaveUpdatePrefs,
  onIdeasUpdated,
}) => {
  const [checking, setChecking] = useState(false);
  const [applying, setApplying] = useState(false);
  const [currentVersion, setCurrentVersion] = useState<string>(() => {
    try {
      return sessionStorage.getItem('mite_eco_boot_version') || '';
    } catch {
      return '';
    }
  });
  const [serverInfo, setServerInfo] = useState<VersionPayload | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string>('');
  const [swHasWaiting, setSwHasWaiting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const [autoSyncOnOnline, setAutoSyncOnOnline] = useState(
    settings.autoSyncOnOnline !== false
  );
  const [intervalMin, setIntervalMin] = useState<number>(
    settings.autoUpdateIntervalMin ?? 5
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Feature Ideas & Self-Updating Roadmap State
  const [ideas, setIdeas] = useState<AppIdeaUpdateItem[]>(settings.appIdeas || []);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDesc, setIdeaDesc] = useState('');
  const [ideaPriority, setIdeaPriority] = useState<'high' | 'medium' | 'normal'>('high');
  const [savingIdea, setSavingIdea] = useState(false);
  const [ideaNotice, setIdeaNotice] = useState<string>('');

  useEffect(() => {
    setIdeas(settings.appIdeas || []);
  }, [settings.appIdeas]);

  const checkUpdatesNow = async () => {
    setChecking(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/app/version', { cache: 'no-store' });
      if (!res.ok) throw new Error('Server irraa deebiin hin dhufne.');
      const data = (await res.json()) as VersionPayload;
      setServerInfo(data);
      setLastCheckedAt(new Date().toLocaleTimeString());
      if (!currentVersion) {
        setCurrentVersion(data.version);
        try {
          sessionStorage.setItem('mite_eco_boot_version', data.version);
        } catch {
          // ignore
        }
      }

      if ('serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update();
            if (reg.waiting) setSwHasWaiting(true);
          }
        } catch {
          // ignore SW update check errors
        }
      }

      if (currentVersion && data.version && currentVersion !== data.version) {
        setStatusMessage(
          `Fooyya'insi haaraan Winner Country (${data.version}) qophaa'eera! Qabduu "Update & Reload App" cuqaasi.`
        );
      } else {
        setStatusMessage('Appilikeeshiniin Winner Country yeroo ammaa guutummaatti haaraa dha (Up-to-date).');
      }
    } catch {
      setStatusMessage(
        isOnline
          ? 'Check gochuun yeroodhaaf hin milkoofne — irra deebi\'ii yaali.'
          : 'Yeroo ammaa Offline jirta; yeroo onlinen banamu ofumaan check godha.'
      );
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void checkUpdatesNow();
  }, []);

  const handleApplyUpdate = async () => {
    setApplying(true);
    try {
      if (offlineQueueCount > 0 && isOnline) {
        await onSyncOffline();
      }
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        if (reg) {
          await reg.update();
        }
      }
      if (serverInfo?.version) {
        try {
          sessionStorage.setItem('mite_eco_boot_version', serverInfo.version);
        } catch {
          // ignore
        }
      }
      window.location.reload();
    } finally {
      setApplying(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingPrefs(true);
    try {
      await onSaveUpdatePrefs({
        autoSyncOnOnline,
        autoUpdateIntervalMin: intervalMin,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !ideaTitle.trim() || !ideaDesc.trim()) return;
    setSavingIdea(true);
    setIdeaNotice('');
    try {
      const res = await apiRequest<{
        idea: AppIdeaUpdateItem;
        appIdeas: AppIdeaUpdateItem[];
        version: string;
      }>('/api/admin/app-ideas', {
        method: 'POST',
        body: JSON.stringify({
          title: ideaTitle.trim(),
          description: ideaDesc.trim(),
          priority: ideaPriority,
          status: 'applied',
        }),
      });
      setIdeas(res.appIdeas);
      setServerInfo((prev) => (prev ? { ...prev, version: res.version } : prev));
      setCurrentVersion(res.version);
      try {
        sessionStorage.setItem('mite_eco_boot_version', res.version);
      } catch {
        // ignore
      }
      onIdeasUpdated?.(res.appIdeas, res.version);
      setIdeaTitle('');
      setIdeaDesc('');
      setIdeaNotice(
        `Yaadni haaraan "${res.idea.title}" dabalamee sarvariin Winner Country ofuma isaatiin gara ${res.version} update ta'eera!`
      );
    } catch (err) {
      setIdeaNotice(err instanceof Error ? err.message : 'Yaada galchuun hin milkoofne.');
    } finally {
      setSavingIdea(false);
    }
  };

  const handleUpdateIdeaStatus = async (
    id: string,
    status: AppIdeaUpdateItem['status']
  ) => {
    if (!isAdmin) return;
    try {
      const res = await apiRequest<{ appIdeas: AppIdeaUpdateItem[]; version: string }>(
        `/api/admin/app-ideas/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        }
      );
      setIdeas(res.appIdeas);
      setServerInfo((prev) => (prev ? { ...prev, version: res.version } : prev));
      onIdeasUpdated?.(res.appIdeas, res.version);
    } catch {
      // ignore
    }
  };

  const handleDeleteIdea = async (id: string) => {
    if (!isAdmin) return;
    try {
      const res = await apiRequest<{ appIdeas: AppIdeaUpdateItem[]; version: string }>(
        `/api/admin/app-ideas/${id}`,
        { method: 'DELETE' }
      );
      setIdeas(res.appIdeas);
      setServerInfo((prev) => (prev ? { ...prev, version: res.version } : prev));
      onIdeasUpdated?.(res.appIdeas, res.version);
    } catch {
      // ignore
    }
  };

  const hasNewerVersion =
    Boolean(currentVersion && serverInfo?.version && currentVersion !== serverInfo.version) ||
    swHasWaiting;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-emerald-700" />
              <span>Update — Haaromsa Winner Country &amp; Auto-Sync Online</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Appilikeeshinii Winner Country (Created by Mitiku Mamo) yeroodhaa yerootti haaromsi, yaada haaraa ofumaan itti dabali, fi yeroo daataan banamu guutummaatti haa hojjetu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={checking}
              onClick={() => void checkUpdatesNow()}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Check Godhaa Jira...' : 'Check Updates Now'}</span>
            </button>
            <button
              type="button"
              disabled={applying}
              onClick={() => void handleApplyUpdate()}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{applying ? 'Haaromsaa Jira...' : 'Update & Reload App'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
            <div className="text-slate-500">Version Ammaa (Active)</div>
            <div className="font-mono-nums font-bold text-slate-900 text-sm mt-1">
              {currentVersion || serverInfo?.version || 'Winner Country Live'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Server: {serverInfo?.version || 'Checking...'}
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
            <div className="text-slate-500">Haala Haaromsaa</div>
            <div className={`font-bold text-sm mt-1 ${hasNewerVersion ? 'text-amber-700' : 'text-emerald-700'}`}>
              {hasNewerVersion ? 'Update Haaraan Qophaa\'eera' : 'Up-to-Date (Haaraa)'}
            </div>
            <div className="text-[11px] font-mono-nums text-slate-500 mt-0.5">
              Last check: {lastCheckedAt || '—'}
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
            <div className="text-slate-500">Network &amp; Auto-Sync</div>
            <div className="font-bold text-slate-900 text-sm mt-1 flex items-center gap-1.5">
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-700" /> : <WifiOff className="w-3.5 h-3.5 text-amber-700" />}
              <span>{isOnline ? 'Online (Auto-Sync ON)' : 'Offline Mode'}</span>
            </div>
            <div className="text-[11px] font-mono-nums text-slate-500 mt-0.5">
              Pending Queue: {offlineQueueCount} items
            </div>
          </div>

          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50">
            <div className="text-slate-500">Server Started At</div>
            <div className="font-mono-nums font-bold text-slate-900 text-xs mt-1">
              {serverInfo?.startedAt ? serverInfo.startedAt.replace('T', ' ').slice(0, 19) : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Schedule: {intervalMin > 0 ? `Every ${intervalMin} min` : 'Manual Only'}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 flex items-center justify-between gap-3">
            <span>{statusMessage}</span>
            {offlineQueueCount > 0 && isOnline && (
              <button
                type="button"
                disabled={syncingOffline}
                onClick={() => void onSyncOffline()}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                {syncingOffline ? 'Syncing...' : `Sync Offline (${offlineQueueCount})`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Periodic Auto-Update & Auto-Sync Schedule Controls (Admin) */}
      {isAdmin && (
        <form onSubmit={handleSavePrefs} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Qindaa&apos;ina Auto-Update &amp; Auto-Sync (Admin Schedule)
          </h3>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSyncOnOnline}
              onChange={(e) => setAutoSyncOnOnline(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-emerald-700"
            />
            <span>
              Yeroo onlinen banamu jijjiiramni offline hundi ofumaan sarvara waliin haa wal-qabsiifamu (Auto-Sync on Online Open)
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Yeroo Auto-Update Check (Update Schedule)
              </label>
              <select
                value={intervalMin}
                onChange={(e) => setIntervalMin(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value={5}>Daqiiqaa 5 hundaan ofumaan check godhi (Recommended)</option>
                <option value={15}>Daqiiqaa 15 hundaan check godhi</option>
                <option value={60}>Sa&apos;aatii 1 hundaan check godhi</option>
                <option value={0}>Harka kootiin qofa (Manual Check Only)</option>
              </select>
            </div>
            <div>
              <button
                type="submit"
                disabled={savingPrefs}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                {savingPrefs ? 'Olkaa\'aa jira...' : 'Save Update Schedule'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Self-Updating Feature & Ideas Board */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-emerald-700" />
            <span>Yaada Haaraa Itti Dabali &amp; Ofumaan Update Godhi (Self-Updating Ideas · {ideas.length})</span>
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Yaada appilikeeshinii kanaaf dabaluu barbaaddu yoo galchite, sarvariin ofuma isaatiin revision haaraa uumee fayyadamtoota hundaaf update labsa.
          </p>
        </div>

        {isAdmin && (
          <form onSubmit={handleAddIdea} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Mata duree yaada haaraa (Fkn: Offline Voice Sync) *"
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                required
              />
              <select
                value={ideaPriority}
                onChange={(e) => setIdeaPriority(e.target.value as 'high' | 'medium' | 'normal')}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="high">Sadarkaa Ol&apos;aanaa (High)</option>
                <option value="medium">Giddugaleessa (Medium)</option>
                <option value="normal">Idilee (Normal)</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={ideaDesc}
              onChange={(e) => setIdeaDesc(e.target.value)}
              placeholder="Ibsa bal'aa waan dabalamee hojjetamu qabuu barreessi..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              required
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {ideaNotice && (
                <span className="text-emerald-800 font-semibold">{ideaNotice}</span>
              )}
              <button
                type="submit"
                disabled={savingIdea}
                className="ml-auto px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{savingIdea ? 'Update gochaa jira...' : 'Yaada Dabali & Auto-Update'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100 text-xs">
          {ideas.length === 0 ? (
            <p className="py-4 text-slate-500">Yaadni dabalame hin jiru.</p>
          ) : (
            ideas.map((item) => (
              <div key={item.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{item.title}</span>
                    <span
                      className={`font-semibold ${
                        item.status === 'applied'
                          ? 'text-emerald-700'
                          : item.status === 'in_progress'
                            ? 'text-sky-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {item.status === 'applied'
                        ? 'Applied & Active'
                        : item.status === 'in_progress'
                          ? 'In Progress'
                          : 'Planned'}
                    </span>
                    <span className="text-slate-400">· {item.addedBy}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{item.description}</p>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        void handleUpdateIdeaStatus(
                          item.id,
                          e.target.value as AppIdeaUpdateItem['status']
                        )
                      }
                      className="px-2 py-1 border border-slate-300 rounded bg-white text-[11px]"
                    >
                      <option value="applied">Applied</option>
                      <option value="in_progress">In Progress</option>
                      <option value="planned">Planned</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleDeleteIdea(item.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Haqi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Release Notes */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">
          Seenaa Fooyya&apos;insaa (Winner Country Release Milestones)
        </h3>
        <div className="divide-y divide-slate-100 text-xs">
          <div className="py-2.5 flex flex-wrap justify-between gap-2">
            <span className="font-semibold text-slate-900">
              Winner Country Global Edition · Created by Mitiku Mamo · Forgot Pass/User · Zero-Balance Owner · Ideas Auto-Update
            </span>
            <span className="font-mono-nums text-emerald-700">Latest Release</span>
          </div>
          <div className="py-2.5 flex flex-wrap justify-between gap-2">
            <span className="text-slate-700">
              All History Voice/Text Chat, Edit All, NID Proximity Scan, Record Event, App Enter (4-3-1 Guard), Funny, Nete &amp; Store User
            </span>
            <span className="font-mono-nums text-slate-500">v2.5 Platform Upgrade</span>
          </div>
          <div className="py-2.5 flex flex-wrap justify-between gap-2">
            <span className="text-slate-700">
              KG–PhD Curriculum, Transfer Sheet 60/40/100, Finfinnee Certificate, Offline Admin PWA, Bank &amp; TeleBirr
            </span>
            <span className="font-mono-nums text-slate-500">v1.0–2.0 Foundation</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ================= 2. ABOUT MENU VIEW (HISTORY, BOLD OWNER, FULL GUIDE) =================

interface GuideItem {
  id: string;
  tab?: string;
  number: string;
  titleOm: string;
  titleEn: string;
  summaryOm: string;
  summaryEn: string;
  stepsOm: string[];
  stepsEn: string[];
}

const MITE_ECO_GUIDE_ITEMS: GuideItem[] = [
  {
    id: 'guide-gradebook',
    tab: 'gradebook',
    number: '01',
    titleOm: 'Gabatee Qabxii, Copy-Paste Haqaa & Provisional Excel',
    titleEn: 'Score Gradebook, Truthful Copy-Paste & Provisional Excel',
    summaryOm: 'Maqaa fi qabxii barattootaa Excel irraa copy gootee akkuma jirutti (utuu lakkoofsa hin jijjiirin) itti naquu fi addaan baasuu.',
    summaryEn: 'Copy-paste student names and exact scores without altering values, classify tiers, and export Provisional Excel.',
    stepsOm: [
      'Jalqaba gubbaatti maqaa barsiisaa, kutaa, gosa barnootaa fi semestera filadhu.',
      'Qabduu "Maqaa & Qabxii Copy-Paste Galchi" cuqaasii tarree barattootaa paste godhi ykn faayila Excel (.xlsx) fe\'i.',
      'Winner Country ofuma isaatiin 9 fi 9 gadi, 10 fi 10 ol, fi 15 fi 15 ol jedhee adda baasa; Excel Provisional buufadhu.',
    ],
    stepsEn: [
      'Set Teacher Name, Grade, Subject, and Semester at the top bar.',
      'Click Copy-Paste Names & Scores or upload an .xlsx file to import exact numbers.',
      'Scores auto-classify into <=9, >=10, and >=15 buckets and export to Provisional Protocol Excel.',
    ],
  },
  {
    id: 'guide-assessment-transfer',
    tab: 'transfer',
    number: '02',
    titleOm: 'Assessment (8%, 3%, 4%...), Transfer Sheet (60/40/100) & Roster',
    titleEn: 'Continuous Assessment, Transfer Sheet (60/40/100) & Roster',
    summaryOm: 'Foormii Semestera 1ffaa fi 2ffaa (Class work 3%, Homework 3%, Group 4%, Activity 4%, Practical 5%, Assignment 5%, Project 4%, Field 4%, Med 20% = 60% + Final 40% = 100%).',
    summaryEn: 'Semester 1 & 2 Continuous Assessment (60%) + Final Exam (40%) flowing automatically into Transfer Sheet & Roster.',
    stepsOm: [
      'Qabxiin Semestera 1ffaa fi 2ffaa guutame ofumaan Transfer Sheet (40% + 60% = 100%) fi Roster jalatti darba.',
      'Bulchaan (Admin) qofti Settings keessatti dhibbeentaa Assessment (8%, 3%, 4%...) jijjiiruu danda\'a.',
      'Roster irratti amala A, B, C, D, hafuu fi dhiira/dhalaa addaan ba\'a; yeroo Sem 2 seenu Sem 1 hayyama Admin malee hin edit ta\'u.',
    ],
    stepsEn: [
      'Semester scores flow directly into Transfer Sheet (60% + 40% = 100%) and Roster.',
      'Only Admin can edit assessment weight percentages in Settings.',
      'Semester 1 locks automatically once Semester 2 starts; Semester 2 locks after deadline.',
    ],
  },
  {
    id: 'guide-certificate-story',
    tab: 'certificates',
    number: '03',
    titleOm: 'The end Certificate & Student Story (National ID)',
    titleEn: 'Official Finfinnee Certificate & Student Story Registry',
    summaryOm: 'Certificate guutuu amala A/B/C/D, seenaa gaarii fi badaa jalatti barreeffamu, fi Lakk. National IDtiin online dubbifamu.',
    summaryEn: 'Complete certificate with conduct A–D, good/bad history remarks, and National ID story lookup.',
    stepsOm: [
      'Menu "The end Certificate" banuun maqaa barataa filadhu; seenaan badaa yoo hin jirre ofumaan "Barataa Gaarii" jedhee maxxansa.',
      'Student Story keessatti seenaan gaariis ta\'ee badaan erga save ta\'ee hayyama Admin malee haquun hin danda\'amu.',
      'Chatti irratti jechi hin malle yoo barreeffame ofumaan Certificate fi Student Story jalatti galmaa\'a.',
    ],
    stepsEn: [
      'Select any student under The end Certificate to view/print their complete official certificate.',
      'Good and bad Student Story records cannot be deleted without Admin authorization.',
      'Abusive chat language is automatically logged to Student Story / Certificate remarks.',
    ],
  },
  {
    id: 'guide-curriculum-reg',
    tab: 'registration',
    number: '04',
    titleOm: 'Sadarkaa Barnootaa (KG–PhD) & Registration Student',
    titleEn: 'Education Levels (KG–Doctorate) & Multi-Generation Admission',
    summaryOm: 'KG (Keejii) irraa hanga Doctorate (PhD) gosa barnootaa jijjiiruu fi galmee barataa guutuu suuraa Camera/Photo wajjin raawwachuu.',
    summaryEn: 'Manage all 15 education levels from KG to PhD and complete student registration with Camera/Document uploads.',
    stepsOm: [
      'Sadarkaa Barnootaa (KG–PhD) keessatti gosa barnootaa dabaluu fi hir\'isuu dandeessa; Average fi Rank ofumaan shallagama.',
      'Registration Student keessatti maqaa barataafi haadhaa hanga akaakayyuutti, bara dhalootaa, Camera/Photo, Certificate fi National ID fe\'i.',
      'Barataa tokko save jechaa itti fufi, xumura irratti Submit cuqaasuun username fi password ofumaan uumi.',
    ],
    stepsEn: [
      'Add or remove subjects per level (KG through Doctorate) with automatic N-subject Average and Rank.',
      'Capture student photos via Camera/File along with birth dates, guardian details, and National ID documents.',
      'Save each student sequentially, then click Final Submit to generate Student & Parent login credentials.',
    ],
  },
  {
    id: 'guide-nid-attendance',
    tab: 'nid',
    number: '05',
    titleOm: 'NID Scan, Attendance Marataa & Hirmaannaa Online',
    titleEn: 'NID Classroom Proximity Scan, Roll Call & Online Attendance',
    summaryOm: 'Daree keessatti National ID scan godhuun barataa argame ✓, hayyamaan Permission, hafes Absent ofumaan gochuu.',
    summaryEn: 'Scan National IDs with classroom distance radius to mark Present ✓, Permission, and Absent automatically.',
    stepsOm: [
      'Menu "NID (National ID)" banuun fageenya daree (m) murteessii ID scan godhi ykn maqaa copy-paste galchi.',
      'Barattoonni online hirmaatan portaaalii ofii irraa Check-In yoo godhan maatiin mana taa\'ee ilaala.',
    ],
    stepsEn: [
      'Open NID, configure classroom distance radius, and scan IDs or copy-paste Attendance Marataa.',
      'Students check in online from their Student Portal while parents monitor live in Parent Portal.',
    ],
  },
  {
    id: 'guide-profile-edit-all',
    tab: 'profile_edit',
    number: '06',
    titleOm: 'Profile Edit, Edit All, Qaccessa & Nete',
    titleEn: 'Profile Edit, Edit All, Qaccessa & Nete Notes',
    summaryOm: 'Bakka tokkotti odeeffannoo profile hunda gulaaluu, gabatee qabxii waliigalaa edit gochuu, qabxii darbiinsaa gaafachuu fi yaadannoo Nete.',
    summaryEn: 'Edit every profile field in one studio, bulk edit all students, filter pass marks in Qaccessa, and keep colored notes.',
    stepsOm: [
      'Profile Edit banaa barataa, maatii, barsiisaa fi account Abbaa Appilikeeshinii iddoo tokkotti sirreessi.',
      'Edit All keessatti maqaa, NID, saala, qabxii fi amala barattoota baay\'ee yeroo tokkotti fooyyessi ykn haaraa dabali.',
      'Nete keessatti yaadannoo halluu 7n Auto-Save waliin qopheessii gara .TXT buufadhu.',
    ],
    stepsEn: [
      'Use Profile Edit to edit student, family, registration, teacher, and owner profiles in one place.',
      'Use Edit All for fast spreadsheet-style bulk updates and student additions/removals.',
      'Use Nete for color-coded auto-saved notes with .TXT export.',
    ],
  },
  {
    id: 'guide-history-library-funny',
    tab: 'all_history',
    number: '07',
    titleOm: 'All History (Sagalee & Chatti), Labirar & Funny Hub',
    titleEn: 'All History Voice/Text Archive, Labirar Books & Funny Hub',
    summaryOm: 'Waliin haasaa sagalee (Voice Note) fi barreeffamaa hunda, kitaabota Hindi/PDF Labirar fi tajaajila TikTok/Gemini/ChatGPT Funny.',
    summaryEn: 'Searchable voice and text chat archive, Hindi & Finfinnee library books, and Admin-controlled TikTok/AI Funny hub.',
    stepsOm: [
      'Chatti keessatti qabduu Mic cuqaasuun sagalee waraabii ergi; hundumtuu All History jalatti kuufama.',
      'Labirar keessatti kitaabota Hindi fi PDF bilisaan dubbisi ykn buufadhu.',
      'Funny keessatti TikTok, Gemini AI, ChatGPT fi Social Media banadhu (Admin ON/OFF gochuu danda\'a).',
    ],
    stepsEn: [
      'Record voice messages in Chat; every text and voice thread is archived under All History.',
      'Read or download Hindi books, Finfinnee PDFs, and media freely in Labirar.',
      'Access TikTok, Gemini, ChatGPT, and social links in Funny when enabled by Admin.',
    ],
  },
  {
    id: 'guide-security-enter-bank',
    tab: 'app_enter',
    number: '08',
    titleOm: 'Security, App Enter (4-3-1 Guard), Record Event, Store User & Bank',
    titleEn: 'Security Defense, App Enter Unblock, Record Event & 200 ETB Rule',
    summaryOm: 'Eegumsa cabsa password (4x -> 10m -> 3x -> 2h -> 1x -> BLOCKED), galmee gochaa sa\'aatii HH:MM:SS, Store User fi Bank/TeleBirr.',
    summaryEn: 'Progressive 4-3-1 login defense with Admin Unblock, timestamped Record Event, Store User, and TeleBirr/Bank gates.',
    stepsOm: [
      'Namni dogoggoraan seenuuf yaalu: 4x -> daqiiqaa 10, 3x -> sa\'aatii 2, 1x -> BLOCKED ta\'ee IP, maqaa fi NID waliin App Enteritti gabaafama.',
      'Admin qofti App Enter keessaa Unblock gochuu fi Store User keessatti password haaromsuu danda\'a.',
      'Namni biraan edit gochuuf Bank Account & Tele Birr jalatti kaffaltii 200 ETB mirkaneessuu qaba.',
    ],
    stepsEn: [
      'Failed logins lock progressively (4 fails -> 10m -> 3 fails -> 2h -> 1 fail -> permanent Block) and alert Admin in App Enter.',
      'Only Admin can unblock locked accounts and reset credentials in Store User.',
      'Non-admin staff verify the 200 ETB edit access payment under Bank Account & Tele Birr.',
    ],
  },
  {
    id: 'guide-offline-sync-update',
    tab: 'update',
    number: '09',
    titleOm: 'Offline Mode, Auto-Sync Online Open & App Update',
    titleEn: 'Offline Mode, Automatic Online Sync & App Updates',
    summaryOm: 'Interneetii malee offline hojjechuu, yeroo onlinen banamu ofumaan sync ta\'uu, fi menu Update irraa appilikeeshinii haaromsuu.',
    summaryEn: 'Work 100% offline, automatically synchronize queued changes when online opens, and update from the Update menu.',
    stepsOm: [
      'Yeroo interneetiin hin jirre Bulchaan Offline Mode seenee qabxii, certificate fi registration hojjechuu danda\'a.',
      'Yeroo onlinen banamu Winner Country jijjiirama kuufame ofuma isaatiin sarvara waliin sync godha.',
      'Menu "Update" cuqaasuun version haaraa check godhiitii yeroo barbaaddetti haaromsi.',
    ],
    stepsEn: [
      'Admin can enter Offline Mode anytime to edit scores, registrations, and certificates without internet.',
      'Upon opening or reconnecting online, queued offline edits synchronize automatically with the server.',
      'Open the Update menu anytime to check for new versions and apply updates cleanly.',
    ],
  },
  {
    id: 'guide-sufficient-anticorruption',
    tab: 'sufficient',
    number: '10',
    titleOm: 'Sufficient (Gahumsa Barsiisaa, Farra-Corruption), Login/Logout & Menu Edit',
    titleEn: 'Sufficient Competency, Anti-Corruption Ledger, Login/Logout & Workers/Menu Edit',
    summaryOm: 'Hojiin barsiisaa hundi online galmaa\'ee SHA-256tiin qabxii gahumsaa argata, amalli barataa ulaagaa 5n madaalama, maqaan Menu fi hojjettoonni Profile Edit keessatti sirreeffamu.',
    summaryEn: 'Teachers log work online under SHA-256 anti-corruption auditing, evaluate conduct thoughtfully with a 5-point rubric, and Admin can rename Menu items & edit workers.',
    stepsOm: [
      'Menu "Sufficient" keessatti hojii online galmeessuun qabxii gahumsaa argadhu; Admin immoo SHA-256 chain fi shakkii corruption sakatta\'a.',
      'Profile Edit ykn Roster keessatti Madaallii Amalaa Itti Yaadamee (Rubric 5) fayyadamuun amala barataa A/B/C/D qopheessi.',
      'Profile Edit -> Hojjettoota & Maqaa Menu jalatti hojjettoota fi maqaa tarree Menu hundumaa sirreessi; Login fi Logouttiin nageenya eegi.',
    ],
    stepsEn: [
      'Log teacher online work inside Sufficient for verifiable scorecards and SHA-256 anti-corruption auditing.',
      'Use the 5-Criteria Thoughtful Conduct Rubric in Profile Edit or Roster before saving conduct grades.',
      'Edit workers and rename any Menu label inside Profile Edit, and sign in/out cleanly via Login & Logout.',
    ],
  },
];

interface AppAboutViewProps {
  settings?: Partial<AppSettings>;
  appOwnerName?: string;
  lang: string;
  compact?: boolean;
  onNavigateTab?: (tab: string) => void;
}

export const AppAboutView: React.FC<AppAboutViewProps> = ({
  settings,
  appOwnerName,
  lang,
  compact = false,
  onNavigateTab,
}) => {
  const [guideSearch, setGuideSearch] = useState('');
  const [resolvedOwner, setResolvedOwner] = useState<string>(
    appOwnerName || settings?.appOwnerName || ''
  );

  useEffect(() => {
    if (appOwnerName || settings?.appOwnerName) {
      setResolvedOwner(appOwnerName || settings?.appOwnerName || '');
      return;
    }
    void fetch('/api/public/about')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { appOwnerName?: string } | null) => {
        if (d?.appOwnerName) setResolvedOwner(d.appOwnerName);
      })
      .catch(() => {
        // ignore offline fetch
      });
  }, [appOwnerName, settings?.appOwnerName]);

  const ownerDisplay =
    resolvedOwner.trim() || 'Mitiku Mamo';

  const filteredGuides = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    if (!q) return MITE_ECO_GUIDE_ITEMS;
    return MITE_ECO_GUIDE_ITEMS.filter(
      (g) =>
        g.titleOm.toLowerCase().includes(q) ||
        g.titleEn.toLowerCase().includes(q) ||
        g.summaryOm.toLowerCase().includes(q) ||
        g.summaryEn.toLowerCase().includes(q) ||
        g.stepsOm.some((s) => s.toLowerCase().includes(q))
    );
  }, [guideSearch]);

  const isEn = lang === 'en';

  return (
    <div className="space-y-6">
      {/* Bold App Owner & Story Header */}
      <div className={`bg-white border border-slate-200 rounded-xl ${compact ? 'p-4' : 'p-6'} space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Info className="w-5 h-5 text-emerald-700" />
              <span>About Winner Country — Seenaa Appilikeeshinii &amp; Qajeelfama Fayyadamaa</span>
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              {isEn
                ? 'Winner Country (created by Mitiku Mamo) is a globally active academic ledger, curriculum, attendance, digital library, communication, and school security platform designed to preserve student scores truthfully, generate Finfinnee & KG–PhD certificates, and operate reliably worldwide on both mobile data and offline.'
                : 'Winner Country appilikeeshinii addunyaa guutuutti daataa fi offline dhaan hojjetu kan qabxii barataa haqaaf dhugaatti utuu hin jijjiirin herreguu, certificate Magaalaa Finfinnee (KG hanga PhD) baasuu, hirmaannaa NID/online hordofuu, kitaabota Labirar dubbisuu, fi nageenya mana barumsaa guutummaatti to\'achuuf qophaa\'eedha.'}
            </p>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('update')}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check Update</span>
            </button>
          )}
        </div>

        {/* Mandatory BOLD Owner & Creator Attribution Box */}
        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Award className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
            <div className="text-sm text-slate-900 space-y-1">
              <div>
                <strong className="font-extrabold text-slate-950">
                  Abbaa Appilikeeshinii fi Uumaan (Creator &amp; Owner of Winner Country): {ownerDisplay}
                </strong>
              </div>
              <div className="text-xs text-slate-700">
                <strong className="font-bold text-slate-900">
                  Winner Country Global Education Platform · {settings?.schoolName || 'Mana Barumsaa Sadarkaa 2ffaa'} ({settings?.academicYear || '2019 / 2026'})
                </strong>
              </div>
              <div className="text-xs text-emerald-900">
                <strong className="font-bold">Zero Balance (0 ETB):</strong> Abbaa Appilikeeshinii (<strong>Mitiku Mamo</strong>) biratti bilisaan hojjeta; fayyadamtoonni biroon ayyama argachuuf balance qabaachuu qabu.
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-700 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <strong className="font-bold">Global Data · Offline Admin · Auto-Sync</strong>
          </div>
        </div>

        {/* History / Purpose Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
              <span>Seenaa &amp; Kaayyoo (History)</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Rakkina qabxii copy-paste gochuu, dogoggora herrega Transfer Sheet (60%+40%), qophii Certificate fi hojii offline furuuf Winner Country bifa ammayyaatiin ijaarame.
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>Eenyuuf Hojjeta? (4 Roles + Balance)</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Bulchaa (<strong>Mitiku Mamo</strong> — Zero Balance Unlimited), Barsiisaa, Barataa (National ID), fi Maatii Barataa (Balance active qabaachuu qabu).
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/60 space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>Afaanota &amp; Global Data Sync</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Afaan Oromoo, English, አማርኛ fi afaan dabalataa deeggara; daataa bilbilaatiin addunyaa guutuutti hojjeta, offline irraa yeroo onlinen banamus ofumaan sync ta&apos;a.
            </p>
          </div>
        </div>
      </div>

      {/* Complete Interactive User Guide */}
      <div className={`bg-white border border-slate-200 rounded-xl ${compact ? 'p-4' : 'p-6'} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Qajeelfama Fayyadamaa Guutuu (Complete Step-by-Step User Guide)
            </h3>
            <p className="text-xs text-slate-500">
              Waan Winner Country hojjetu hundumaa as jalatti dubbisiitii salphaatti itti fayyadami.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Qajeelfama barbaadi (fkn: Certificate, NID, Sync)..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGuides.map((g) => (
            <div
              key={g.id}
              className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">
                    {g.number}. {isEn ? g.titleEn : g.titleOm}
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? g.summaryEn : g.summaryOm}
                </p>
                <ol className="space-y-1 text-xs text-slate-700 list-decimal list-inside pt-1">
                  {(isEn ? g.stepsEn : g.stepsOm).map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
              {onNavigateTab && g.tab && (
                <div className="pt-2 border-t border-slate-200/70 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigateTab(g.tab!)}
                    className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Bani / Hojjedhu</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
