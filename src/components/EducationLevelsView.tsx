import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Check,
  ClipboardPaste,
  Download,
  GraduationCap,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_FINFINNEE_CURRICULUM,
  getSubjectDisplayName,
  type EducationCategory,
  type GradeStreamKey,
  type SubjectItem,
} from '../utils/curriculum';
import { exportEducationLevelExcel, parseExcelUpload } from '../utils/excelExport';
import {
  getDefaultSubjectsByStream,
  getLetterGrade,
  parsePastedStudentText,
  type AppSettings,
  type ComputedStudent,
  type PaymentServiceKey,
} from '../types';

interface EducationLevelsViewProps {
  settings: AppSettings;
  students: ComputedStudent[];
  lang: string;
  isAdmin: boolean;
  activeServices: PaymentServiceKey[];
  onGoToBankTab: () => void;
  onSaveSettingsObject: (nextSettings: AppSettings, message: string) => Promise<void>;
  onSaveEducationLevel: (payload: {
    stream: GradeStreamKey;
    subjects?: SubjectItem[];
    levelNote?: string;
    studentUpdates?: Array<{
      studentId: string;
      assignStream?: boolean;
      subjectScores: Record<string, number>;
    }>;
    setActive?: boolean;
  }) => Promise<void>;
}

const CATEGORY_TABS: { key: 'all' | EducationCategory; labelOm: string; labelEn: string }[] = [
  { key: 'all', labelOm: 'Hunda (KG–PhD)', labelEn: 'All Levels (KG–PhD)' },
  { key: 'pre_primary', labelOm: 'KG (Keejii)', labelEn: 'KG (Pre-Primary)' },
  { key: 'primary', labelOm: 'Sadarkaa 1ffaa (1–6)', labelEn: 'Primary (1–6)' },
  { key: 'middle', labelOm: 'Giddugaleessa (7–8)', labelEn: 'Middle (7–8)' },
  { key: 'high_school', labelOm: 'Sadarkaa 2ffaa (9–12)', labelEn: 'High School (9–12)' },
  { key: 'tvet_diploma', labelOm: 'Certificate & Diploma', labelEn: 'TVET & Diploma' },
  { key: 'higher_ed', labelOm: 'Degree, Master\'s & PhD', labelEn: 'Degree / Master / PhD' },
];

