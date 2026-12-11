import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileCheck2,
  Plus,
  Printer,
  Save,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  AcademicEventItem,
  AppSettings,
  ComputedStudent,
  ErrorReport,
  ProtocolLogEntry,
  StudentRegistrationRecord,
  StudentStory,
  TeacherRecord,
} from '../types';
import { loadOfflineAdminCache } from '../utils/pwa';

interface ProtocolAndCalendarViewProps {
  mode: 'protocol' | 'calendar';
  isAdmin: boolean;
  isOffline: boolean;
  offlineQueueCount: number;
  settings: AppSettings;
  computedStudents: ComputedStudent[];
  teachers: TeacherRecord[];
  stories: StudentStory[];
  reports: ErrorReport[];
  registrations: StudentRegistrationRecord[];
  protocolLogs: ProtocolLogEntry[];
  onLogProtocolEvent: (module: string, action: string, summary: string) => Promise<void>;
  onSaveAcademicEvents: (
    events: AcademicEventItem[],
    principalName?: string,
    registrarName?: string
  ) => Promise<void>;
}

const EVENT_CATEGORIES: { id: AcademicEventItem['category']; label: string }[] = [
  { id: 'exam', label: 'Qormaata / Exam' },
  { id: 'certificate', label: 'Certificate & Roster' },
  { id: 'registration', label: 'Galmee Barataa' },
  { id: 'circular', label: 'Beeksisa / Circular' },
  { id: 'holiday', label: 'Ayyaana / Boqonnaa' },
];

