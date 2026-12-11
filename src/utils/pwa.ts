import { useEffect, useState } from 'react';
import type {
  ActivityLogEntry,
  AppEnterAlert,
  AppSettings,
  AttendanceRecord,
  ChatMessage,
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
} from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

// ---------------- FULL OFFLINE ADMIN CACHE (IndexedDB + localStorage) & QUEUE ----------------

const ADMIN_CACHE_KEY = 'mite_eco_admin_cache_v2';
const LEGACY_ADMIN_CACHE_KEY = 'mite_eco_admin_cache_v1';
const OFFLINE_QUEUE_KEY = 'mite_eco_offline_queue_v1';
const BOOTSTRAP_CACHE_KEY = 'mite_eco_bootstrap_cache_v1';
const LIBRARY_CACHE_KEY = 'mite_eco_library_cache_v1';

const IDB_NAME = 'mite_eco_offline_db';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'admin_snapshot';

export interface BootstrapCache {
  needsAdminSetup: boolean;
  schoolName: string;
  subjectName: string;
  cachedAt: string;
}

export interface OfflineAdminSnapshot {
  savedAt: string;
  adminUsername: string;
  adminFullName: string;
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
  sufficientLogs?: SufficientWorkLog[];
}

export interface OfflineQueuedMutation {
  id: string;
  url: string;
  method: string;
  body?: string;
  label?: string;
  createdAt: string;
}

function openOfflineIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbSnapshot(snapshot: OfflineAdminSnapshot): Promise<void> {
  const db = await openOfflineIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(snapshot, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore IDB write errors
  } finally {
    db.close();
  }
}

export async function loadOfflineAdminCacheAsync(): Promise<OfflineAdminSnapshot | null> {
  const db = await openOfflineIdb();
  if (db) {
    try {
      const res = await new Promise<OfflineAdminSnapshot | null>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve((req.result as OfflineAdminSnapshot) || null);
        req.onerror = () => resolve(null);
      });
      if (res) return res;
    } catch {
      // fall through
    } finally {
      db.close();
    }
  }
  return loadOfflineAdminCache();
}

export function saveOfflineAdminCache(snapshot: OfflineAdminSnapshot): void {
  // Always persist full snapshot (including base64 uploads) to IndexedDB
  void writeIdbSnapshot(snapshot);

  // Persist synchronous fast snapshot to localStorage (strip oversized registration dataUrls only if quota exceeded)
  try {
    localStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    try {
      const compactRegistrations = (snapshot.registrations || []).map((r) => ({
        ...r,
        studentPhoto: r.studentPhoto ? { ...r.studentPhoto, dataUrl: '' } : null,
        certificateFile: r.certificateFile ? { ...r.certificateFile, dataUrl: '' } : null,
        birthCertificateFile: r.birthCertificateFile
          ? { ...r.birthCertificateFile, dataUrl: '' }
          : null,
        nationalIdFile: r.nationalIdFile ? { ...r.nationalIdFile, dataUrl: '' } : null,
      }));
      localStorage.setItem(
        ADMIN_CACHE_KEY,
        JSON.stringify({ ...snapshot, registrations: compactRegistrations })
      );
    } catch {
      // ignore if browser storage is completely full
    }
  }
}

export function loadOfflineAdminCache(): OfflineAdminSnapshot | null {
  try {
    const raw =
      localStorage.getItem(ADMIN_CACHE_KEY) || localStorage.getItem(LEGACY_ADMIN_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineAdminSnapshot;
  } catch {
    return null;
  }
}

export function saveBootstrapCache(cache: BootstrapCache): void {
  try {
    localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export function loadBootstrapCache(): BootstrapCache | null {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BootstrapCache;
  } catch {
    return null;
  }
}

export function cacheLibraryItems(items: LibraryItem[], categories?: string[]): void {
  try {
    localStorage.setItem(
      LIBRARY_CACHE_KEY,
      JSON.stringify({ items, categories: categories || [], savedAt: new Date().toISOString() })
    );
  } catch {
    // ignore
  }
}

export function loadCachedLibraryItems(): { items: LibraryItem[]; categories: string[] } | null {
  try {
    const raw = localStorage.getItem(LIBRARY_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { items: LibraryItem[]; categories: string[] };
  } catch {
    return null;
  }
}

export function enqueueOfflineMutation(
  url: string,
  method: string,
  body?: unknown,
  label?: string
): void {
  try {
    const existing = getOfflineQueue();
    existing.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url,
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      label,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export function getOfflineQueue(): OfflineQueuedMutation[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function replaceOfflineQueue(items: OfflineQueuedMutation[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } else {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
    }
  } catch {
    // ignore
  }
}

export function clearOfflineQueue(): void {
  try {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch {
    // ignore
  }
}

export async function flushOfflineQueue(
  sender: (item: OfflineQueuedMutation) => Promise<void>
): Promise<{ syncedCount: number; remainingCount: number; error?: string }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }
  let syncedCount = 0;
  const remaining = [...queue];
  try {
    while (remaining.length > 0) {
      const item = remaining[0];
      await sender(item);
      remaining.shift();
      syncedCount++;
      replaceOfflineQueue(remaining);
    }
    return { syncedCount, remainingCount: 0 };
  } catch (err) {
    replaceOfflineQueue(remaining);
    return {
      syncedCount,
      remainingCount: remaining.length,
      error: err instanceof Error ? err.message : 'Offline sync interruption',
    };
  }
}

const OFFLINE_OWNER_AUTH_KEY = 'winner_country_owner_offline_auth_v1';

interface StoredOfflineOwnerAuth {
  username: string;
  fullName: string;
  salt: string;
  digest: string;
  updatedAt: string;
}

async function sha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export async function saveOfflineOwnerCredentials(
  username: string,
  password: string,
  fullName: string
): Promise<void> {
  if (!username.trim() || !password) return;
  try {
    const salt = Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
    const cleanUser = username.trim().toLowerCase();
    const digest = await sha256Hex(`${salt}:${cleanUser}:${password}`);
    const payload: StoredOfflineOwnerAuth = {
      username: cleanUser,
      fullName: fullName.trim() || 'Mitiku Mamo',
      salt,
      digest,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(OFFLINE_OWNER_AUTH_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export async function verifyOfflineOwnerCredentials(
  username: string,
  password: string
): Promise<{ matched: boolean; fullName?: string; username?: string }> {
  try {
    const raw = localStorage.getItem(OFFLINE_OWNER_AUTH_KEY);
    if (!raw) return { matched: false };
    const stored = JSON.parse(raw) as StoredOfflineOwnerAuth;
    const cleanUser = username.trim().toLowerCase();
    if (!stored?.salt || !stored?.digest || stored.username !== cleanUser) {
      return { matched: false };
    }
    const check = await sha256Hex(`${stored.salt}:${cleanUser}:${password}`);
    if (check === stored.digest) {
      return { matched: true, fullName: stored.fullName, username: stored.username };
    }
    return { matched: false };
  } catch {
    return { matched: false };
  }
}