export const EducationLevelsView: React.FC<EducationLevelsViewProps> = ({
  settings,
  students,
  lang,
  isAdmin,
  activeServices,
  onGoToBankTab,
  onSaveSettingsObject,
  onSaveEducationLevel,
}) => {
  const editFeeMissing =
    !isAdmin &&
    Boolean(settings.paymentConfig?.requirePaymentForUsers) &&
    !activeServices.includes('edit_access');

  const [categoryFilter, setCategoryFilter] = useState<'all' | EducationCategory>('all');
  const [selectedLevel, setSelectedLevel] = useState<GradeStreamKey>(
    settings.activeStream || 'grade11_natural'
  );
  const [showAllStudents, setShowAllStudents] = useState(true);
  const [genderFilter, setGenderFilter] = useState<'all' | 'M' | 'F'>('all');

  // Dynamic subject editing (add / remove / edit)
  const [subjectsDraftMap, setSubjectsDraftMap] = useState<Record<GradeStreamKey, SubjectItem[]>>(
    () => ({
      ...getDefaultSubjectsByStream(),
      ...(settings.subjectsByStream || {}),
    })
  );

  // Add new subject inputs
  const [newSubOm, setNewSubOm] = useState('');
  const [newSubEn, setNewSubEn] = useState('');
  const [newSubAm, setNewSubAm] = useState('');
  const [newSubMax, setNewSubMax] = useState(100);

  // Staged subject scores per studentId for selectedLevel
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, Record<string, number>>>({});
  const [noteDrafts, setNoteDrafts] = useState<Partial<Record<GradeStreamKey, string>>>(
    () => settings.educationLevelNotes || {}
  );

  // Upload & Paste modal state
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadPasteText, setUploadPasteText] = useState('');
  const [uploadFeedback, setUploadFeedback] = useState('');
  const [savingAll, setSavingAll] = useState(false);

  const activeDef = DEFAULT_FINFINNEE_CURRICULUM[selectedLevel];
  const currentSubjects = useMemo(
    () =>
      subjectsDraftMap[selectedLevel] ||
      settings.subjectsByStream?.[selectedLevel] ||
      activeDef.subjects,
    [subjectsDraftMap, settings.subjectsByStream, selectedLevel, activeDef]
  );

  const visibleLevels = useMemo(() => {
    const all = Object.values(DEFAULT_FINFINNEE_CURRICULUM);
    if (categoryFilter === 'all') return all;
    return all.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  const currentNote =
    noteDrafts[selectedLevel] !== undefined
      ? noteDrafts[selectedLevel]!
      : activeDef.importantNoteOm;

  const levelMaxTotal = useMemo(
    () => currentSubjects.reduce((s, sub) => s + (Number(sub.maxScore) || 100), 0) || 1,
    [currentSubjects]
  );

  // Filter & dynamically calculate Total, Average (%), Grade, and Rank for the EXACT N active subjects!
  const computedLevelRows = useMemo(() => {
    const baseStudents = showAllStudents
      ? students
      : students.filter((s) => (s.stream || settings.activeStream) === selectedLevel);
    const byGender =
      genderFilter === 'all'
        ? baseStudents
        : baseStudents.filter((s) => (s.gender || 'M') === genderFilter);

    const mapped = byGender.map((stu) => {
      const mergedScores: Record<string, number> = {
        ...(stu.subjectScores || {}),
        ...(scoreDrafts[stu.id] || {}),
      };
      const totalRaw = currentSubjects.reduce(
        (sum, sub) => sum + (Number(mergedScores[sub.id]) || 0),
        0
      );
      const total = Math.round(totalRaw * 100) / 100;
      const avgRaw =
        currentSubjects.length > 0 ? totalRaw / currentSubjects.length : 0;
      const avgOutOf100 =
        levelMaxTotal > 0 ? Math.round(((totalRaw / levelMaxTotal) * 100) * 10) / 10 : 0;
      const simpleAverage = Math.round(avgRaw * 10) / 10;
      return {
        student: stu,
        scores: mergedScores,
        total,
        maxTotal: levelMaxTotal,
        simpleAverage,
        averagePct: avgOutOf100,
        grade: getLetterGrade(avgOutOf100),
        rank: 1,
      };
    });

    const sorted = [...mapped].sort(
      (a, b) => b.averagePct - a.averagePct || b.total - a.total
    );
    const rankById = new Map<string, number>();
    let rankCounter = 1;
    sorted.forEach((row, idx) => {
      if (idx > 0 && row.total < sorted[idx - 1].total) {
        rankCounter = idx + 1;
      }
      rankById.set(row.student.id, rankCounter);
    });

    return mapped.map((row) => ({
      ...row,
      rank: rankById.get(row.student.id) || 1,
    }));
  }, [
    students,
    showAllStudents,
    settings.activeStream,
    selectedLevel,
    genderFilter,
    scoreDrafts,
    currentSubjects,
    levelMaxTotal,
  ]);

  const genderSummary = useMemo(() => {
    const males = computedLevelRows.filter((r) => (r.student.gender || 'M') === 'M');
    const females = computedLevelRows.filter((r) => r.student.gender === 'F');
    const avg = (arr: typeof computedLevelRows) =>
      arr.length > 0
        ? Math.round((arr.reduce((s, r) => s + r.averagePct, 0) / arr.length) * 10) / 10
        : 0;
    const passed = computedLevelRows.filter((r) => r.averagePct >= 50).length;
    return {
      totalCount: computedLevelRows.length,
      maleCount: males.length,
      maleAvg: avg(males),
      femaleCount: females.length,
      femaleAvg: avg(females),
      overallAvg: avg(computedLevelRows),
      passedCount: passed,
    };
  }, [computedLevelRows]);

  const handleAddSubjectToLevel = () => {
    if (editFeeMissing || !newSubOm.trim()) return;
    const item: SubjectItem = {
      id: `sub_${selectedLevel}_${Date.now()}`,
      nameOm: newSubOm.trim(),
      nameEn: newSubEn.trim() || newSubOm.trim(),
      nameAm: newSubAm.trim() || newSubEn.trim() || newSubOm.trim(),
      maxScore: Math.max(1, Number(newSubMax) || 100),
    };
    setSubjectsDraftMap((prev) => ({
      ...prev,
      [selectedLevel]: [...(prev[selectedLevel] || currentSubjects), item],
    }));
    setNewSubOm('');
    setNewSubEn('');
    setNewSubAm('');
    setNewSubMax(100);
  };

  const handleRemoveSubjectFromLevel = (subId: string) => {
    if (editFeeMissing) return;
    const list = subjectsDraftMap[selectedLevel] || currentSubjects;
    if (list.length <= 1) return;
    setSubjectsDraftMap((prev) => ({
      ...prev,
      [selectedLevel]: list.filter((s) => s.id !== subId),
    }));
  };

  const handleUpdateSubjectMeta = (
    idx: number,
    patch: Partial<SubjectItem>
  ) => {
    if (editFeeMissing) return;
    const list = [...(subjectsDraftMap[selectedLevel] || currentSubjects)];
    list[idx] = { ...list[idx], ...patch };
    setSubjectsDraftMap((prev) => ({ ...prev, [selectedLevel]: list }));
  };

  const handleResetLevelDefaults = () => {
    const fresh = DEFAULT_FINFINNEE_CURRICULUM[selectedLevel].subjects.map((s) => ({ ...s }));
    setSubjectsDraftMap((prev) => ({ ...prev, [selectedLevel]: fresh }));
    setNoteDrafts((prev) => ({
      ...prev,
      [selectedLevel]: DEFAULT_FINFINNEE_CURRICULUM[selectedLevel].importantNoteOm,
    }));
  };

  const handleScoreInput = (studentId: string, subId: string, rawVal: string) => {
    const val = rawVal === '' ? 0 : Math.max(0, Number(rawVal) || 0);
    setScoreDrafts((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [subId]: val,
      },
    }));
  };

  const applyUploadedRowsToScores = (
    parsedRows: Array<{ fullName: string; nationalId?: string; parsedScores: number[] }>
  ) => {
    if (parsedRows.length === 0) {
      setUploadFeedback('Daataan upload ta\'u hin argamne.');
      return;
    }
    let matchedCount = 0;
    const nextDrafts = { ...scoreDrafts };

    for (const row of parsedRows) {
      const target = students.find(
        (stu) =>
          (row.nationalId &&
            stu.nationalId.trim().toLowerCase() === row.nationalId.trim().toLowerCase()) ||
          stu.fullName.trim().toLowerCase() === row.fullName.trim().toLowerCase()
      );
      if (!target) continue;
      matchedCount++;
      const subPatch: Record<string, number> = { ...(nextDrafts[target.id] || {}) };
      currentSubjects.forEach((sub, idx) => {
        if (row.parsedScores[idx] !== undefined) {
          subPatch[sub.id] = row.parsedScores[idx];
        }
      });
      nextDrafts[target.id] = subPatch;
    }

    setScoreDrafts(nextDrafts);
    setUploadFeedback(
      matchedCount > 0
        ? `Qabxiin barattoota ${matchedCount} sirritti gara gosoota barnootaa ${currentSubjects.length}tti fe'ameera. Qabduu "Save" cuqaasi.`
        : 'Maqaan ykn National ID barattootaa hin walfakkaanne. Dura barataa galmeessi.'
    );
  };

  const handleExcelFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadFeedback('');
    try {
      const { rows } = await parseExcelUpload(file);
      applyUploadedRowsToScores(rows);
    } catch (err) {
      setUploadFeedback(err instanceof Error ? err.message : 'Excel dubbisuun hin milkoofne.');
    }
  };

  const handleApplyPasteUpload = () => {
    const rows = parsePastedStudentText(uploadPasteText);
    applyUploadedRowsToScores(rows);
  };

  const handleSaveEverythingForLevel = async () => {
    if (editFeeMissing) return;
    setSavingAll(true);
    try {
      const updates = Object.entries(scoreDrafts).map(([studentId, subjectScores]) => ({
        studentId,
        assignStream: false,
        subjectScores,
      }));
      await onSaveEducationLevel({
        stream: selectedLevel,
        subjects: currentSubjects,
        levelNote: currentNote,
        studentUpdates: updates,
      });
      setScoreDrafts({});
    } finally {
      setSavingAll(false);
    }
  };

  const handleMakeLevelActive = async () => {
    await onSaveSettingsObject(
      {
        ...settings,
        activeStream: selectedLevel,
        gradeLevel: activeDef.labelOm,
        subjectsByStream: subjectsDraftMap,
        educationLevelNotes: noteDrafts,
      },
      `${activeDef.labelOm} sadarkaa hojii (Active) ta'ee olkaa'ameera.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Category Selector (KG to Doctorate) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              <span>Sadarkaa Barnootaa (KG / Keejii hanga Doctorate / PhD)</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Sadarkaa kam iyyuu click godhi: gosoota barnootaa dabali (+ Add) ykn hir&apos;isi (- Remove), qabxii upload/galchi, akkasumas <strong>Ida&apos;ama, Average, Grade fi Rank</strong> lakkoofsa gosoota barnootaa jiraniin (fkn 7) ofumaan hojjedhu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportEducationLevelExcel(
                  selectedLevel,
                  currentSubjects,
                  computedLevelRows,
                  settings,
                  lang,
                  currentNote
                )
              }
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Excel ({activeDef.shortLabelOm})</span>
            </button>
            <button
              type="button"
              disabled={savingAll || editFeeMissing}
              onClick={() => void handleSaveEverythingForLevel()}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingAll ? 'Olkaa\'aa jira...' : 'Save Sadarkaa Kana'}</span>
            </button>
          </div>
        </div>

        {editFeeMissing && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Edit / Save gochuuf hayyama <strong>Edit Access (200 ETB)</strong> barbaachisa.
              </span>
            </div>
            <button
              type="button"
              onClick={onGoToBankTab}
              className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Bank / TeleBirr 200 ETB
            </button>
          </div>
        )}

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryFilter(cat.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'en' ? cat.labelEn : cat.labelOm}
            </button>
          ))}
        </div>

        {/* Interactive Clickable Levels Grid (KG -> Doctorate) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {visibleLevels.map((def) => {
            const isSelected = selectedLevel === def.key;
            const isDefaultActive = settings.activeStream === def.key;
            const count = (subjectsDraftMap[def.key] || def.subjects).length;
            return (
              <button
                key={def.key}
                type="button"
                onClick={() => {
                  setSelectedLevel(def.key);
                  setUploadFeedback('');
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-slate-50/80 text-slate-800 border-slate-200 hover:bg-white hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span className="truncate">{def.shortLabelOm}</span>
                  {isDefaultActive && <span>★</span>}
                </div>
                <div
                  className={`text-[11px] mt-1 font-mono-nums ${
                    isSelected ? 'text-emerald-100' : 'text-slate-500'
                  }`}
                >
                  {count} Gosa Barnootaa
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Level Subject Configuration (+ Dabali / - Hir'isi) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-700" />
              <h3 className="font-display text-base font-bold text-slate-900">
                {activeDef.labelOm}
              </h3>
              <span className="text-xs text-slate-500">
                · {currentSubjects.length} Gosoota Barnootaa (Max: {levelMaxTotal})
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {activeDef.labelEn} · {activeDef.labelAm}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowUploadPanel((v) => !v)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload / Paste Qabxii</span>
            </button>
            <button
              type="button"
              onClick={handleResetLevelDefaults}
              disabled={editFeeMissing}
              className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Default Deebisi</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => void handleMakeLevelActive()}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Sadarkaa Hojiitti Filadhu (Active)</span>
              </button>
            )}
          </div>
        </div>

        {/* Upload / Copy-Paste Scores Panel */}
        {showUploadPanel && (
          <div className="p-6 bg-slate-50 border-b border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <ClipboardPaste className="w-4 h-4 text-emerald-700" />
                <span>
                  Upload Excel (.xlsx/.csv) yookaan Copy-Paste Qabxii Barnootaa ({currentSubjects.length} subjects)
                </span>
              </div>
              {uploadFeedback && (
                <span className="text-xs font-semibold text-emerald-800">{uploadFeedback}</span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  1. Faayilii Excel Upload Gochuu
                </div>
                <p className="text-[11px] text-slate-500">
                  Kolumniin Excel: National ID (ykn Maqaa Barataa) fi qabxii barnootaa {currentSubjects.length}n walitti aansee.
                </p>
                <label className="block border border-dashed border-slate-300 rounded-lg p-4 text-center hover:border-emerald-500 cursor-pointer">
                  <Upload className="w-5 h-5 text-emerald-700 mx-auto mb-1" />
                  <span className="text-xs font-semibold text-slate-700">
                    Excel (.xlsx / .csv) Filadhu
                  </span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => {
                      void handleExcelFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  2. Maqaa fi Qabxii Barnootaa Copy-Paste Gochuu
                </div>
                <textarea
                  rows={3}
                  value={uploadPasteText}
                  onChange={(e) => setUploadPasteText(e.target.value)}
                  placeholder={`Fakkeenya: Caaltuu Tolasaa, ${currentSubjects.map((_, i) => 82 + i).join(', ')}`}
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleApplyPasteUpload}
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Gara Gabatee Qabxiitti Galchi
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subjects List (+ Add / - Remove / Edit) */}
        <div className="p-6 space-y-4">
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Afaan Oromoo</th>
                  <th className="py-2.5 px-3">English</th>
                  <th className="py-2.5 px-3">አማርኛ</th>
                  <th className="py-2.5 px-3 w-24 text-right">Max Score</th>
                  <th className="py-2.5 px-3 w-24 text-right">Hir&apos;isi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentSubjects.map((sub, idx) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-mono-nums font-semibold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        disabled={editFeeMissing}
                        value={sub.nameOm}
                        onChange={(e) =>
                          handleUpdateSubjectMeta(idx, { nameOm: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs font-medium text-slate-900 bg-white"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        disabled={editFeeMissing}
                        value={sub.nameEn}
                        onChange={(e) =>
                          handleUpdateSubjectMeta(idx, { nameEn: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs text-slate-700 bg-white"
                      />
                    </td>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        disabled={editFeeMissing}
                        value={sub.nameAm}
                        onChange={(e) =>
                          handleUpdateSubjectMeta(idx, { nameAm: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs text-slate-700 bg-white"
                      />
                    </td>
                    <td className="py-2 px-3 text-right">
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        disabled={editFeeMissing}
                        value={sub.maxScore}
                        onChange={(e) =>
                          handleUpdateSubjectMeta(idx, {
                            maxScore: Math.max(1, Number(e.target.value) || 100),
                          })
                        }
                        className="w-20 px-2 py-1.5 text-right font-mono-nums border border-slate-200 rounded text-xs bg-white"
                      />
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        disabled={editFeeMissing || currentSubjects.length <= 1}
                        onClick={() => handleRemoveSubjectFromLevel(sub.id)}
                        className="px-2.5 py-1 text-red-600 hover:bg-red-50 disabled:opacity-30 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title="Irraa Hir'isi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hir&apos;isi</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add New Subject Row (+ Dabali) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-900">
              + Gosa Barnootaa Itti Dabali ({activeDef.shortLabelOm})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                disabled={editFeeMissing}
                value={newSubOm}
                onChange={(e) => setNewSubOm(e.target.value)}
                placeholder="Maqaa Afaan Oromoo *"
                className="sm:col-span-4 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                disabled={editFeeMissing}
                value={newSubEn}
                onChange={(e) => setNewSubEn(e.target.value)}
                placeholder="English Name"
                className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                disabled={editFeeMissing}
                value={newSubAm}
                onChange={(e) => setNewSubAm(e.target.value)}
                placeholder="አማርኛ"
                className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="number"
                min={1}
                disabled={editFeeMissing}
                value={newSubMax}
                onChange={(e) => setNewSubMax(Number(e.target.value) || 100)}
                placeholder="100"
                className="sm:col-span-1 px-2.5 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white text-right"
              />
              <button
                type="button"
                disabled={editFeeMissing || !newSubOm.trim()}
                onClick={handleAddSubjectToLevel}
                className="sm:col-span-2 px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Dabali</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live N-Subject Average, Grade & Rank Calculator Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-700" />
              <span>
                Ida&apos;ama, Average, Grade fi Rank ({currentSubjects.length} Gosoota Barnootaa — {activeDef.shortLabelOm})
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Qabxiin tokkoon tokkoon gosoota {currentSubjects.length}n kana irratti galu ofumaan Ida&apos;ama, Average (%), Grade (A–F) fi Rank (#) barattootaa hojjeta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setShowAllStudents(true)}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  showAllStudents ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Barattoota Hunda ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setShowAllStudents(false)}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  !showAllStudents ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sadarkaa Kana Qofa
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              {(['all', 'M', 'F'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    genderFilter === g ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  {g === 'all' ? 'M & F' : g === 'M' ? 'Dhiira (M)' : 'Dhalaa (F)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Strip (Male vs Female + Subject Count) */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <span className="text-slate-500">Barattoota:</span>{' '}
            <strong className="font-mono-nums text-slate-900">{genderSummary.totalCount}</strong>
          </div>
          <div>
            <span className="text-slate-500">Dhiira (M):</span>{' '}
            <strong className="font-mono-nums text-slate-900">
              {genderSummary.maleCount} (Avg: {genderSummary.maleAvg}%)
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Dhalaa (F):</span>{' '}
            <strong className="font-mono-nums text-slate-900">
              {genderSummary.femaleCount} (Avg: {genderSummary.femaleAvg}%)
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Average Waliigalaa:</span>{' '}
            <strong className="font-mono-nums text-emerald-800">{genderSummary.overallAvg}%</strong>
          </div>
          <div>
            <span className="text-slate-500">50%+ Darban:</span>{' '}
            <strong className="font-mono-nums text-emerald-800">
              {genderSummary.passedCount} / {genderSummary.totalCount}
            </strong>
          </div>
        </div>

        {computedLevelRows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Barataan sadarkaa kana keessatti argamu hin jiru. &ldquo;Barattoota Hunda&rdquo; filadhu ykn &ldquo;Registration Student&rdquo; irraa galmeessi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3 sticky left-0 bg-slate-50 z-10">Maqaa Barataa</th>
                  <th className="py-2.5 px-2.5">M/F</th>
                  {currentSubjects.map((sub, i) => (
                    <th key={sub.id} className="py-2.5 px-2 text-right min-w-[84px]">
                      <div className="truncate max-w-[92px]" title={getSubjectDisplayName(sub, lang)}>
                        {i + 1}. {getSubjectDisplayName(sub, lang)}
                      </div>
                      <div className="text-[10px] font-mono-nums text-slate-400">
                        /{sub.maxScore}
                      </div>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right">
                    Ida&apos;ama
                    <div className="text-[10px] font-mono-nums text-slate-400">/{levelMaxTotal}</div>
                  </th>
                  <th className="py-2.5 px-3 text-right">Average (%)</th>
                  <th className="py-2.5 px-3 text-center">Grade</th>
                  <th className="py-2.5 px-3 text-right">Rank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {computedLevelRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-semibold text-slate-900 sticky left-0 bg-white z-10">
                      <div>{row.student.fullName}</div>
                      <div className="text-[11px] font-mono-nums font-normal text-slate-400">
                        {row.student.nationalId}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 font-mono-nums font-semibold text-slate-700">
                      {row.student.gender === 'F' ? 'F' : 'M'}
                    </td>
                    {currentSubjects.map((sub) => (
                      <td key={sub.id} className="py-1.5 px-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={sub.maxScore}
                          step="0.5"
                          disabled={editFeeMissing}
                          value={row.scores[sub.id] ?? 0}
                          onChange={(e) =>
                            handleScoreInput(row.student.id, sub.id, e.target.value)
                          }
                          className="w-16 px-2 py-1 text-right font-mono-nums text-xs border border-slate-200 rounded bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right font-mono-nums font-bold text-slate-900">
                      {row.total}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-nums font-bold text-emerald-800">
                      {row.averagePct}%
                    </td>
                    <td className="py-2 px-3 text-center font-mono-nums font-bold text-slate-900">
                      {row.grade}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-nums font-bold text-slate-900">
                      #{row.rank}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Jijjiiramni gosoota barnootaa fi qabxii erga hojjetameen booda <strong>Save Sadarkaa Kana</strong> cuqaasi.
            </span>
          </div>
          <button
            type="button"
            disabled={savingAll || editFeeMissing}
            onClick={() => void handleSaveEverythingForLevel()}
            className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingAll ? 'Olkaa\'aa jira...' : 'Save Sadarkaa & Qabxii'}</span>
          </button>
        </div>
      </div>

      {/* Important Notice Under This Level (Hubachiisa Barbaachisaa) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>Hubachiisa Barbaachisaa — {activeDef.labelOm}</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{activeDef.importantNoteEn}</p>
        <textarea
          rows={2}
          disabled={editFeeMissing}
          value={currentNote}
          onChange={(e) =>
            setNoteDrafts((prev) => ({ ...prev, [selectedLevel]: e.target.value }))
          }
          placeholder="Hubachiisa dabalataa sadarkaa barnootaa kanaaf..."
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50"
        />
        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingAll || editFeeMissing}
            onClick={() => void handleSaveEverythingForLevel()}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Hubachiisa Save Godhi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
