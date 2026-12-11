import React, { useMemo, useState } from 'react';
import {
  ClipboardPaste,
  Download,
  Lock,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_FINFINNEE_CURRICULUM, getSubjectDisplayName } from '../utils/curriculum';
import { exportRosterExcel, parseExcelUpload } from '../utils/excelExport';
import { ThoughtfulConductPanel } from './ThoughtfulConductPanel';
import {
  isSem1EditLocked,
  isSem2EditLocked,
  normalizeGenderToken,
  parsePastedStudentText,
  SERVICE_FEES,
  type AppSettings,
  type AttendanceRecord,
  type ComputedStudent,
  type ConductGrade,
  type CustomStudentInfoItem,
  type ParsedStudentRow,
  type PaymentServiceKey,
  type SemesterControlConfig,
  type StudentGender,
} from '../types';

export interface RosterStudentPatch {
  fullName?: string;
  nationalId?: string;
  gender?: StudentGender;
  section?: string;
  guardianPhone?: string;
  note?: string;
  conduct?: string;
  conductSem1?: ConductGrade | '';
  conductSem2?: ConductGrade | '';
  absencesSem1?: number;
  absencesSem2?: number;
  rosterNotes?: string[];
  customInfo?: CustomStudentInfoItem[];
  subjectScores?: Record<string, number>;
  subjectScoresSem1?: Record<string, number>;
  subjectScoresSem2?: Record<string, number>;
}

interface RosterViewProps {
  students: ComputedStudent[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  lang: string;
  isAdmin: boolean;
  activeServices: PaymentServiceKey[];
  onGoToBankTab: () => void;
  onSaveRosterField: (studentId: string, patch: RosterStudentPatch) => Promise<void>;
  onSaveAllPending: (entries: Array<{ studentId: string; patch: RosterStudentPatch }>) => Promise<void>;
  onSaveSemesterControl: (ctrl: SemesterControlConfig) => Promise<void>;
  onBulkImportRoster: (rows: ParsedStudentRow[]) => Promise<void>;
}

function parseRosterSmartText(rawText: string): ParsedStudentRow[] {
  const baseRows = parsePastedStudentText(rawText);
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return baseRows.map((row, idx) => {
    const rawLine = lines[idx] || '';
    const cells = rawLine.split(/\t|;|,/).map((c) => c.trim());
    let gender = row.gender;
    let conductSem1 = row.conductSem1;
    let conductSem2 = row.conductSem2;
    let rosterNote = row.rosterNote;

    for (const cell of cells) {
      if (!gender) {
        const g = normalizeGenderToken(cell);
        if (g) {
          gender = g;
          continue;
        }
      }
      const upper = cell.toUpperCase();
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
        if (!conductSem1) conductSem1 = upper as ConductGrade;
        else if (!conductSem2) conductSem2 = upper as ConductGrade;
        continue;
      }
      if (
        cell.length >= 6 &&
        cell !== row.fullName &&
        cell !== row.nationalId &&
        !/^\d+(\.\d+)?$/.test(cell) &&
        !normalizeGenderToken(cell)
      ) {
        rosterNote = cell;
      }
    }

    return {
      ...row,
      gender: gender || 'M',
      conductSem1: conductSem1 || 'A',
      conductSem2: conductSem2 || '',
      rosterNote,
    };
  });
}

