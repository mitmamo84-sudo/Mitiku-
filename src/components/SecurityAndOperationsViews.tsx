import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Download,
  History,
  LockOpen,
  MapPin,
  Mic,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import type {
  AppEnterAlert,
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  ChatMessage,
  ComputedStudent,
  LoginSecurityState,
  RecordEventItem,
  RecordEventScope,
  RecordEventType,
} from '../types';
import { VoiceRecorderControl } from './VoiceRecorderControl';

// ================= 1. ALL HISTORY (ALL TEXT + VOICE CHATS) =================

interface AllHistoryViewProps {
  chatMessages: ChatMessage[];
  students: ComputedStudent[];
  onSendChat: (studentId: string, text: string, audioDataUrl?: string, audioDurationSec?: number) => Promise<void>;
  onSelectProfile?: (studentId: string) => void;
}

export const AllHistoryView: React.FC<AllHistoryViewProps> = ({
  chatMessages,
  students,
  onSendChat,
  onSelectProfile,
}) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'voice' | 'text' | 'flagged'>('all');
  const [replyTarget, setReplyTarget] = useState('all');
  const [replyText, setReplyText] = useState('');
  const [replyAudio, setReplyAudio] = useState('');
  const [replyDur, setReplyDur] = useState(0);
  const [sending, setSending] = useState(false);

  const voiceCount = useMemo(
    () => chatMessages.filter((m) => m.messageType === 'voice' || Boolean(m.audioDataUrl)).length,
    [chatMessages]
  );
  const flaggedCount = useMemo(
    () => chatMessages.filter((m) => m.flaggedBad).length,
    [chatMessages]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...chatMessages]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((m) => {
        if (filterType === 'voice' && !m.audioDataUrl && m.messageType !== 'voice') return false;
        if (filterType === 'text' && (m.audioDataUrl || m.messageType === 'voice')) return false;
        if (filterType === 'flagged' && !m.flaggedBad) return false;
        if (!q) return true;
        return (
          m.senderName.toLowerCase().includes(q) ||
          (m.studentName || '').toLowerCase().includes(q) ||
          m.text.toLowerCase().includes(q)
        );
      });
  }, [chatMessages, search, filterType]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() && !replyAudio) return;
    setSending(true);
    try {
      await onSendChat(replyTarget, replyText.trim(), replyAudio || undefined, replyDur || undefined);
      setReplyText('');
      setReplyAudio('');
      setReplyDur(0);
    } finally {
      setSending(false);
    }
  };

  const handleExport = () => {
    const rows = [
      ['Date/Time', 'Sender', 'Role', 'Student/Target', 'Type', 'Message', 'Flagged'].join(','),
      ...filtered.map((m) =>
        [
          m.createdAt,
          `"${m.senderName.replace(/"/g, '""')}"`,
          m.senderRole,
          `"${(m.studentName || m.studentId).replace(/"/g, '""')}"`,
          m.audioDataUrl ? 'Voice' : 'Text',
          `"${m.text.replace(/"/g, '""')}"`,
          m.flaggedBad ? 'YES' : 'NO',
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mite-eco-all-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-700" />
            All History — Kuusa Waliin Haasaa Sagalee (Voice) &amp; Chatti Hundaa
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Waliin haasaan barattootaa, maatii, barsiisotaa fi bulchaa hundi (sagalees ta&apos;e barreeffama) ofumaan as keessatti kuufama.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800">
            Walii Gala: <strong>{chatMessages.length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            Voice: <strong>{voiceCount}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
            Flagged: <strong>{flaggedCount}</strong>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white hover:bg-emerald-900 font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Send Voice or Text directly */}
      <form onSubmit={handleSend} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Ergaa Sagalee (Voice Chat) ykn Barreeffama Haaraa Ergi
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={replyTarget}
            onChange={(e) => setReplyTarget(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
          >
            <option value="all">Barattoota &amp; Maatii Hundumaaf</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.nationalId})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Ergaa chatti barreessi ykn sagalee waraabi..."
            className="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <VoiceRecorderControl
            onRecorded={(url, dur) => {
              setReplyAudio(url);
              setReplyDur(dur);
            }}
          />
          <button
            type="submit"
            disabled={sending || (!replyText.trim() && !replyAudio)}
            className="px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50"
          >
            {sending ? 'Ergaa jira...' : 'Ergi'}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'voice', 'text', 'flagged'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                filterType === t
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t === 'all'
                ? 'Hunduma'
                : t === 'voice'
                  ? 'Sagalee (Voice)'
                  : t === 'text'
                    ? 'Barreeffama (Text)'
                    : 'Haasaa Hamaa (Flagged)'}
            </button>
          ))}
        </div>
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maqaa ykn ergaa barbaadi..."
            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* History List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Seenaan waliin haasaa hin argamne.
          </div>
        ) : (
          filtered.map((m) => (
            <div
              key={m.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                m.flaggedBad ? 'bg-rose-50/50' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900">{m.senderName}</span>
                  <span className="text-slate-400">·</span>
                  <span className="uppercase font-semibold text-emerald-800">{m.senderRole}</span>
                  <span className="text-slate-400">→</span>
                  {m.studentId !== 'all' && onSelectProfile ? (
                    <button
                      type="button"
                      onClick={() => onSelectProfile(m.studentId)}
                      className="text-emerald-700 underline hover:text-emerald-900 font-medium"
                    >
                      {m.studentName || m.studentId}
                    </button>
                  ) : (
                    <span className="text-slate-700 font-medium">
                      {m.studentName || 'Hundumaaf'}
                    </span>
                  )}
                  {m.audioDataUrl && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Mic className="w-3 h-3" /> Voice ({m.audioDurationSec || 1}s)
                      </span>
                    </>
                  )}
                  {m.flaggedBad && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="text-rose-700 font-bold">Haasaa Hamaa (Flagged)</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-800">{m.text}</p>
                {m.audioDataUrl && (
                  <audio src={m.audioDataUrl} controls className="h-8 mt-1.5 max-w-xs" />
                )}
              </div>
              <div className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                {m.createdAt.slice(0, 10)} · {m.createdAt.slice(11, 19)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ================= 2. NID (NATIONAL ID CLASSROOM SCAN + ATTENDANCE ROLL) =================

interface NidAttendanceViewProps {
  students: ComputedStudent[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  onScanAttendance: (payload: {
    date: string;
    roomName: string;
    maxDistanceMeters: number;
    autoMarkAbsentRemaining: boolean;
    scannedIds: Array<{ nationalId: string; distanceMeters?: number; status?: string; note?: string }>;
  }) => Promise<void>;
  onImportAttendance: (
    date: string,
    rows: Array<{ key: string; status: string; note?: string }>
  ) => Promise<void>;
  onUpdateAttendance: (studentId: string, date: string, status: AttendanceStatus, note?: string) => Promise<void>;
  onDeleteAttendance: (attendanceId: string) => Promise<void>;
  onSelectProfile?: (studentId: string) => void;
}

export const NidAttendanceView: React.FC<NidAttendanceViewProps> = ({
  students,
  attendance,
  settings,
  onScanAttendance,
  onImportAttendance,
  onUpdateAttendance,
  onDeleteAttendance,
  onSelectProfile,
}) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [roomName, setRoomName] = useState(settings.nidConfig?.roomName || 'Daree 10A');
  const [maxDistanceMeters, setMaxDistanceMeters] = useState(
    settings.nidConfig?.maxDistanceMeters && settings.nidConfig.maxDistanceMeters <= 10
      ? settings.nidConfig.maxDistanceMeters
      : 2
  );
  const [autoMarkAbsent, setAutoMarkAbsent] = useState(true);
  const [scanInput, setScanInput] = useState('');
  const [distanceInput, setDistanceInput] = useState('1.4');
  const [cameraActive, setCameraActive] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Attendance Roll copy-paste & add state
  const [pasteRollText, setPasteRollText] = useState('');
  const [addStudentId, setAddStudentId] = useState(students[0]?.id || '');
  const [addStatus, setAddStatus] = useState<AttendanceStatus>('present');
  const [addNote, setAddNote] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const dayMap = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    attendance
      .filter((a) => a.date === date)
      .forEach((a) => {
        if (!m.has(a.studentId)) m.set(a.studentId, a);
      });
    return m;
  }, [attendance, date]);

  const counts = useMemo(() => {
    let present = 0;
    let permission = 0;
    let absent = 0;
    students.forEach((s) => {
      const rec = dayMap.get(s.id);
      if (rec?.status === 'present' || rec?.status === 'online') present++;
      else if (rec?.status === 'permission') permission++;
      else if (rec?.status === 'absent') absent++;
    });
    return { present, permission, absent, unmarked: Math.max(0, students.length - present - permission - absent) };
  }, [students, dayMap]);

  const startCameraScan = async () => {
    setFeedback('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setFeedback('Kameeraan browser kana irratti hin argamne.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setFeedback('Hayyama kameeraa banuu hin dandeenye.');
    }
  };

  const stopCameraScan = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const checkClassroomGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS browser irratti hin jiru.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus(
          `GPS Daree: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)}m)`
        );
      },
      () => setGpsStatus('Hayyama GPS argachuu hin dandeenye.')
    );
  };

  const handleSingleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = scanInput.trim();
    if (!raw) return;
    setBusy(true);
    setFeedback('');
    try {
      await onScanAttendance({
        date,
        roomName,
        maxDistanceMeters,
        autoMarkAbsentRemaining: false,
        scannedIds: [{ nationalId: raw, distanceMeters: Number(distanceInput) || 0 }],
      });
      setScanInput('');
      setFeedback(`National ID "${raw}" daree ${roomName} keessatti mirkanaa'eera ✓`);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenClassAutoMark = async () => {
    setBusy(true);
    setFeedback('');
    try {
      // Auto-mark students who are already checked in / present in proximity, keep permission as permission, mark remaining absent
      const scannedIds = students
        .filter((s) => {
          const rec = dayMap.get(s.id);
          return rec?.status !== 'absent';
        })
        .map((s) => {
          const rec = dayMap.get(s.id);
          if (rec?.status === 'permission') {
            return { nationalId: s.nationalId, status: 'permission', distanceMeters: 0 };
          }
          if (rec?.status === 'present' || rec?.status === 'online') {
            return { nationalId: s.nationalId, status: 'present', distanceMeters: 4 };
          }
          // Classroom proximity auto check: absent only if no rec or outside range
          return null;
        })
        .filter(Boolean) as Array<{ nationalId: string; status: string; distanceMeters: number }>;

      await onScanAttendance({
        date,
        roomName,
        maxDistanceMeters,
        autoMarkAbsentRemaining: autoMarkAbsent,
        scannedIds,
      });
      setFeedback(
        `NID Daree (${roomName}) banameera: kan jiran ✓ Present, kan hayyama qaban Permission, kan ofumaan hafan Absent ta'aniiru.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPasteImport = async () => {
    const lines = pasteRollText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const rows = lines.map((line) => {
      const parts = line.split(/[\t,;]+/).map((p) => p.trim());
      return {
        key: parts[0] || '',
        status: parts[1] || 'present',
        note: parts[2] || undefined,
      };
    });
    setBusy(true);
    try {
      await onImportAttendance(date, rows);
      setPasteRollText('');
      setFeedback(`Tarreen hirmaannaa ${rows.length} copy-paste dhaan galmaa'eera.`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSingleRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addStudentId) return;
    setBusy(true);
    try {
      await onUpdateAttendance(addStudentId, date, addStatus, addNote || undefined);
      setAddNote('');
      setFeedback('Attendance haaraan dabalameera.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Proximity Scan Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-emerald-700" />
              NID — National ID Classroom Scan &amp; Wal-Irraa Fageenya Daree
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Yeroo NID banamu barataan daree keessa jiru ofumaan <strong>✓ Present</strong>, kan hayyama qabu{' '}
              <strong>Permission</strong>, kan callisee hafe immoo <strong>Absent</strong> ta&apos;a.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={checkClassroomGps}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              GPS Daree Sakatta&apos;i
            </button>
            <button
              type="button"
              onClick={cameraActive ? stopCameraScan : startCameraScan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
            >
              <Camera className="w-3.5 h-3.5" />
              {cameraActive ? 'Kameeraa Cufi' : 'National ID Kameeraan Scan Godhi'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleOpenClassAutoMark}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Daree Bani &amp; Auto-Mark ✓
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 font-medium mb-1">Guyyaa</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Maqaa Daree (Classroom)</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">
              Daangaa Fageenyaa (Default 2m)
            </label>
            <input
              type="number"
              min={0.5}
              max={5000}
              step={0.5}
              value={maxDistanceMeters}
              onChange={(e) => setMaxDistanceMeters(Math.max(0.5, Number(e.target.value) || 2))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={autoMarkAbsent}
                onChange={(e) => setAutoMarkAbsent(e.target.checked)}
                className="rounded border-slate-300"
              />
              Kan hafe ofumaan Absent godhi
            </label>
          </div>
        </div>

        {gpsStatus && (
          <div className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
            {gpsStatus}
          </div>
        )}

        {cameraActive && (
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-950 text-white flex flex-col sm:flex-row items-center gap-4">
            <video ref={videoRef} className="w-56 h-36 rounded-lg object-cover bg-black" muted />
            <div className="text-xs space-y-2">
              <div className="font-bold text-emerald-300">Kameeraan Scan National ID Hojjechaa Jira</div>
              <p className="text-slate-300">
                Kaardii National ID barataa fuuldura kameeraa qabi ykn lakk. National ID armaan gaditti galchi.
              </p>
            </div>
          </div>
        )}

        {/* Quick Scan Input */}
        <form onSubmit={handleSingleScan} className="flex flex-wrap items-end gap-2 pt-1">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              National ID / Student Code Scan Galchi
            </label>
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Fkn: ET-104201"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="w-36">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Fageenya (Meters)
            </label>
            <input
              type="number"
              min={0}
              max={5000}
              value={distanceInput}
              onChange={(e) => setDistanceInput(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !scanInput.trim()}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
          >
            Scan ✓ Present
          </button>
        </form>

        {feedback && (
          <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
            {feedback}
          </div>
        )}
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] text-slate-500 font-semibold">Dhufaniiru (✓ Present)</div>
          <div className="text-2xl font-bold text-emerald-700 font-mono mt-1">{counts.present}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] text-slate-500 font-semibold">Hayyamaan Hafan (Permission)</div>
          <div className="text-2xl font-bold text-amber-700 font-mono mt-1">{counts.permission}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] text-slate-500 font-semibold">Callisanii Hafan (Absent)</div>
          <div className="text-2xl font-bold text-rose-700 font-mono mt-1">{counts.absent}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <div className="text-[11px] text-slate-500 font-semibold">Hin Galmoofne</div>
          <div className="text-2xl font-bold text-slate-700 font-mono mt-1">{counts.unmarked}</div>
        </div>
      </div>

      {/* Student NID Grid with 1-click Present / Permission / Absent */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="text-sm font-bold text-slate-900">
            Tarree Barattootaa NID ({roomName} · {date})
          </div>
          <span className="text-xs text-slate-500 font-mono">{students.length} barattoota</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-2.5">National ID</th>
                <th className="text-left px-4 py-2.5">Maqaa Barataa</th>
                <th className="text-left px-4 py-2.5">Haala Har&apos;aa</th>
                <th className="text-left px-4 py-2.5">Ibsa / Distance</th>
                <th className="text-right px-4 py-2.5">Gocha (✓ / Permission / Absent)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => {
                const rec = dayMap.get(s.id);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-slate-700">{s.nationalId}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {onSelectProfile ? (
                        <button
                          type="button"
                          onClick={() => onSelectProfile(s.id)}
                          className="text-left hover:text-emerald-700 underline decoration-dotted"
                        >
                          {s.fullName}
                        </button>
                      ) : (
                        s.fullName
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">
                      {rec?.status === 'present' || rec?.status === 'online' ? (
                        <span className="text-emerald-700">✓ Present</span>
                      ) : rec?.status === 'permission' ? (
                        <span className="text-amber-700">Permission (Hayyama)</span>
                      ) : rec?.status === 'absent' ? (
                        <span className="text-rose-700">Absent</span>
                      ) : (
                        <span className="text-slate-400">Hin guutamne</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{rec?.note || '—'}</td>
                    <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAttendance(s.id, date, 'present', `NID Verified ✓ (${roomName})`)
                        }
                        className="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold hover:bg-emerald-100"
                      >
                        ✓ Present
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAttendance(s.id, date, 'permission', 'Hayyama maatii/bulchaa qaba')
                        }
                        className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100"
                      >
                        Permission
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAttendance(s.id, date, 'absent', 'Daree keessatti hin argamne')
                        }
                        className="px-2 py-1 rounded border border-rose-300 bg-rose-50 text-rose-800 font-semibold hover:bg-rose-100"
                      >
                        Absent
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance Marataa: Copy-Paste + Add + Delete */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Attendance Marataa (Copy-Paste Roll, + Add, &amp; Delete)
            </h3>
            <p className="text-xs text-slate-500">
              Fakkeenya Copy-Paste: <code className="bg-slate-100 px-1 rounded">ET-104201, present</code> ykn{' '}
              <code className="bg-slate-100 px-1 rounded">Bontuu Toleeraa, permission, Sababa fayyaa</code>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <textarea
              rows={4}
              value={pasteRollText}
              onChange={(e) => setPasteRollText(e.target.value)}
              placeholder="Maqaa ykn National ID [tab/comma] present/permission/absent [tab/comma] note..."
              className="w-full border border-slate-300 rounded-lg p-2.5 text-xs font-mono"
            />
            <button
              type="button"
              disabled={busy || !pasteRollText.trim()}
              onClick={handleCopyPasteImport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Copy-Paste Roll Galchi
            </button>
          </div>

          <form onSubmit={handleAddSingleRow} className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-xs font-bold text-slate-700">+ Add Attendance Entry</div>
            <select
              value={addStudentId}
              onChange={(e) => setAddStudentId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.nationalId})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={addStatus}
                onChange={(e) => setAddStatus(e.target.value as AttendanceStatus)}
                className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
              >
                <option value="present">✓ Present</option>
                <option value="permission">Permission (Hayyama)</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="online">Online</option>
              </select>
              <input
                type="text"
                value={addNote}
                onChange={(e) => setAddNote(e.target.value)}
                placeholder="Yaadannoo (optional)..."
                className="flex-1 border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !addStudentId}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Attendance
            </button>
          </form>
        </div>

        {/* Full Attendance Roll Table with Delete */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="text-left px-3 py-2">Guyyaa</th>
                <th className="text-left px-3 py-2">Barataa</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Note</th>
                <th className="text-left px-3 py-2">Marked By</th>
                <th className="text-right px-3 py-2">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendance.slice(0, 60).map((rec) => {
                const stu = students.find((s) => s.id === rec.studentId);
                return (
                  <tr key={rec.id}>
                    <td className="px-3 py-2 font-mono">{rec.date}</td>
                    <td className="px-3 py-2 font-medium">{stu?.fullName || rec.studentId}</td>
                    <td className="px-3 py-2 font-semibold uppercase">{rec.status}</td>
                    <td className="px-3 py-2 text-slate-500">{rec.note || '—'}</td>
                    <td className="px-3 py-2 text-slate-500">{rec.markedBy}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteAttendance(rec.id)}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        title="Haqi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ================= 3. RECORD EVENT (INSIDE/OUTSIDE SCHOOL + NID + SECURITY LOGS) =================

interface RecordEventViewProps {
  events: RecordEventItem[];
  students: ComputedStudent[];
  isAdmin: boolean;
  onAddEvent: (payload: {
    scope: RecordEventScope;
    eventType: RecordEventType;
    studentId?: string;
    personName?: string;
    title: string;
    description: string;
    location: string;
  }) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

export const RecordEventView: React.FC<RecordEventViewProps> = ({
  events,
  students,
  isAdmin,
  onAddEvent,
  onDeleteEvent,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'all' | RecordEventScope>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | RecordEventType>('all');
  const [search, setSearch] = useState('');

  const [scope, setScope] = useState<RecordEventScope>('inside_school');
  const [eventType, setEventType] = useState<RecordEventType>('good');
  const [studentId, setStudentId] = useState('');
  const [personName, setPersonName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('Mooraa Mana Barumsaa Keessa');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (scopeFilter !== 'all' && ev.scope !== scopeFilter) return false;
      if (typeFilter !== 'all' && ev.eventType !== typeFilter) return false;
      if (!q) return true;
      return (
        ev.personName.toLowerCase().includes(q) ||
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        (ev.nationalId || '').toLowerCase().includes(q)
      );
    });
  }, [events, scopeFilter, typeFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSaving(true);
    try {
      await onAddEvent({
        scope,
        eventType,
        studentId: studentId || undefined,
        personName: personName.trim() || undefined,
        title: title.trim(),
        description: description.trim(),
        location: location.trim() || 'Mooraa Mana Barumsaa',
      });
      setTitle('');
      setDescription('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-700" />
          Record Event — Galmee Guyyaa Guyyaa (Mooraa Keessaa &amp; Ala, Waan Gaarii, Yakka, NID &amp; Security)
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Waan mooraa mana barumsaa keessattis ta&apos;e ala hojjetamu, gocha gaarii ykn yakka, sochii National ID, fi yaalii App Enter hunda guyyaa, sa&apos;aatii fi daqiiqaa isaa waliin galmeessa.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs border-t border-slate-100 pt-4">
          <select
            value={scope}
            onChange={(e) => {
              const sc = e.target.value as RecordEventScope;
              setScope(sc);
              if (sc === 'outside_school') setLocation('Mooraa Mana Barumsaan Ala');
              else if (sc === 'inside_school') setLocation('Mooraa Mana Barumsaa Keessa');
            }}
            className="border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="inside_school">Mooraa Mana Barumsaa Keessatti</option>
            <option value="outside_school">Mooraa Mana Barumsaan Ala</option>
            <option value="digital_nid">National ID / Digital Action</option>
          </select>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value as RecordEventType)}
            className="border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="good">Waan Gaarii (Good Deed)</option>
            <option value="bad">Yakka / Waan Hamaa (Offense)</option>
            <option value="daily">Gocha Guyyaa Guyyaa (Daily)</option>
          </select>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="">-- Barataa filadhu (yoo ta&apos;e) --</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.nationalId})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Maqaa namaa (yoo tarree keessa hin jirre)..."
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Bakka taatee (Location)..."
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Mata duree taatee..."
            className="border border-slate-300 rounded-lg px-3 py-2"
            required
          />
          <div className="md:col-span-2">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ibsa guutuu waan raawwatamee..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
              required
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-emerald-800 text-white font-semibold hover:bg-emerald-900"
          >
            {saving ? 'Galmeessaa jira...' : '+ Event Galmeessi'}
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'inside_school', 'outside_school', 'digital_nid', 'security'] as const).map((sc) => (
            <button
              key={sc}
              type="button"
              onClick={() => setScopeFilter(sc)}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                scopeFilter === sc
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {sc === 'all'
                ? 'Hunda'
                : sc === 'inside_school'
                  ? 'Mooraa Keessaa'
                  : sc === 'outside_school'
                    ? 'Mooraan Ala'
                    : sc === 'digital_nid'
                      ? 'NID Sochii'
                      : 'Security / Intrusion'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | RecordEventType)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
          >
            <option value="all">Gosa Hunda</option>
            <option value="good">Waan Gaarii</option>
            <option value="bad">Yakka / Hamaa</option>
            <option value="daily">Guyyaa Guyyaa</option>
            <option value="security_attempt">Yaalii Cabsuu (Security)</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Barbaadi..."
            className="border border-slate-300 rounded-lg px-3 py-1.5 w-44"
          />
        </div>
      </div>

      {/* Event Feed */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">Galmeen Record Event hin jiru.</div>
        ) : (
          filtered.map((ev) => (
            <div key={ev.id} className="p-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-bold uppercase ${
                      ev.eventType === 'bad' || ev.eventType === 'security_attempt'
                        ? 'text-rose-700'
                        : ev.eventType === 'good'
                          ? 'text-emerald-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {ev.eventType === 'good'
                      ? 'GAARII'
                      : ev.eventType === 'bad'
                        ? 'YAKKA / HAMAA'
                        : ev.eventType === 'security_attempt'
                          ? 'SECURITY ALERT'
                          : 'GUYYAA'}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-slate-900">{ev.personName}</span>
                  {ev.nationalId && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500">{ev.nationalId}</span>
                    </>
                  )}
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{ev.location}</span>
                </div>
                <div className="text-sm font-bold text-slate-900">{ev.title}</div>
                <p className="text-xs text-slate-600">{ev.description}</p>
              </div>
              <div className="text-right space-y-1 shrink-0">
                <div className="text-xs font-mono font-semibold text-slate-800">
                  {ev.eventDate} · {ev.exactTime}
                </div>
                <div className="text-[11px] text-slate-400">By: {ev.recordedBy}</div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    className="text-rose-600 hover:text-rose-800 text-[11px] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Haqi
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ================= 4. APP ENTER (INTRUSION GUARD, PENALTY TRACKER & UNBLOCK) =================

interface AppEnterViewProps {
  alerts: AppEnterAlert[];
  securityStates: Record<string, LoginSecurityState>;
  isAdmin: boolean;
  onUnblock: (key: string) => Promise<void>;
  onResolveAlert: (id: string) => Promise<void>;
}

export const AppEnterView: React.FC<AppEnterViewProps> = ({
  alerts,
  securityStates,
  isAdmin,
  onUnblock,
  onResolveAlert,
}) => {
  const blockedStates = useMemo(
    () => Object.values(securityStates).filter((s) => s.blocked || s.penaltyTier > 0),
    [securityStates]
  );

  return (
    <div className="space-y-5">
      <div className="bg-rose-950 text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            App Enter — To&apos;annoo Seensaa &amp; Yaalii Cabsuu (Intrusion &amp; Block Center)
          </h2>
          <p className="text-xs text-rose-200">
            Seera Adabbii: Dogoggora <strong>4</strong> → Daqiiqaa <strong>10</strong> · Dogoggora{' '}
            <strong>3</strong> → Sa&apos;aatii <strong>2:00</strong> · Dogoggora <strong>1</strong> dabalataa →{' '}
            <strong>Permanent BLOCK</strong> (Hanga Admin banutti).
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-rose-900/80 border border-rose-700">
            Alerts: <strong>{alerts.filter((a) => !a.resolved).length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold">
            Blocked: {Object.values(securityStates).filter((s) => s.blocked).length}
          </div>
        </div>
      </div>

      {/* Blocked & Penalized Accounts Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="text-sm font-bold text-slate-900">
            Akkaawuntii Cufaman (Blocked) &amp; Adabbii Yeroo Keessa Jiran
          </div>
        </div>
        {blockedStates.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Yeroo ammaa akkaawuntiin cufame (Blocked) hin jiru.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-2.5">Username</th>
                  <th className="text-left px-4 py-2.5">Haala (Stage)</th>
                  <th className="text-left px-4 py-2.5">IP &amp; Location</th>
                  <th className="text-left px-4 py-2.5">Yeroo Adabbii</th>
                  <th className="text-right px-4 py-2.5">Bulchaa (Admin)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {blockedStates.map((st) => (
                  <tr key={st.key}>
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{st.username}</td>
                    <td className="px-4 py-2.5 font-bold">
                      {st.blocked ? (
                        <span className="text-rose-700">BLOCKED (Cufameera)</span>
                      ) : st.penaltyTier === 2 ? (
                        <span className="text-amber-700">Adabbii Sa&apos;aatii 2 (2:00)</span>
                      ) : (
                        <span className="text-amber-700">Adabbii Daqiiqaa 10</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {st.lastIp} · {st.lastLocation}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {st.penaltyUntil ? st.penaltyUntil.replace('T', ' ').slice(0, 19) : 'Permanent'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onUnblock(st.key)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-800 text-white font-semibold hover:bg-emerald-900"
                        >
                          <LockOpen className="w-3.5 h-3.5" /> Unblock (Bani)
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Intrusion Alert Timeline with Full Profile, History & Location */}
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Yaaliin seensaa shakkiisaa (App Enter Alert) hin galmoofne.
          </div>
        ) : (
          alerts.map((al) => (
            <div
              key={al.id}
              className={`bg-white border rounded-xl p-4 space-y-2 ${
                al.blocked && !al.resolved
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
                    <AlertTriangle className="w-4 h-4" />
                    {al.alertMessage}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">
                    Maqaa Galche: <span className="font-mono">{al.enteredUsername}</span> · Eenyummaa:{' '}
                    {al.matchedName} ({al.matchedRole})
                    {al.matchedNationalId ? ` · NID: ${al.matchedNationalId}` : ''}
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-xs font-mono font-bold text-slate-800">{al.exactTimestamp}</div>
                  <div className="text-[11px] font-semibold uppercase text-rose-700">
                    {al.penaltyStage}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <div>
                  <strong>Bakka (Location):</strong> {al.locationInfo}
                </div>
                <div>
                  <strong>IP Address:</strong> <span className="font-mono">{al.ipAddress}</span>
                </div>
                <div className="truncate" title={al.userAgent}>
                  <strong>Device:</strong> {al.userAgent}
                </div>
              </div>

              {al.matchedHistory.length > 0 && (
                <div className="text-xs space-y-1 pt-1">
                  <div className="font-bold text-slate-700">Seenaa Nama Kanaa (History / Stories):</div>
                  <ul className="list-disc pl-5 text-slate-600 space-y-0.5">
                    {al.matchedHistory.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {isAdmin && (
                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {al.blocked && (
                    <button
                      type="button"
                      onClick={() => onUnblock(al.enteredUsername.toLowerCase())}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                    >
                      <LockOpen className="w-3.5 h-3.5" /> Akkaawuntii Bani
                    </button>
                  )}
                  {!al.resolved && (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(al.id)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      <Check className="w-3.5 h-3.5" /> Ilaalameera (Resolve)
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
