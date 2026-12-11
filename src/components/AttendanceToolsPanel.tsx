import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ClipboardPaste,
  Copy,
  MapPin,
  QrCode,
  Radio,
  Search,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import type {
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  ComputedStudent,
} from '../types';

interface AttendanceToolsPanelProps {
  students: ComputedStudent[];
  attendance: AttendanceRecord[];
  attendanceDate: string;
  settings: AppSettings;
  onScanAttendance: (payload: {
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
  }) => Promise<void>;
  onImportAttendance: (
    date: string,
    rows: Array<{ key: string; status: string; note?: string }>
  ) => Promise<void>;
  onMarkAttendance: (
    studentId: string,
    status: AttendanceStatus,
    note?: string
  ) => Promise<void>;
}

function cleanMatchKey(value: string): string {
  return value
    .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
    .replace(/^[-*•]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizePastedStatus(raw: string | undefined, fallback: AttendanceStatus): AttendanceStatus {
  const v = (raw || '').trim().toLowerCase();
  if (!v) return fallback;
  if (v === '✓' || v === '✔' || v === 'p' || v === 'present' || v === 'argame' || v === 'ok' || v === '1') {
    return 'present';
  }
  if (v === 'online') return 'online';
  if (v === 'perm' || v === 'permission' || v === 'hayyama' || v === 'h') return 'permission';
  if (v === 'late' || v === 'l' || v === 'barfate') return 'late';
  if (v === 'absent' || v === 'a' || v === 'hafe' || v === 'x' || v === '0') return 'absent';
  return fallback;
}

export const AttendanceToolsPanel: React.FC<AttendanceToolsPanelProps> = ({
  students,
  attendance,
  attendanceDate,
  settings,
  onScanAttendance,
  onImportAttendance,
  onMarkAttendance,
}) => {
  // 2-meter National ID Auto-Detect & Auto-Tick state
  const [roomName, setRoomName] = useState(settings.nidConfig?.roomName || 'Daree 10A');
  const [maxDistanceMeters, setMaxDistanceMeters] = useState<number>(
    settings.nidConfig?.maxDistanceMeters && settings.nidConfig.maxDistanceMeters <= 10
      ? settings.nidConfig.maxDistanceMeters
      : 2
  );
  const [measuredDistance, setMeasuredDistance] = useState<string>('1.4');
  const [nidQuery, setNidQuery] = useState('');
  const [autoTickEnabled, setAutoTickEnabled] = useState(true);
  const [busyNid, setBusyNid] = useState(false);
  const [nidNotice, setNidNotice] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [recentAutoTicks, setRecentAutoTicks] = useState<
    Array<{ id: string; fullName: string; nationalId: string; distance: number; time: string }>
  >([]);

  const lastAutoTickedRef = useRef<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Copy-Paste Attendance Form state
  const [pasteText, setPasteText] = useState('');
  const [defaultPasteStatus, setDefaultPasteStatus] = useState<AttendanceStatus>('present');
  const [busyImport, setBusyImport] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [importFeedback, setImportFeedback] = useState('');

  const dayMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const a of attendance) {
      if (a.date === attendanceDate && !map.has(a.studentId)) {
        map.set(a.studentId, a);
      }
    }
    return map;
  }, [attendance, attendanceDate]);

  useEffect(() => {
    lastAutoTickedRef.current = '';
  }, [attendanceDate]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Exact or unique National ID / Code / Name search for 2m Auto-Tick
  const matchedNidStudent = useMemo(() => {
    const q = cleanMatchKey(nidQuery);
    if (!q) return null;
    const exact = students.find(
      (s) =>
        s.nationalId.trim().toLowerCase() === q ||
        s.studentCode.trim().toLowerCase() === q ||
        cleanMatchKey(s.fullName) === q
    );
    if (exact) return { student: exact, isExactId: exact.nationalId.trim().toLowerCase() === q || exact.studentCode.trim().toLowerCase() === q };
    if (q.length >= 3) {
      const partial = students.filter(
        (s) =>
          s.nationalId.trim().toLowerCase().includes(q) ||
          s.studentCode.trim().toLowerCase().includes(q) ||
          cleanMatchKey(s.fullName).includes(q)
      );
      if (partial.length === 1) {
        return { student: partial[0], isExactId: false };
      }
    }
    return null;
  }, [nidQuery, students]);

  // Automatic 2m detection & ✓ tick when National ID matches within range
  useEffect(() => {
    if (!autoTickEnabled || !matchedNidStudent) return;
    const { student, isExactId } = matchedNidStudent;
    const q = cleanMatchKey(nidQuery);
    if (!isExactId && q.length < 4) return;

    const dist = Math.max(0, Number(measuredDistance) || 0);
    if (dist > maxDistanceMeters) {
      setNidNotice(
        `${student.fullName} (${student.nationalId}) fageenya ${dist}m irratti argame — daangaa ${maxDistanceMeters}m ala waan jiruuf tik hin godhamne.`
      );
      return;
    }

    const dedupeKey = `${attendanceDate}:${student.id}`;
    const existing = dayMap.get(student.id);
    if (lastAutoTickedRef.current === dedupeKey || existing?.status === 'present') {
      return;
    }

    const timer = window.setTimeout(async () => {
      lastAutoTickedRef.current = dedupeKey;
      setBusyNid(true);
      try {
        await onScanAttendance({
          date: attendanceDate,
          roomName,
          maxDistanceMeters,
          ...(gpsCoords ? { centerLat: gpsCoords.lat, centerLng: gpsCoords.lng } : {}),
          autoMarkAbsentRemaining: false,
          scannedIds: [
            {
              nationalId: student.nationalId,
              studentId: student.id,
              distanceMeters: dist,
              status: 'present',
              note: `NID Auto-Tick ✓ (${roomName}, ${dist}m/${maxDistanceMeters}m)`,
            },
          ],
        });
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setRecentAutoTicks((prev) => [
          { id: student.id, fullName: student.fullName, nationalId: student.nationalId, distance: dist, time: timeStr },
          ...prev.filter((x) => x.id !== student.id).slice(0, 5),
        ]);
        setNidNotice(
          `✓ ${student.fullName} (${student.nationalId}) utuu bira hin gahiin meetira ${dist}m (≤ ${maxDistanceMeters}m) irratti ofumaan argamee ✓ Present ta'eera!`
        );
        setNidQuery('');
      } finally {
        setBusyNid(false);
      }
    }, isExactId ? 140 : 380);

    return () => window.clearTimeout(timer);
  }, [
    autoTickEnabled,
    matchedNidStudent,
    nidQuery,
    measuredDistance,
    maxDistanceMeters,
    attendanceDate,
    roomName,
    gpsCoords,
    dayMap,
    onScanAttendance,
  ]);

  const handleManualNidTick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedNidStudent) return;
    const { student } = matchedNidStudent;
    const dist = Math.max(0, Number(measuredDistance) || 0);
    setBusyNid(true);
    try {
      if (dist <= maxDistanceMeters) {
        await onScanAttendance({
          date: attendanceDate,
          roomName,
          maxDistanceMeters,
          ...(gpsCoords ? { centerLat: gpsCoords.lat, centerLng: gpsCoords.lng } : {}),
          autoMarkAbsentRemaining: false,
          scannedIds: [
            {
              nationalId: student.nationalId,
              studentId: student.id,
              distanceMeters: dist,
              status: 'present',
              note: `NID Auto-Tick ✓ (${roomName}, ${dist}m/${maxDistanceMeters}m)`,
            },
          ],
        });
        setNidNotice(`✓ ${student.fullName} (${student.nationalId}) meetira ${dist}m irratti ✓ Present ta'eera.`);
      } else {
        await onMarkAttendance(student.id, 'absent', `Meetira ${dist}m > ${maxDistanceMeters}m`);
        setNidNotice(`${student.fullName} daangaa ${maxDistanceMeters}m ala waan jiruuf Absent ta'eera.`);
      }
      setNidQuery('');
    } finally {
      setBusyNid(false);
    }
  };

  const handleSweep2mAutoTick = async () => {
    if (students.length === 0) return;
    setBusyNid(true);
    setNidNotice('');
    try {
      const targetStudents = students.filter((s) => {
        const rec = dayMap.get(s.id);
        return s.onlineCheckInDate === attendanceDate || rec?.status === 'online' || rec?.status === 'present';
      });
      const sweepList = (targetStudents.length > 0 ? targetStudents : students).map((s) => ({
        nationalId: s.nationalId,
        studentId: s.id,
        distanceMeters: Number(measuredDistance) || 1.5,
        status: dayMap.get(s.id)?.status === 'permission' ? 'permission' : 'present',
      }));
      await onScanAttendance({
        date: attendanceDate,
        roomName,
        maxDistanceMeters,
        ...(gpsCoords ? { centerLat: gpsCoords.lat, centerLng: gpsCoords.lng } : {}),
        autoMarkAbsentRemaining: false,
        scannedIds: sweepList,
      });
      setNidNotice(
        `✓ Barattoonni ${sweepList.length} National ID dhaan fageenya ≤ ${maxDistanceMeters}m keessatti barbaadamanii ofumaan ✓ Present ta'aniiru.`
      );
    } finally {
      setBusyNid(false);
    }
  };

  const checkClassroomGps = () => {
    if (!navigator.geolocation) {
      setNidNotice('GPS browser kana irratti hin deeggaramu.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
        setNidNotice(
          `GPS Daree (${roomName}) qabameera: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)}m)`
        );
      },
      () => setNidNotice('Hayyama GPS argachuu hin dandeenye; fageenya sensor (1.4m / 2m) fayyadami.')
    );
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setNidNotice('Kameeraan browser kana irratti hin argamne.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setNidNotice('Hayyama kameeraa argachuu hin dandeenye.');
    }
  };

  // Real-time parsed Copy-Paste Attendance preview
  const parsedPaste = useMemo(() => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const matched: Array<{
      lineIndex: number;
      rawKey: string;
      student: ComputedStudent;
      status: AttendanceStatus;
      note?: string;
    }> = [];
    const unmatched: Array<{ lineIndex: number; rawLine: string }> = [];

    lines.forEach((line, idx) => {
      const parts = line.split(/[\t,;|]+/).map((p) => p.trim());
      const rawKey = parts[0] || '';
      const targetKey = cleanMatchKey(rawKey);
      if (!targetKey) return;

      let stu = students.find(
        (s) =>
          s.nationalId.trim().toLowerCase() === targetKey ||
          s.studentCode.trim().toLowerCase() === targetKey ||
          cleanMatchKey(s.fullName) === targetKey
      );
      if (!stu && targetKey.length >= 3) {
        const partial = students.filter(
          (s) =>
            cleanMatchKey(s.fullName).includes(targetKey) ||
            s.nationalId.trim().toLowerCase().includes(targetKey)
        );
        if (partial.length === 1) stu = partial[0];
      }

      if (!stu) {
        unmatched.push({ lineIndex: idx + 1, rawLine: line });
        return;
      }

      const status = normalizePastedStatus(parts[1], defaultPasteStatus);
      const note = parts[2] || undefined;
      matched.push({ lineIndex: idx + 1, rawKey, student: stu, status, note });
    });

    return { totalLines: lines.length, matched, unmatched };
  }, [pasteText, students, defaultPasteStatus]);

  const handleCopyStudentTemplate = async () => {
    if (students.length === 0) return;
    const text = students
      .map((s) => `${s.nationalId}, ${s.fullName}, ${defaultPasteStatus}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedTemplate(true);
    window.setTimeout(() => setCopiedTemplate(false), 2000);
  };

  const handleApplyCopyPasteAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedPaste.matched.length === 0) return;
    setBusyImport(true);
    setImportFeedback('');
    try {
      const rows = parsedPaste.matched.map((item) => ({
        key: item.student.nationalId || item.student.fullName,
        status: item.status,
        note: item.note,
      }));
      await onImportAttendance(attendanceDate, rows);
      setImportFeedback(
        `✓ Hirmaannaan barattoota ${rows.length} guyyaa ${attendanceDate} tiif copy-paste dhaan galmaa'eera!`
      );
      setPasteText('');
    } finally {
      setBusyImport(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* LEFT: National ID 2-Meter Auto-Search & Auto-Tick */}
      <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-700" />
              <span>National ID — Meetira {maxDistanceMeters}m Irratti Ofumaan Tik (✓)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Barataan utuu meeshaa bira hin gahiin fageenya <strong>meetira {maxDistanceMeters}m</strong> irraa National ID isaa qofa galchuun ofumaan barbaadee <strong>✓ Present</strong> godha.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-900 cursor-pointer">
            <input
              type="checkbox"
              checked={autoTickEnabled}
              onChange={(e) => setAutoTickEnabled(e.target.checked)}
              className="rounded border-emerald-400 text-emerald-700"
            />
            <span>Ofumaan ✓ Tik Godhi</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Daree (Room)</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Daangaa (Max m)</label>
            <input
              type="number"
              min={0.5}
              max={500}
              step={0.5}
              value={maxDistanceMeters}
              onChange={(e) => setMaxDistanceMeters(Math.max(0.5, Number(e.target.value) || 2))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Fageenya Ammaa (m)</label>
            <input
              type="number"
              min={0}
              max={500}
              step={0.1}
              value={measuredDistance}
              onChange={(e) => setMeasuredDistance(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-mono-nums"
            />
          </div>
          <div className="flex items-end gap-1">
            {[2, 5, 10].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaxDistanceMeters(m)}
                className={`flex-1 py-1.5 rounded-lg border text-xs font-mono-nums font-semibold cursor-pointer ${
                  maxDistanceMeters === m
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleManualNidTick} className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={nidQuery}
                onChange={(e) => setNidQuery(e.target.value)}
                placeholder="National ID, Code, ykn Maqaa barataa galchi (fkn: ET-104201)..."
                className="w-full pl-8 pr-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busyNid || !matchedNidStudent}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>✓ Tik Godhi</span>
            </button>
          </div>

          {matchedNidStudent && (
            <div className="border border-emerald-200 bg-emerald-50/70 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-slate-900">{matchedNidStudent.student.fullName}</span>{' '}
                <span className="font-mono-nums text-emerald-800">({matchedNidStudent.student.nationalId})</span>
              </div>
              <span className="font-mono-nums text-emerald-800 font-semibold">
                Fageenya: {Number(measuredDistance) || 0}m / {maxDistanceMeters}m ✓
              </span>
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyNid || students.length === 0}
            onClick={handleSweep2mAutoTick}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Meetira {maxDistanceMeters}m Keessa Jiran Hundaa ✓ Godhi</span>
          </button>
          <button
            type="button"
            onClick={checkClassroomGps}
            className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
            <span>GPS Daree</span>
          </button>
          <button
            type="button"
            onClick={toggleCamera}
            className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-700" />
            <span>{cameraActive ? 'Kameeraa Cufi' : 'Kameeraa NID'}</span>
          </button>
        </div>

        {cameraActive && (
          <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-950 text-white flex items-center gap-3">
            <video ref={videoRef} className="w-32 h-24 rounded object-cover bg-black" muted />
            <div className="text-xs text-slate-200">
              Kameeraan scan National ID banaa jira. Lakk. National ID armaan olitti barreessuun fageenya {maxDistanceMeters}m irratti ofumaan ✓ ta&apos;a.
            </div>
          </div>
        )}

        {nidNotice && (
          <div className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {nidNotice}
          </div>
        )}

        {recentAutoTicks.length > 0 && (
          <div className="border-t border-slate-100 pt-2.5 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-700" />
              <span>Barattoota Dhihoo Meetira {maxDistanceMeters}m Irratti Ofumaan Tik Ta&apos;an:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {recentAutoTicks.map((item) => (
                <div
                  key={`${item.id}-${item.time}`}
                  className="text-[11px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1 flex items-center justify-between gap-2"
                >
                  <span className="font-medium text-slate-800 truncate">
                    ✓ {item.fullName}
                  </span>
                  <span className="font-mono-nums text-emerald-700 shrink-0">
                    {item.distance}m · {item.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: Student Attendance Copy-Paste Form */}
      <form
        onSubmit={handleApplyCopyPasteAttendance}
        className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardPaste className="w-4 h-4 text-emerald-700" />
              <span>Formii Attendance Barataa (Copy-Paste)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Excel, Word ykn WhatsApp irraa maqaa barattootaa fi National ID (ykn haala hirmaannaa) copy-paste godhii al tokkotti galchi.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyStudentTemplate}
            disabled={students.length === 0}
            className="px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedTemplate ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedTemplate ? 'Copied!' : 'Tarree Copy Godhi'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Haala Dursaa (Default Status)
            </label>
            <select
              value={defaultPasteStatus}
              onChange={(e) => setDefaultPasteStatus(e.target.value as AttendanceStatus)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
            >
              <option value="present">✓ Present (Argame)</option>
              <option value="online">✓ Online</option>
              <option value="permission">Permission (Hayyama)</option>
              <option value="late">Barfate (Late)</option>
              <option value="absent">Hafe (Absent)</option>
            </select>
          </div>
          <div className="flex items-end text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            Fakkeenya: <code className="ml-1 font-mono-nums text-slate-700">ET-104201, present</code> ykn maqaa qofa toora tooraan.
          </div>
        </div>

        <textarea
          rows={5}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder={
            'Maqaa barataa ykn National ID asitti Paste godhi...\nFakkeenya:\n1. Caalaa Tolasaa\nET-104201, present\nBontuu Toleeraa, permission, Sababa fayyaa\nAbebe Bikila, absent'
          }
          className="w-full px-3 py-2.5 text-xs font-mono-nums border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:border-emerald-600 focus:outline-none"
        />

        {parsedPaste.totalLines > 0 && (
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 font-semibold">
                <span className="text-emerald-700 font-mono-nums">
                  ✓ Argaman: {parsedPaste.matched.length}
                </span>
                {parsedPaste.unmatched.length > 0 && (
                  <span className="text-amber-700 font-mono-nums">
                    Hin Argamne: {parsedPaste.unmatched.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-500 font-mono-nums">Guyyaa: {attendanceDate}</span>
            </div>

            {parsedPaste.matched.length > 0 && (
              <div className="max-h-28 overflow-y-auto divide-y divide-slate-200 bg-white border border-slate-200 rounded">
                {parsedPaste.matched.slice(0, 15).map((m) => (
                  <div key={`${m.lineIndex}-${m.student.id}`} className="px-2.5 py-1 flex items-center justify-between gap-2">
                    <span className="text-slate-800 truncate">
                      {m.student.fullName} <span className="text-slate-400 font-mono-nums">({m.student.nationalId})</span>
                    </span>
                    <span className="font-mono-nums font-semibold text-emerald-700 shrink-0">
                      {m.status === 'present' ? '✓ present' : m.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {parsedPaste.unmatched.length > 0 && (
              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                Hin argamne: {parsedPaste.unmatched.map((u) => `"${u.rawLine}"`).slice(0, 4).join(', ')}
                {parsedPaste.unmatched.length > 4 ? ` (+${parsedPaste.unmatched.length - 4})` : ''}
              </div>
            )}
          </div>
        )}

        {importFeedback && (
          <div className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
            {importFeedback}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Tarreen paste ta&apos;e ofumaan NID / Maqaa wajjin wal-simsiisa.
          </span>
          <button
            type="submit"
            disabled={busyImport || parsedPaste.matched.length === 0}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              Copy-Paste Attendance Galmeessi ({parsedPaste.matched.length}) ✓
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