export const ProtocolAndCalendarView: React.FC<ProtocolAndCalendarViewProps> = ({
  mode,
  isAdmin,
  isOffline,
  offlineQueueCount,
  settings,
  computedStudents,
  teachers,
  stories,
  reports,
  registrations,
  protocolLogs,
  onLogProtocolEvent,
  onSaveAcademicEvents,
}) => {
  // ---------------- PROTOCOL & AUDIT STATE ----------------
  const [logSearch, setLogSearch] = useState('');
  const [logModeFilter, setLogModeFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [verifyQuery, setVerifyQuery] = useState('');
  const [noteModule, setNoteModule] = useState('Academic Protocol');
  const [noteAction, setNoteAction] = useState('OFFICIAL_DECISION');
  const [noteSummary, setNoteSummary] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // ---------------- CALENDAR & CIRCULARS STATE ----------------
  const [events, setEvents] = useState<AcademicEventItem[]>(settings.academicEvents || []);
  const [principalName, setPrincipalName] = useState(
    settings.principalName || 'Bulchaa Mana Barumsaa (Principal)'
  );
  const [registrarName, setRegistrarName] = useState(
    settings.registrarName || 'Itti Gaafatamaa Galmee (Registrar)'
  );
  const [catFilter, setCatFilter] = useState<'all' | AcademicEventItem['category']>('all');
  const [eventSearch, setEventSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<AcademicEventItem['category']>('exam');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newEndDate, setNewEndDate] = useState('');
  const [newStream, setNewStream] = useState('Kutaa 9–12 Hunda');
  const [newDesc, setNewDesc] = useState('');
  const [newUrgent, setNewUrgent] = useState(false);
  const [savingCalendar, setSavingCalendar] = useState(false);

  React.useEffect(() => {
    setEvents(settings.academicEvents || []);
    if (settings.principalName) setPrincipalName(settings.principalName);
    if (settings.registrarName) setRegistrarName(settings.registrarName);
  }, [settings.academicEvents, settings.principalName, settings.registrarName]);

  const offlineSnap = loadOfflineAdminCache();

  const complianceChecks = useMemo(() => {
    const pendingReports = reports.filter((r) => r.status === 'pending').length;
    return [
      {
        label: 'Eegumsa National ID (Qabxii Ilaaluuf)',
        ok: Boolean(settings.requireNationalIdForScores),
        detail: settings.requireNationalIdForScores ? 'Active · Eegamaa' : 'Off',
      },
      {
        label: 'To\'annoo Semestera 1ffaa & 2ffaa',
        ok: true,
        detail: settings.semesterControl?.sem2Ended
          ? 'Sem 2 Locked'
          : settings.semesterControl?.sem2Started
            ? 'Sem 1 Locked · Sem 2 Open'
            : 'Sem 1 Open',
      },
      {
        label: 'Kuufama Offline Admin (IndexedDB + Local)',
        ok: Boolean(offlineSnap),
        detail: offlineSnap
          ? `Kuufame: ${new Date(offlineSnap.savedAt).toLocaleTimeString()} · Queue ${offlineQueueCount}`
          : 'Qophii irra jira',
      },
      {
        label: 'Komii & Dogongora Hin Xumuramin',
        ok: pendingReports === 0,
        detail: `${pendingReports} komii eegaa jira`,
      },
    ];
  }, [settings, reports, offlineSnap, offlineQueueCount]);

  const filteredLogs = useMemo(() => {
    return protocolLogs.filter((item) => {
      if (logModeFilter !== 'all' && item.mode !== logModeFilter) return false;
      if (logSearch.trim()) {
        const q = logSearch.toLowerCase();
        return (
          item.protocolCode.toLowerCase().includes(q) ||
          item.module.toLowerCase().includes(q) ||
          item.action.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.actorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [protocolLogs, logModeFilter, logSearch]);

  const verifiedStudent = useMemo(() => {
    const q = verifyQuery.trim().toLowerCase();
    if (!q) return computedStudents[0] || null;
    return (
      computedStudents.find(
        (s) =>
          s.nationalId.toLowerCase() === q ||
          s.studentCode.toLowerCase() === q ||
          s.fullName.toLowerCase().includes(q)
      ) || null
    );
  }, [computedStudents, verifyQuery]);

  const handleAddProtocolNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteSummary.trim()) return;
    setSavingNote(true);
    try {
      await onLogProtocolEvent(noteModule, noteAction, noteSummary.trim());
      setNoteSummary('');
    } finally {
      setSavingNote(false);
    }
  };

  const handleExportAuditCsv = () => {
    const header = ['ProtocolCode', 'Timestamp', 'Module', 'Action', 'Actor', 'Role', 'Mode', 'Summary'];
    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((l) =>
      [
        l.protocolCode,
        l.createdAt,
        l.module,
        l.action,
        l.actorName,
        l.actorRole,
        l.mode,
        l.summary,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mite_eco_protocol_audit_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportFullOfflineArchive = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appName: 'Winner Country',
      schoolName: settings.schoolName,
      academicYear: settings.academicYear,
      settings,
      teachersCount: teachers.length,
      teachers,
      studentsCount: computedStudents.length,
      students: computedStudents,
      stories,
      registrationsCount: registrations.length,
      protocolLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mite_eco_full_protocol_archive_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .filter((ev) => {
        if (catFilter !== 'all' && ev.category !== catFilter) return false;
        if (eventSearch.trim()) {
          const q = eventSearch.toLowerCase();
          return (
            ev.title.toLowerCase().includes(q) ||
            ev.description.toLowerCase().includes(q) ||
            ev.targetStream.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [events, catFilter, eventSearch]);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: AcademicEventItem = {
      id: `evt-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      eventDate: newDate,
      endDate: newEndDate || undefined,
      targetStream: newStream.trim() || 'Hunda',
      description: newDesc.trim(),
      issuedBy: principalName || 'Admin',
      isUrgent: newUrgent,
      createdAt: new Date().toISOString(),
    };
    const nextEvents = [...events, item];
    setEvents(nextEvents);
    setNewTitle('');
    setNewDesc('');
    setNewEndDate('');
    setNewUrgent(false);
    void saveCalendarList(nextEvents);
  };

  const handleRemoveEvent = (id: string) => {
    const nextEvents = events.filter((e) => e.id !== id);
    setEvents(nextEvents);
    void saveCalendarList(nextEvents);
  };

  const saveCalendarList = async (listToSave = events) => {
    setSavingCalendar(true);
    try {
      await onSaveAcademicEvents(listToSave, principalName, registrarName);
    } finally {
      setSavingCalendar(false);
    }
  };

  // ---------------- VIEW 1: PROTOCOL & AUDIT ----------------
  if (mode === 'protocol') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-emerald-700" />
                <span>Protocol &amp; Audit — Mirkaneeffannaa Seeraa fi Galmee Hojii</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Seenaa hojii bulchaa fi barsiisotaa (Online fi Offline), mirkaneessa National ID / Certificate, fi buufannaa ragaa protocol guutuu.
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Audit CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportFullOfflineArchive}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Full Offline JSON Archive</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Protocol Sign-Off Maxxansi</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
            {complianceChecks.map((chk) => (
              <div key={chk.label} className="p-4 border border-slate-200 rounded-xl bg-slate-50">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                  <span>{chk.label}</span>
                  {chk.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                </div>
                <div className="mt-1.5 text-xs font-mono-nums text-slate-600">{chk.detail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Student Protocol & Certificate Verification Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-700" />
                <span>Mirkaneessa Ragaa Barataa (National ID &amp; Certificate Verification)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                National ID ykn Maqaa barataatiin qabxii, sadarkaa, fi ragaa protocol mirkaneessi (Offline illee ni hojjeta).
              </p>
            </div>
            <div className="no-print relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={verifyQuery}
                onChange={(e) => setVerifyQuery(e.target.value)}
                placeholder="National ID ykn Maqaa barataa..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {verifiedStudent ? (
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-mono-nums text-emerald-700 font-semibold">
                    PROTOCOL ID: PR-{settings.academicYear.replace(/[^0-9]/g, '').slice(0, 4)}-
                    {verifiedStudent.studentCode} · NID: {verifiedStudent.nationalId}
                  </div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    {verifiedStudent.fullName}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Saala: {verifiedStudent.gender === 'F' ? 'Dhalaa (F)' : 'Dhiira (M)'} · Stream:{' '}
                    {verifiedStudent.stream} · Amala: {verifiedStudent.conductSem1 || 'A'}
                  </div>
                </div>
                <div className="text-right font-mono-nums">
                  <div className="text-xs text-slate-500">Ida&apos;ama / Average / Sadarkaa</div>
                  <div className="text-base font-bold text-slate-900">
                    {verifiedStudent.total} ({verifiedStudent.percentage}%) · Grade {verifiedStudent.subjectGrade} · Rank #{verifiedStudent.rank}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-700 pt-1">
                <div>
                  <div className="text-slate-500">Sem 1 / Sem 2 / Avg</div>
                  <div className="font-mono-nums font-bold text-slate-900 mt-0.5">
                    {verifiedStudent.sem1.total100}% / {verifiedStudent.sem2.total100}% · Avg{' '}
                    {verifiedStudent.combinedAverage100}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{principalName}</div>
                  <div className="mt-4 border-b border-slate-400 w-44" />
                </div>
                <div>
                  <div className="text-slate-500">{registrarName}</div>
                  <div className="mt-4 border-b border-slate-400 w-44" />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-4 text-center">
              Barataan hin argamne. Maaloo barataa galchi ykn National ID sirrii barreessi.
            </div>
          )}
        </div>

        {/* Manual Protocol Decision Logger */}
        <form
          onSubmit={handleAddProtocolNote}
          className="no-print bg-white border border-slate-200 rounded-xl p-6 space-y-3"
        >
          <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Galmee Murtee Protocol Haaraa Dabali ({isOffline ? 'Offline Queue' : 'Live'})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <select
              value={noteModule}
              onChange={(e) => setNoteModule(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Academic Protocol">Academic Protocol</option>
              <option value="Exam Committee">Exam Committee</option>
              <option value="Certificate & Registrar">Certificate &amp; Registrar</option>
              <option value="Offline Verification">Offline Verification</option>
              <option value="Discipline & Story">Discipline &amp; Story</option>
            </select>
            <input
              type="text"
              value={noteAction}
              onChange={(e) => setNoteAction(e.target.value)}
              placeholder="Gosa Gochaa (Fkn: EXAM_APPROVED)"
              className="px-3 py-2 border border-slate-300 rounded-lg font-mono-nums"
              required
            />
            <input
              type="text"
              value={noteSummary}
              onChange={(e) => setNoteSummary(e.target.value)}
              placeholder="Ibsa murtee ykn ragaa galmaa'uu qabu..."
              className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              required
            />
          </div>
          <button
            type="submit"
            disabled={savingNote}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savingNote ? 'Galmeessaa jira...' : 'Protocol Ledger Irratti Galmeessi'}</span>
          </button>
        </form>

        {/* Audit Trail Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Galmee Seenaa Protocol (Audit Trail · {filteredLogs.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Gochaaleen bulchaa fi barsiisotaa hundi koodii protocol fi sa&apos;aatii waliin galmaa&apos;u.
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                {(['all', 'online', 'offline'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLogModeFilter(m)}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      logModeFilter === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {m === 'all' ? 'Hunduma' : m === 'online' ? 'Online' : 'Offline'}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Barbaadi..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Galmeen protocol ammaaf duwwaa dha. Gochi Admin fi Staff hundi asitti ofumaan galmaa&apos;a.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Protocol Code</th>
                    <th className="py-2.5 px-4 font-semibold">Sa&apos;aatii</th>
                    <th className="py-2.5 px-4 font-semibold">Module / Action</th>
                    <th className="py-2.5 px-4 font-semibold">Ibsa Hojii</th>
                    <th className="py-2.5 px-4 font-semibold">Fayyadamaa</th>
                    <th className="py-2.5 px-4 font-semibold">Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.slice(0, 100).map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono-nums font-semibold text-slate-900 whitespace-nowrap">
                        {entry.protocolCode}
                      </td>
                      <td className="py-2.5 px-4 font-mono-nums text-slate-500 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-800">{entry.module}</div>
                        <div className="font-mono-nums text-[11px] text-slate-500">{entry.action}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 max-w-md">{entry.summary}</td>
                      <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                        {entry.actorName} · {entry.actorRole}
                      </td>
                      <td className="py-2.5 px-4 font-mono-nums whitespace-nowrap">
                        <span
                          className={
                            entry.mode === 'offline'
                              ? 'text-amber-700 font-semibold'
                              : 'text-emerald-700 font-semibold'
                          }
                        >
                          {entry.mode === 'offline' ? 'Offline' : 'Online'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: CALENDAR & CIRCULARS ----------------
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-700" />
              <span>Kalendarii Barnootaa, Sagantaa Qormaataa &amp; Beeksisa (Protocol Schedule)</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Guyyaa qormaataa, galmee barattootaa, kenniinsa certificate, fi mallattoo bulchiinsaa mana barumsaa qopheessi (Online &amp; Offline ni hojjeta).
            </p>
          </div>
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Maxxansi / Noticeboard</span>
            </button>
            <button
              type="button"
              disabled={savingCalendar}
              onClick={() => void saveCalendarList(events)}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingCalendar ? 'Olkaa\'aa jira...' : 'Save Kalendarii'}</span>
            </button>
          </div>
        </div>

        {/* Official Signatory Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Maqaa Bulchaa Mana Barumsaa (Principal Signatory)
            </label>
            <input
              type="text"
              value={principalName}
              onChange={(e) => setPrincipalName(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Maqaa Itti Gaafatamaa Galmee (Registrar Signatory)
            </label>
            <input
              type="text"
              value={registrarName}
              onChange={(e) => setRegistrarName(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* Add Calendar Event / Circular Form */}
      <form
        onSubmit={handleAddEvent}
        className="no-print bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-700" />
          <span>Sagantaa Haaraa ykn Beeksisa Dabali ({isOffline ? 'Offline Queue' : 'Live'})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Mata Duree Sagantaa ykn Beeksisa *"
            className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
            required
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as AcademicEventItem['category'])}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newStream}
            onChange={(e) => setNewStream(e.target.value)}
            placeholder="Kutaa / Garee (Fkn: Kutaa 11-12)"
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono-nums"
            required
          />
          <input
            type="date"
            value={newEndDate}
            onChange={(e) => setNewEndDate(e.target.value)}
            placeholder="Guyyaa Xumuraa"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono-nums"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Ibsa qajeelfamaa fi waan raawwatamuu qabu..."
            className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={newUrgent}
              onChange={(e) => setNewUrgent(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700"
            />
            <span>Beeksisa Ariifachiisaa (Priority Notice)</span>
          </label>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Dabali &amp; Olkaa&apos;i</span>
          </button>
        </div>
      </form>

      {/* Filter & Schedule List */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                catFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Hunduma ({events.length})
            </button>
            {EVENT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(cat.id)}
                className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                  catFilter === cat.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={eventSearch}
              onChange={(e) => setEventSearch(e.target.value)}
              placeholder="Sagantaa barbaadi..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Sagantaan galmaa&apos;e hin jiru. Sagantaa jalqabaa gubbaatti dabali.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredEvents.map((ev) => (
              <div key={ev.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-nums font-bold text-slate-900">
                      {ev.eventDate}
                      {ev.endDate ? ` → ${ev.endDate}` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700">
                      {EVENT_CATEGORIES.find((c) => c.id === ev.category)?.label || ev.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.targetStream}</span>
                    {ev.isUrgent && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-red-700">Ariifachiisaa (Priority)</span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-bold text-slate-900">{ev.title}</div>
                  {ev.description && <p className="text-xs text-slate-600">{ev.description}</p>}
                  <div className="text-[11px] text-slate-500">Kan Baase: {ev.issuedBy}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveEvent(ev.id)}
                  className="no-print text-xs text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 cursor-pointer"
                  title="Haqi"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