export const RosterView: React.FC<RosterViewProps> = ({
  students,
  attendance,
  settings,
  lang,
  isAdmin,
  activeServices,
  onGoToBankTab,
  onSaveRosterField,
  onSaveAllPending,
  onSaveSemesterControl,
  onBulkImportRoster,
}) => {
  const requiresPayment = !isAdmin && Boolean(settings.paymentConfig?.requirePaymentForUsers);
  const rosterFeeMissing = requiresPayment && !activeServices.includes('roster');
  const editFeeMissing = requiresPayment && !activeServices.includes('edit_access');

  const sem1Locked = isSem1EditLocked(settings, isAdmin);
  const sem2Locked = isSem2EditLocked(settings, isAdmin);
  const semCtrl = settings.semesterControl || {
    sem2Started: false,
    sem2Ended: false,
    sem2DeadlineDate: '2026-07-15',
  };

  const [ctrlDraft, setCtrlDraft] = useState<SemesterControlConfig>(semCtrl);
  const [savingCtrl, setSavingCtrl] = useState(false);

  // Pending edits staged by studentId so a clear visible Save button saves everything at once
  const [drafts, setDrafts] = useState<Record<string, RosterStudentPatch>>({});
  const [conductRubricStudentId, setConductRubricStudentId] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [savingAll, setSavingAll] = useState(false);
  const [genderFilter, setGenderFilter] = useState<'all' | 'M' | 'F'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rosterViewMode, setRosterViewMode] = useState<'summary' | 'vertical'>('vertical');
  const [verticalStudentFilter, setVerticalStudentFilter] = useState<string>('all');

  // Roster Copy-Paste / Document Importer
  const [showImporter, setShowImporter] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [uploadedRows, setUploadedRows] = useState<ParsedStudentRow[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const previewRows = useMemo(() => {
    if (uploadedRows && uploadedRows.length > 0) return uploadedRows;
    return parseRosterSmartText(pasteText);
  }, [uploadedRows, pasteText]);

  const genderBreakdown = useMemo(() => {
    const males = students.filter((s) => (drafts[s.id]?.gender ?? s.gender ?? 'M') === 'M');
    const females = students.filter((s) => (drafts[s.id]?.gender ?? s.gender ?? 'M') === 'F');
    const avgOf = (list: ComputedStudent[], fn: (s: ComputedStudent) => number) =>
      list.length > 0
        ? Math.round((list.reduce((sum, s) => sum + fn(s), 0) / list.length) * 10) / 10
        : 0;

    return {
      maleCount: males.length,
      femaleCount: females.length,
      maleAvgGradebook: avgOf(males, (s) => s.percentage),
      femaleAvgGradebook: avgOf(females, (s) => s.percentage),
      maleAvgCombined: avgOf(males, (s) => s.combinedAverage100),
      femaleAvgCombined: avgOf(females, (s) => s.combinedAverage100),
    };
  }, [students, drafts]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const g = drafts[s.id]?.gender ?? s.gender ?? 'M';
      if (genderFilter !== 'all' && g !== genderFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.nationalId.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, drafts, genderFilter, searchQuery]);

  const pendingCount = Object.keys(drafts).length;

  const stagePatch = (studentId: string, patch: RosterStudentPatch) => {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        ...patch,
      },
    }));
  };

  const handleSaveSingleRow = async (studentId: string) => {
    const patch = drafts[studentId];
    if (!patch) return;
    await onSaveRosterField(studentId, patch);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
  };

  const handleSaveAll = async () => {
    const entries = Object.entries(drafts).map(([studentId, patch]) => ({ studentId, patch }));
    if (entries.length === 0) return;
    setSavingAll(true);
    try {
      await onSaveAllPending(entries);
      setDrafts({});
    } finally {
      setSavingAll(false);
    }
  };

  const handleAddNote = (student: ComputedStudent) => {
    const text = (noteInputs[student.id] || '').trim();
    if (!text) return;
    const currentNotes = drafts[student.id]?.rosterNotes ?? student.rosterNotes ?? [];
    const nextNotes = [...currentNotes, text];
    stagePatch(student.id, { rosterNotes: nextNotes });
    setNoteInputs((prev) => ({ ...prev, [student.id]: '' }));
  };

  const handleRemoveNote = (student: ComputedStudent, idx: number) => {
    if (!isAdmin) return;
    const currentNotes = drafts[student.id]?.rosterNotes ?? student.rosterNotes ?? [];
    const nextNotes = currentNotes.filter((_, i) => i !== idx);
    stagePatch(student.id, { rosterNotes: nextNotes });
  };

  const handleSubjectSemScoreChange = (
    student: ComputedStudent,
    subjectId: string,
    semester: 'sem1' | 'sem2',
    rawVal: string
  ) => {
    const num = rawVal === '' ? 0 : Math.max(0, Math.min(100, parseFloat(rawVal) || 0));
    const currentSem1 = { ...(drafts[student.id]?.subjectScoresSem1 ?? student.subjectScoresSem1 ?? {}) };
    const currentSem2 = { ...(drafts[student.id]?.subjectScoresSem2 ?? student.subjectScoresSem2 ?? {}) };
    if (semester === 'sem1') {
      currentSem1[subjectId] = num;
    } else {
      currentSem2[subjectId] = num;
    }

    const currentCombined = { ...(drafts[student.id]?.subjectScores ?? student.subjectScores ?? {}) };
    const v1 = currentSem1[subjectId];
    const v2 = currentSem2[subjectId];
    const has1 = typeof v1 === 'number' && !Number.isNaN(v1);
    const has2 = typeof v2 === 'number' && !Number.isNaN(v2);
    if (has1 && has2) {
      currentCombined[subjectId] = Math.round(((v1 + v2) / 2) * 10) / 10;
    } else if (has1) {
      currentCombined[subjectId] = v1;
    } else if (has2) {
      currentCombined[subjectId] = v2;
    }

    stagePatch(student.id, {
      subjectScoresSem1: currentSem1,
      subjectScoresSem2: currentSem2,
      subjectScores: currentCombined,
    });
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const res = await parseExcelUpload(file);
      if (res.rows.length === 0) {
        setImportError('Faayiliin kun duwwaa dha yookaan maqaan hin argamne.');
        return;
      }
      setUploadedRows(res.rows);
      setPasteText('');
    } catch {
      setImportError('Faayila Excel/Document dubbisuun hin milkoofne.');
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewRows.length === 0) return;
    setImporting(true);
    setImportError(null);
    try {
      await onBulkImportRoster(previewRows);
      setPasteText('');
      setUploadedRows(null);
      setShowImporter(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Galchuun hin milkoofne.');
    } finally {
      setImporting(false);
    }
  };

  if (rosterFeeMissing) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-slate-900">
          Roster Banuuf Qarshii {SERVICE_FEES.roster.amountEtb} ETB Kaffali
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Roster &amp; Conduct (A, B, C, D) fayyadamuuf dura TeleBirr ykn Bank Account irratti qarshii {SERVICE_FEES.roster.amountEtb} ETB kaffaliitii active godhi.
        </p>
        <button
          type="button"
          onClick={onGoToBankTab}
          className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          Gara Bank Account &amp; TeleBirr Deemi →
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Roster Barattootaa (Dhiira / Dhalaa · Amala A–D · Hafuu · Dabalata)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Amalli (Conduct A, B, C, D), guyyaan hafuu (Days Absent), fi yaadni dabalataa (Add) Rostera irratti barreeffamu kallattiin Certificate barataa irratti mul&apos;ata.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImporter(!showImporter)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Roster Copy-Paste / Document Galchi</span>
            </button>
            <button
              type="button"
              onClick={() => exportRosterExcel(students, attendance, settings, lang)}
              disabled={students.length === 0}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Roster Excel Download</span>
            </button>
          </div>
        </div>

        {/* Male & Female Breakdown Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Dhiira (Male · M)</div>
            <div className="font-mono-nums text-xl font-bold text-slate-900 mt-0.5">
              {genderBreakdown.maleCount} barattoota
            </div>
            <div className="text-xs text-slate-600 font-mono-nums mt-0.5">
              Avg Qabxii: {genderBreakdown.maleAvgGradebook}% · Sem Avg: {genderBreakdown.maleAvgCombined}%
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Dhalaa (Female · F)</div>
            <div className="font-mono-nums text-xl font-bold text-emerald-800 mt-0.5">
              {genderBreakdown.femaleCount} barattoota
            </div>
            <div className="text-xs text-slate-600 font-mono-nums mt-0.5">
              Avg Qabxii: {genderBreakdown.femaleAvgGradebook}% · Sem Avg: {genderBreakdown.femaleAvgCombined}%
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              {sem1Locked ? <Lock className="w-3.5 h-3.5 text-red-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
              <span>Semester 1 (Amala &amp; Qabxii)</span>
            </div>
            <div className={`text-sm font-bold mt-1 ${sem1Locked ? 'text-red-700' : 'text-emerald-700'}`}>
              {sem1Locked ? 'Cufameera (Hayyama Admin)' : 'Banaadha (Sem 1)'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Sem 2 yoo seene Admin malee hin jijjiiramu
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              {sem2Locked ? <Lock className="w-3.5 h-3.5 text-red-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-700" />}
              <span>Semester 2 (Daangaa Yeroo)</span>
            </div>
            <div className={`text-sm font-bold mt-1 ${sem2Locked ? 'text-red-700' : 'text-emerald-700'}`}>
              {sem2Locked ? 'Xumurameera (Hayyama Admin)' : `Banaadha hanga ${semCtrl.sem2DeadlineDate}`}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Hamma yeroon kennametti guutuun ni danda&apos;ama
            </div>
          </div>
        </div>
      </div>

      {/* Non-admin 200 ETB Edit Fee Notice */}
      {editFeeMissing && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Edit Gochuuf Qarshii {SERVICE_FEES.edit_access.amountEtb} ETB Barbaachisa:</strong>{' '}
              Namni Admin hin taane waanuma tokko edit gochuu fi Save cuqaasuuf dura qarshii 200 ETB gara Bank Account / TeleBirr irratti kaffaluu qaba.
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToBankTab}
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            200 ETB Kaffali →
          </button>
        </div>
      )}

      {/* Admin Semester Control Bar */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="text-xs font-bold text-slate-900">
            To&apos;annoo Cufiinsa Semestera 1ffaa fi 2ffaa (Admin Only Lock Settings)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-xs">
            <label className="md:col-span-4 flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={ctrlDraft.sem2Started}
                onChange={(e) => setCtrlDraft({ ...ctrlDraft, sem2Started: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span className="font-medium text-slate-800">
                Semester 2ffaan Seeneera (Sem 1 Hayyama Admin Malee Cufi)
              </span>
            </label>
            <label className="md:col-span-4 flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={ctrlDraft.sem2Ended}
                onChange={(e) => setCtrlDraft({ ...ctrlDraft, sem2Ended: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span className="font-medium text-slate-800">
                Barumsi Sem 2 Xumurameera (Sem 2 Hayyama Admin Malee Cufi)
              </span>
            </label>
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-600 mb-1">Guyyaa Xumura Sem 2</label>
              <input
                type="date"
                value={ctrlDraft.sem2DeadlineDate}
                onChange={(e) => setCtrlDraft({ ...ctrlDraft, sem2DeadlineDate: e.target.value })}
                className="w-full px-2.5 py-2 font-mono-nums border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={savingCtrl}
                onClick={async () => {
                  setSavingCtrl(true);
                  try {
                    await onSaveSemesterControl(ctrlDraft);
                  } finally {
                    setSavingCtrl(false);
                  }
                }}
                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingCtrl ? '...' : 'Save Locks'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Roster-Formatted Smart Copy-Paste & Excel/Document Importer */}
      {showImporter && (
        <form
          onSubmit={handleImportSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Bakka Copy-Paste &amp; Document / Excel Roster
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Document ykn Excel irraa copy gootee asitti paste godhi. Format:{' '}
                <span className="font-mono-nums text-slate-900">
                  Maqaa, Saala (M/F/Dhiira/Dhalaa), National ID, Amala (A/B/C/D), Qabxiiwwan, Dabalata
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowImporter(false)}
              className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pb-2 border-b border-slate-100">
            <label className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Excel / CSV Roster Upload (.xlsx / .csv)</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                onChange={handleExcelFile}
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <textarea
                rows={7}
                value={pasteText}
                onChange={(e) => {
                  setUploadedRows(null);
                  setPasteText(e.target.value);
                }}
                placeholder={`Fakkeenya Roster Paste:\nCaalaa Bultii\tM\tET-104201\tA\t5\t5\t9\t8\tDorgommii Saayinsii\nBontuu Toleeraa\tF\tET-104202\tA\t5\t5\t8\t9\tHirmaannaa Gaarii`}
                className="w-full p-3.5 text-xs font-mono-nums bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Preview Roster: Barattoota {previewRows.length} argameera
                </div>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50">
                  {previewRows.slice(0, 8).map((r, idx) => (
                    <div key={idx} className="px-3 py-2 text-xs flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-slate-800">
                        {idx + 1}. {r.fullName} ({r.gender === 'F' ? 'F/Dhalaa' : 'M/Dhiira'})
                      </span>
                      <span className="font-mono-nums text-slate-500 shrink-0">
                        {r.nationalId || 'Auto'} · {r.conductSem1 || 'A'}
                      </span>
                    </div>
                  ))}
                  {previewRows.length === 0 && (
                    <div className="px-3 py-6 text-center text-xs text-slate-400">
                      Maqaa fi odeeffannoo barattootaa paste godhi...
                    </div>
                  )}
                </div>
              </div>

              {importError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {importError}
                </div>
              )}

              <button
                type="submit"
                disabled={importing || previewRows.length === 0 || editFeeMissing}
                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {importing ? 'Galchaa jira...' : `Barattoota ${previewRows.length} Gara Rosteraa Galchi`}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter, View Switcher & Prominent Visible SAVE Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setRosterViewMode('vertical')}
              className={`px-3 py-1 font-semibold rounded-md cursor-pointer ${
                rosterViewMode === 'vertical' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              1, 2, 3 Gosa Barnootaa (Vertical)
            </button>
            <button
              type="button"
              onClick={() => setRosterViewMode('summary')}
              className={`px-3 py-1 font-semibold rounded-md cursor-pointer ${
                rosterViewMode === 'summary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Gabatee Waliigalaa (Summary)
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Maqaa / National ID barbaadi..."
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-48"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            {[
              { id: 'all', label: `Hunduma (${students.length})` },
              { id: 'M', label: `Dhiira (${genderBreakdown.maleCount})` },
              { id: 'F', label: `Dhalaa (${genderBreakdown.femaleCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGenderFilter(tab.id as typeof genderFilter)}
                className={`px-2.5 py-1 font-medium rounded-md cursor-pointer ${
                  genderFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {rosterViewMode === 'vertical' && filteredStudents.length > 0 && (
            <select
              value={verticalStudentFilter}
              onChange={(e) => setVerticalStudentFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">Barattoota Hunduma ({filteredStudents.length})</option>
              {filteredStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.fullName} ({stu.gender === 'F' ? 'F' : 'M'})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Prominent Visible Save Button */}
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <span className="text-xs font-semibold text-amber-700 font-mono-nums">
              Jijjiirama hin olkaa&apos;amin: {pendingCount}
            </span>
          )}
          <button
            type="button"
            disabled={pendingCount === 0 || savingAll || editFeeMissing}
            onClick={handleSaveAll}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{savingAll ? 'Olkaa\'aa jira...' : 'Save Roster (Olkaa\'i)'}</span>
          </button>
        </div>
      </div>

      {/* Vertical 1, 2, 3 Subject Breakdown Per Student View */}
      {rosterViewMode === 'vertical' && (
        <div className="space-y-4">
          {filteredStudents.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Barataan Rostera keessatti argamu hin jiru.
            </div>
          ) : (
            filteredStudents
              .filter((s) => verticalStudentFilter === 'all' || s.id === verticalStudentFilter)
              .map((s) => {
                const staged = drafts[s.id] || {};
                const streamKey = s.stream || settings.activeStream || 'grade10';
                const stuSubjects =
                  settings.subjectsByStream?.[streamKey] ||
                  DEFAULT_FINFINNEE_CURRICULUM[streamKey]?.subjects ||
                  [];
                const sem1Map = staged.subjectScoresSem1 ?? s.subjectScoresSem1 ?? {};
                const sem2Map = staged.subjectScoresSem2 ?? s.subjectScoresSem2 ?? {};
                const fallbackMap = staged.subjectScores ?? s.subjectScores ?? {};
                const gender = staged.gender ?? s.gender ?? 'M';
                const hasPending = Boolean(drafts[s.id]);

                const computedSubjectRows = stuSubjects.map((sub, idx) => {
                  const raw1 = sem1Map[sub.id];
                  const raw2 = sem2Map[sub.id];
                  const has1 = typeof raw1 === 'number' && !Number.isNaN(raw1);
                  const has2 = typeof raw2 === 'number' && !Number.isNaN(raw2);
                  const fb = fallbackMap[sub.id];
                  const avg =
                    has1 && has2
                      ? Math.round(((raw1 + raw2) / 2) * 10) / 10
                      : has1
                        ? raw1
                        : has2
                          ? raw2
                          : typeof fb === 'number'
                            ? fb
                            : 0;
                  return {
                    num: idx + 1,
                    sub,
                    val1: has1 ? raw1 : undefined,
                    val2: has2 ? raw2 : undefined,
                    avg,
                  };
                });

                const validAvgs = computedSubjectRows.filter(
                  (r) => r.val1 !== undefined || r.val2 !== undefined || r.avg > 0
                );
                const studentOverallAvg =
                  validAvgs.length > 0
                    ? Math.round(
                        (validAvgs.reduce((acc, r) => acc + r.avg, 0) / validAvgs.length) * 10
                      ) / 10
                    : s.effectiveAverage100;

                return (
                  <div
                    key={s.id}
                    className={`bg-white border rounded-xl overflow-hidden ${
                      hasPending ? 'border-amber-300' : 'border-slate-200'
                    }`}
                  >
                    <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {s.fullName}
                          </h3>
                          <span className="text-xs font-mono-nums text-slate-600">
                            {gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)'} · NID: {s.nationalId}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono-nums">
                          Gradebook: {s.percentage}% · Amala Sem 1: {staged.conductSem1 ?? s.conductSem1 ?? 'A'} · Amala Sem 2: {staged.conductSem2 ?? s.conductSem2 ?? '-'} · Overall Avg:{' '}
                          <strong className="text-emerald-700">{studentOverallAvg}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={gender}
                          disabled={editFeeMissing}
                          onChange={(e) =>
                            stagePatch(s.id, { gender: e.target.value as StudentGender })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="M">M (Dhiira)</option>
                          <option value="F">F (Dhalaa)</option>
                        </select>
                        <button
                          type="button"
                          disabled={!hasPending || editFeeMissing}
                          onClick={() => void handleSaveSingleRow(s.id)}
                          className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            hasPending
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                            <th className="py-2.5 px-4 w-16">Lakk.</th>
                            <th className="py-2.5 px-4">Gosa Barnootaa (Subject)</th>
                            <th className="py-2.5 px-4 text-right">
                              Semester 1ffaa {sem1Locked && '🔒'}
                            </th>
                            <th className="py-2.5 px-4 text-right">
                              Semester 2ffaa {sem2Locked && '🔒'}
                            </th>
                            <th className="py-2.5 px-4 text-right">Average (Sem 1 + Sem 2 / 2)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {computedSubjectRows.map((row) => (
                            <tr key={row.sub.id} className="hover:bg-slate-50/70">
                              <td className="py-2 px-4 font-mono-nums font-bold text-slate-500">
                                {row.num}.
                              </td>
                              <td className="py-2 px-4 font-medium text-slate-900">
                                {getSubjectDisplayName(row.sub, lang)}
                              </td>
                              <td className="py-2 px-4 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.5"
                                  disabled={sem1Locked || editFeeMissing}
                                  value={row.val1 ?? ''}
                                  placeholder="-"
                                  onChange={(e) =>
                                    handleSubjectSemScoreChange(
                                      s,
                                      row.sub.id,
                                      'sem1',
                                      e.target.value
                                    )
                                  }
                                  className="w-20 px-2.5 py-1 text-right font-mono-nums border border-slate-200 rounded bg-white disabled:bg-slate-100"
                                />
                              </td>
                              <td className="py-2 px-4 text-right">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.5"
                                  disabled={sem2Locked || editFeeMissing}
                                  value={row.val2 ?? ''}
                                  placeholder="-"
                                  onChange={(e) =>
                                    handleSubjectSemScoreChange(
                                      s,
                                      row.sub.id,
                                      'sem2',
                                      e.target.value
                                    )
                                  }
                                  className="w-20 px-2.5 py-1 text-right font-mono-nums border border-slate-200 rounded bg-white disabled:bg-slate-100"
                                />
                              </td>
                              <td className="py-2 px-4 text-right font-mono-nums font-bold text-emerald-700">
                                {row.avg}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* Main Summary Roster Table */}
      {rosterViewMode === 'summary' && (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Barataan Rostera keessatti argamu hin jiru.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">National ID &amp; Maqaa</th>
                  <th className="py-3 px-3 whitespace-nowrap">Saala (M/F)</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Sem 1 (100%)</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">
                    Amala Sem 1 {sem1Locked && '🔒'}
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Hafuu Sem 1</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Sem 2 (100%)</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">
                    Amala Sem 2 {sem2Locked && '🔒'}
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Hafuu Sem 2</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Avg (100%)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Add (Dabalata)</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((s) => {
                  const staged = drafts[s.id] || {};
                  const gender = staged.gender ?? s.gender ?? 'M';
                  const cond1 = staged.conductSem1 ?? s.conductSem1 ?? 'A';
                  const cond2 = staged.conductSem2 ?? s.conductSem2 ?? '';
                  const autoAttAbsences = attendance.filter(
                    (a) => a.studentId === s.id && a.status === 'absent'
                  ).length;
                  const abs1 = staged.absencesSem1 ?? s.absencesSem1 ?? 0;
                  const abs2 = staged.absencesSem2 ?? s.absencesSem2 ?? 0;
                  const notes = staged.rosterNotes ?? s.rosterNotes ?? [];
                  const hasPending = Boolean(drafts[s.id]);

                  return (
                    <React.Fragment key={s.id}>
                    <tr className={hasPending ? 'bg-amber-50/30' : 'hover:bg-slate-50/70'}>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{s.fullName}</div>
                        <div className="font-mono-nums text-slate-500">
                          {s.nationalId} · Att Hafuu: {autoAttAbsences}
                        </div>
                        <button
                          type="button"
                          disabled={editFeeMissing || (sem1Locked && sem2Locked)}
                          onClick={() =>
                            setConductRubricStudentId((prev) => (prev === s.id ? null : s.id))
                          }
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline disabled:opacity-40 cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {conductRubricStudentId === s.id
                              ? 'Cufi Rubric Amalaa'
                              : 'Amala Itti Yaadamee (Rubric)'}
                          </span>
                        </button>
                      </td>

                      <td className="py-3 px-3">
                        <select
                          value={gender}
                          disabled={editFeeMissing}
                          onChange={(e) => stagePatch(s.id, { gender: e.target.value as StudentGender })}
                          className="px-2 py-1 border border-slate-300 rounded bg-white text-xs font-semibold"
                        >
                          <option value="M">M (Dhiira)</option>
                          <option value="F">F (Dhalaa)</option>
                        </select>
                      </td>

                      <td className="py-3 px-3 text-right font-mono-nums font-semibold text-slate-800">
                        {s.sem1.total100}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <select
                          value={cond1}
                          disabled={sem1Locked || editFeeMissing}
                          onChange={(e) =>
                            stagePatch(s.id, { conductSem1: e.target.value as ConductGrade | '' })
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white font-mono-nums font-bold disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          disabled={sem1Locked || editFeeMissing}
                          value={abs1}
                          onChange={(e) =>
                            stagePatch(s.id, { absencesSem1: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-14 px-2 py-1 text-right font-mono-nums border border-slate-300 rounded bg-white disabled:bg-slate-100"
                        />
                      </td>

                      <td className="py-3 px-3 text-right font-mono-nums font-semibold text-slate-800">
                        {s.sem2.total100}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <select
                          value={cond2}
                          disabled={sem2Locked || editFeeMissing}
                          onChange={(e) =>
                            stagePatch(s.id, { conductSem2: e.target.value as ConductGrade | '' })
                          }
                          className="px-2 py-1 border border-slate-300 rounded bg-white font-mono-nums font-bold disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="">-</option>
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          disabled={sem2Locked || editFeeMissing}
                          value={abs2}
                          onChange={(e) =>
                            stagePatch(s.id, { absencesSem2: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-14 px-2 py-1 text-right font-mono-nums border border-slate-300 rounded bg-white disabled:bg-slate-100"
                        />
                      </td>

                      <td className="py-3 px-3 text-right font-mono-nums font-bold text-emerald-700">
                        {s.combinedAverage100}%
                      </td>

                      <td className="py-3 px-4 min-w-[230px]">
                        <div className="space-y-1.5">
                          {notes.map((n, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between gap-2 bg-slate-100 px-2 py-1 rounded text-slate-800"
                            >
                              <span className="truncate">{n}</span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveNote(s, idx)}
                                  className="text-red-600 hover:text-red-700 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                          <div className="flex gap-1">
                            <input
                              type="text"
                              disabled={editFeeMissing}
                              value={noteInputs[s.id] || ''}
                              onChange={(e) =>
                                setNoteInputs((prev) => ({ ...prev, [s.id]: e.target.value }))
                              }
                              placeholder="Waan dabalataa..."
                              className="flex-1 px-2 py-1 border border-slate-200 rounded bg-white text-xs"
                            />
                            <button
                              type="button"
                              disabled={editFeeMissing || !(noteInputs[s.id] || '').trim()}
                              onClick={() => handleAddNote(s)}
                              className="px-2 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white rounded font-semibold flex items-center gap-0.5 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          disabled={!hasPending || editFeeMissing}
                          onClick={() => void handleSaveSingleRow(s.id)}
                          className={`px-3 py-1.5 rounded font-semibold cursor-pointer ${
                            hasPending
                              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                    {conductRubricStudentId === s.id && (
                      <tr className="bg-emerald-50/30">
                        <td colSpan={11} className="p-3">
                          <ThoughtfulConductPanel
                            studentName={s.fullName}
                            initialGrade={cond2 || cond1 || 'A'}
                            disabled={editFeeMissing || (sem1Locked && sem2Locked)}
                            onApply={(res) => {
                              const patch: RosterStudentPatch = {
                                conduct: res.shortConduct,
                                rosterNotes: [...notes.filter((x) => !x.includes('Madaallii Amalaa:')), res.thoughtfulRemark],
                              };
                              if (!sem1Locked && (!semCtrl.sem2Started || !cond1)) {
                                patch.conductSem1 = res.grade;
                              }
                              if (!sem2Locked && semCtrl.sem2Started) {
                                patch.conductSem2 = res.grade;
                              }
                              stagePatch(s.id, patch);
                            }}
                          />
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}
    </div>
  );
};
