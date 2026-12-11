import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  KeyRound,
  Palette,
  Pin,
  Plus,
  Power,
  Save,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Tv,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AppSettings,
  ComputedStudent,
  ConductGrade,
  FunnyConfig,
  FunnyPlatformCategory,
  FunnyPlatformItem,
  NeteColorTheme,
  NeteNoteItem,
  StoreUserSummary,
  StudentGender,
  StudentRecord,
  TeacherRecord,
} from '../types';
import { getDefaultFunnyConfig } from '../types';
import { DEFAULT_FINFINNEE_CURRICULUM, type GradeStreamKey } from '../utils/curriculum';

// ================= 1. EDIT ALL (UNIFIED MASTER BULK EDITOR) =================

interface EditAllViewProps {
  students: ComputedStudent[];
  teachers: TeacherRecord[];
  settings: AppSettings;
  isAdmin: boolean;
  onSaveEditAll: (payload: {
    students: Array<Partial<StudentRecord> & { id: string }>;
    teachers?: Array<Partial<TeacherRecord> & { id: string }>;
    deleteStudentIds?: string[];
  }) => Promise<void>;
  onAddStudent: (fullName: string, nationalId?: string, gender?: StudentGender) => Promise<void>;
  onSelectProfile: (studentId: string) => void;
}

export const EditAllView: React.FC<EditAllViewProps> = ({
  students,
  teachers,
  settings,
  isAdmin,
  onSaveEditAll,
  onAddStudent,
  onSelectProfile,
}) => {
  const [draftStudents, setDraftStudents] = useState<StudentRecord[]>(students);
  const [draftTeachers, setDraftTeachers] = useState<TeacherRecord[]>(teachers);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newNid, setNewNid] = useState('');
  const [newGender, setNewGender] = useState<StudentGender>('M');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    setDraftStudents(students);
    setDeletedIds([]);
  }, [students]);

  useEffect(() => {
    setDraftTeachers(teachers);
  }, [teachers]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return draftStudents;
    return draftStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.nationalId.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q)
    );
  }, [draftStudents, search]);

  const updateField = <K extends keyof StudentRecord>(
    id: string,
    field: K,
    value: StudentRecord[K]
  ) => {
    setDraftStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const updateScore = (id: string, colId: string, val: number) => {
    setDraftStudents((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, scores: { ...s.scores, [colId]: val } } : s
      )
    );
  };

  const markDeleted = (id: string) => {
    setDraftStudents((prev) => prev.filter((s) => s.id !== id));
    setDeletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMsg('');
    try {
      await onSaveEditAll({
        students: draftStudents.map((s) => ({
          id: s.id,
          fullName: s.fullName,
          nationalId: s.nationalId,
          gender: s.gender,
          stream: s.stream,
          section: s.section,
          guardianPhone: s.guardianPhone,
          conduct: s.conduct,
          conductSem1: s.conductSem1,
          conductSem2: s.conductSem2,
          absencesSem1: s.absencesSem1,
          absencesSem2: s.absencesSem2,
          note: s.note,
          scores: s.scores,
        })),
        teachers: isAdmin
          ? draftTeachers.map((t) => ({
              id: t.id,
              fullName: t.fullName,
              subject: t.subject,
              phone: t.phone,
            }))
          : undefined,
        deleteStudentIds: deletedIds,
      });
      setDeletedIds([]);
      setStatusMsg('Jijjiiramni Edit All hundumtuu milkaa\'inaan Save ta\'eera ✓');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await onAddStudent(newName.trim(), newNid.trim() || undefined, newGender);
      setNewName('');
      setNewNid('');
      setStatusMsg('Barataan haaraan Edit All keessatti dabalameera ✓');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-emerald-700" />
            Edit All — Maqaa, National ID, Qabxii, Amala, Barsiisota &amp; Haquu Bakka Tokkotti
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Waan as keessa jiru hunda (barataa dabaluu, keessaa baasuu, maqaa, qabxii, kutaa, amala, absences) sarara tokkoon edit godhi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Olkaa\'aa jira...' : 'Save Edit All'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {statusMsg}
        </div>
      )}

      {/* Quick Add Barataa + Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end justify-between gap-3">
        <form onSubmit={handleQuickAdd} className="flex flex-wrap items-end gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              + Barataa Haaraa Dabali
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Maqaa guutuu barataa..."
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-52"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">National ID</label>
            <input
              type="text"
              value={newNid}
              onChange={(e) => setNewNid(e.target.value)}
              placeholder="Fkn: ET-104299"
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono w-32"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Saala</label>
            <select
              value={newGender}
              onChange={(e) => setNewGender(e.target.value as StudentGender)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="M">M (Dhiira)</option>
              <option value="F">F (Dhalaa)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving || !newName.trim()}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" /> Dabali
          </button>
        </form>

        <div className="relative w-60">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maqaa ykn NID barbaadi..."
            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Master Inline Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="text-left px-3 py-2.5">Code / Profile</th>
                <th className="text-left px-3 py-2.5 min-w-[170px]">Maqaa Guutuu</th>
                <th className="text-left px-3 py-2.5 min-w-[115px]">National ID</th>
                <th className="text-left px-3 py-2.5">Saala</th>
                <th className="text-left px-3 py-2.5 min-w-[140px]">Sadarkaa / Kutaa</th>
                <th className="text-left px-3 py-2.5">Section</th>
                <th className="text-left px-3 py-2.5 min-w-[110px]">Bilbila Maatii</th>
                {settings.columns.map((col) => (
                  <th key={col.id} className="text-left px-2 py-2.5 min-w-[75px]">
                    {col.name} ({col.maxScore})
                  </th>
                ))}
                <th className="text-left px-2 py-2.5">S1 Amala</th>
                <th className="text-left px-2 py-2.5">S1 Abs</th>
                <th className="text-left px-2 py-2.5">S2 Amala</th>
                <th className="text-left px-2 py-2.5">S2 Abs</th>
                <th className="text-right px-3 py-2.5">Baasi (Del)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 font-mono">
                    <button
                      type="button"
                      onClick={() => onSelectProfile(s.id)}
                      className="text-emerald-700 underline font-bold hover:text-emerald-900"
                      title="Profile ilaaluuf tuqi (Gubbaatti ol siqa)"
                    >
                      {s.studentCode}
                    </button>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={s.fullName}
                      onChange={(e) => updateField(s.id, 'fullName', e.target.value)}
                      className="w-full border border-slate-200 rounded px-2 py-1 text-xs font-medium"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={s.nationalId}
                      onChange={(e) => updateField(s.id, 'nationalId', e.target.value)}
                      className="w-full border border-slate-200 rounded px-2 py-1 text-xs font-mono"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={s.gender || 'M'}
                      onChange={(e) => updateField(s.id, 'gender', e.target.value as StudentGender)}
                      className="border border-slate-200 rounded px-1.5 py-1 text-xs bg-white"
                    >
                      <option value="M">M</option>
                      <option value="F">F</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={s.stream || settings.activeStream}
                      onChange={(e) => updateField(s.id, 'stream', e.target.value as GradeStreamKey)}
                      className="w-full border border-slate-200 rounded px-1.5 py-1 text-xs bg-white"
                    >
                      {Object.values(DEFAULT_FINFINNEE_CURRICULUM).map((st) => (
                        <option key={st.key} value={st.key}>
                          {st.labelOm}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={s.section || ''}
                      onChange={(e) => updateField(s.id, 'section', e.target.value)}
                      placeholder="A"
                      className="w-14 border border-slate-200 rounded px-1.5 py-1 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      value={s.guardianPhone || ''}
                      onChange={(e) => updateField(s.id, 'guardianPhone', e.target.value)}
                      className="w-28 border border-slate-200 rounded px-2 py-1 text-xs font-mono"
                    />
                  </td>
                  {settings.columns.map((col) => (
                    <td key={col.id} className="px-1.5 py-1.5">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={s.scores[col.id] ?? 0}
                        onChange={(e) => updateScore(s.id, col.id, Number(e.target.value) || 0)}
                        className="w-16 border border-slate-200 rounded px-1.5 py-1 text-xs font-mono"
                      />
                    </td>
                  ))}
                  <td className="px-1.5 py-1.5">
                    <select
                      value={s.conductSem1 || 'A'}
                      onChange={(e) =>
                        updateField(s.id, 'conductSem1', e.target.value as ConductGrade | '')
                      }
                      className="border border-slate-200 rounded px-1.5 py-1 text-xs bg-white"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </td>
                  <td className="px-1.5 py-1.5">
                    <input
                      type="number"
                      min={0}
                      value={s.absencesSem1 ?? 0}
                      onChange={(e) => updateField(s.id, 'absencesSem1', Number(e.target.value) || 0)}
                      className="w-14 border border-slate-200 rounded px-1.5 py-1 text-xs font-mono"
                    />
                  </td>
                  <td className="px-1.5 py-1.5">
                    <select
                      value={s.conductSem2 || ''}
                      onChange={(e) =>
                        updateField(s.id, 'conductSem2', e.target.value as ConductGrade | '')
                      }
                      className="border border-slate-200 rounded px-1.5 py-1 text-xs bg-white"
                    >
                      <option value="">-</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </td>
                  <td className="px-1.5 py-1.5">
                    <input
                      type="number"
                      min={0}
                      value={s.absencesSem2 ?? 0}
                      onChange={(e) => updateField(s.id, 'absencesSem2', Number(e.target.value) || 0)}
                      className="w-14 border border-slate-200 rounded px-1.5 py-1 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => markDeleted(s.id)}
                      className="text-rose-600 hover:text-rose-800 p-1"
                      title="Barataa keessaa baasi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Teachers Bulk Edit (Admin Only) */}
      {isAdmin && draftTeachers.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900">Barsiisota Edit Gochuu (Admin Only)</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {draftTeachers.map((t) => (
              <div key={t.id} className="border border-slate-200 rounded-lg p-3 grid grid-cols-3 gap-2 text-xs">
                <input
                  type="text"
                  value={t.fullName}
                  onChange={(e) =>
                    setDraftTeachers((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, fullName: e.target.value } : x))
                    )
                  }
                  className="border border-slate-200 rounded px-2 py-1"
                />
                <input
                  type="text"
                  value={t.subject}
                  onChange={(e) =>
                    setDraftTeachers((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, subject: e.target.value } : x))
                    )
                  }
                  className="border border-slate-200 rounded px-2 py-1"
                />
                <input
                  type="text"
                  value={t.phone || ''}
                  onChange={(e) =>
                    setDraftTeachers((prev) =>
                      prev.map((x) => (x.id === t.id ? { ...x, phone: e.target.value } : x))
                    )
                  }
                  placeholder="Phone"
                  className="border border-slate-200 rounded px-2 py-1 font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ================= 2. FUNNY HUB (TIKTOK + GEMINI + CHATGPT + SOCIAL + ADMIN ON/OFF) =================

interface FunnyHubViewProps {
  funnyConfig?: FunnyConfig;
  isAdmin: boolean;
  onUpdateFunnyConfig?: (next: FunnyConfig) => Promise<void>;
}

const SAMPLE_REELS = [
  {
    id: 'reel-1',
    title: 'Oromia Study Motivation & Science Reel',
    creator: '@mite_eco_science',
    duration: '0:45',
    caption: 'Barnoota Herregaa fi Fiiziksii guyyaa guyyaan daqiiqaa 10 shaakaluun qabxii 95+ fidi!',
  },
  {
    id: 'reel-2',
    title: 'Afaan Hindi & English Quick Phrases',
    creator: '@finfinnee_languages',
    duration: '0:38',
    caption: 'Namaste! Barumsa qubee Devanagari fi jechoota haaraa salphaatti baradhu.',
  },
  {
    id: 'reel-3',
    title: 'Funny Campus Break Moments',
    creator: '@campus_comedy_et',
    duration: '0:52',
    caption: 'Boqonnaa qormaataa booda bashannana gabaabaa fi kolfisiisaa!',
  },
];

export const FunnyHubView: React.FC<FunnyHubViewProps> = ({
  funnyConfig,
  isAdmin,
  onUpdateFunnyConfig,
}) => {
  const cfg = funnyConfig || getDefaultFunnyConfig();
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState<FunnyPlatformCategory>('social');
  const [newDesc, setNewDesc] = useState('');
  const [activeReel, setActiveReel] = useState(SAMPLE_REELS[0]);
  const [saving, setSaving] = useState(false);

  const saveCfg = async (next: FunnyConfig) => {
    if (!onUpdateFunnyConfig) return;
    setSaving(true);
    try {
      await onUpdateFunnyConfig(next);
    } finally {
      setSaving(false);
    }
  };

  const isPlatformAllowed = (p: FunnyPlatformItem) => {
    if (!p.enabled) return false;
    if (p.category === 'tiktok' && !cfg.allowTikTok) return false;
    if (p.category === 'ai_gemini' && !cfg.allowGemini) return false;
    if (p.category === 'ai_chatgpt' && !cfg.allowChatGPT) return false;
    if (p.category === 'social' && !cfg.allowSocialMedia) return false;
    return true;
  };

  const handleAddPlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) return;
    const item: FunnyPlatformItem = {
      id: `fun-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      url: newUrl.trim().startsWith('http') ? newUrl.trim() : `https://${newUrl.trim()}`,
      description: newDesc.trim() || 'Platform bashannanaa fi barnootaa.',
      enabled: true,
    };
    await saveCfg({ ...cfg, platforms: [item, ...cfg.platforms] });
    setNewName('');
    setNewUrl('');
    setNewDesc('');
  };

  if (!cfg.enabled && !isAdmin) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center space-y-2">
        <Power className="w-8 h-8 text-amber-700 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">
          Funny &amp; Social Media Yeroof Cufameera (OFF)
        </h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          {cfg.disabledReason ||
            'Bulchaan mana barumsaa (Admin) yeroo barnootaa / hojiitti xiyyeeffachuuf tajaajila kana cufeera. Yeroo bilisaa deebi\'ee banama.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-[#023c1b] to-[#108550] text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Tv className="w-5 h-5 text-emerald-300" />
            Funny — TikTok Free, Gemini AI, ChatGPT &amp; Social Media Hub
          </h2>
          <p className="text-xs text-emerald-100 mt-0.5">
            TikTok bilisaa, Gemini AI, ChatGPT fi miidiyaa hawaasummaa active ta&apos;an toora tokko keessaa argadhu.
          </p>
        </div>
        <div className="text-xs font-mono px-3 py-1.5 rounded-lg bg-white/15">
          Haala Hub: <strong>{cfg.enabled ? 'ON (Active)' : 'OFF (Cufame)'}</strong>
        </div>
      </div>

      {/* Admin Master ON/OFF Control */}
      {isAdmin && onUpdateFunnyConfig && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-slate-900">
                To&apos;annoo Bulchaa (Admin ON / OFF Controls)
              </div>
              <div className="text-xs text-slate-500">
                Yeroo barattoonni ykn namoonni hojiitti ciman Funny ykn miidiyaa tokko tokko battalumatti OFF godhi.
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCfg({ ...cfg, enabled: !cfg.enabled })}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
                cfg.enabled
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              <Power className="w-4 h-4" />
              {cfg.enabled ? 'Funny Hunda Cufi (Turn OFF)' : 'Funny Bani (Turn ON)'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-slate-100">
            {(
              [
                ['allowTikTok', 'TikTok Free'],
                ['allowGemini', 'Gemini AI'],
                ['allowChatGPT', 'ChatGPT'],
                ['allowSocialMedia', 'Social Media'],
              ] as const
            ).map(([field, label]) => (
              <label
                key={field}
                className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
              >
                <span className="font-semibold text-slate-800">{label}</span>
                <input
                  type="checkbox"
                  checked={cfg[field]}
                  onChange={(e) => saveCfg({ ...cfg, [field]: e.target.checked })}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* TikTok Free Reels & Interactive Preview */}
      {cfg.allowTikTok && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-slate-950 text-white rounded-xl p-5 flex flex-col justify-between min-h-[210px]">
            <div className="flex items-center justify-between text-xs text-emerald-300 font-mono">
              <span>FREE TIKTOK &amp; CAMPUS REELS PLAYER</span>
              <span>{activeReel.duration}</span>
            </div>
            <div className="my-4 space-y-1.5">
              <div className="text-base font-bold">{activeReel.title}</div>
              <div className="text-xs text-slate-300">{activeReel.caption}</div>
              <div className="text-xs font-mono text-emerald-400">{activeReel.creator}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://www.tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> TikTok Free Bani
              </a>
              <a
                href="https://www.tiktok.com/explore"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
              >
                Explore Trending Reels
              </a>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Campus Featured Reels
            </div>
            {SAMPLE_REELS.map((reel) => (
              <button
                key={reel.id}
                type="button"
                onClick={() => setActiveReel(reel)}
                className={`w-full text-left p-3 rounded-lg border text-xs transition ${
                  activeReel.id === reel.id
                    ? 'border-emerald-700 bg-emerald-50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold text-slate-900">{reel.title}</div>
                <div className="text-slate-500 mt-0.5">
                  {reel.creator} · {reel.duration}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Links Grid (Gemini, ChatGPT, Social Media) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {cfg.platforms.map((plat) => {
          const active = isPlatformAllowed(plat);
          if (!active && !isAdmin) return null;
          return (
            <div
              key={plat.id}
              className={`bg-white border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                active ? 'border-slate-200' : 'border-slate-200 opacity-55'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    {plat.name}
                  </span>
                  <span className="text-[10px] font-mono uppercase text-slate-500">
                    {plat.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{plat.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                {active ? (
                  <a
                    href={plat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Bani (Open)
                  </a>
                ) : (
                  <span className="text-xs font-semibold text-rose-700">OFF (Bulchaan cufe)</span>
                )}
                {isAdmin && onUpdateFunnyConfig && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        saveCfg({
                          ...cfg,
                          platforms: cfg.platforms.map((x) =>
                            x.id === plat.id ? { ...x, enabled: !x.enabled } : x
                          ),
                        })
                      }
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      {plat.enabled ? 'Turn OFF' : 'Turn ON'}
                    </button>
                    {!plat.isBuiltin && (
                      <button
                        type="button"
                        onClick={() =>
                          saveCfg({
                            ...cfg,
                            platforms: cfg.platforms.filter((x) => x.id !== plat.id),
                          })
                        }
                        className="text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Link (Admin) */}
      {isAdmin && onUpdateFunnyConfig && (
        <form
          onSubmit={handleAddPlatform}
          className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Maqaa Platform (fkn: Khan Academy)..."
            className="border border-slate-300 rounded-lg px-3 py-2"
            required
          />
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://..."
            className="border border-slate-300 rounded-lg px-3 py-2 font-mono"
            required
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as FunnyPlatformCategory)}
            className="border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="social">Social Media</option>
            <option value="tiktok">TikTok / Video</option>
            <option value="ai_gemini">Gemini AI</option>
            <option value="ai_chatgpt">ChatGPT</option>
            <option value="other">Other</option>
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Ibsa gabaabaa..."
              className="flex-1 border border-slate-300 rounded-lg px-2.5 py-2"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-3.5 py-2 rounded-lg bg-emerald-800 text-white font-semibold hover:bg-emerald-900"
            >
              + Add
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

// ================= 3. NETE (COLORFUL NOTES WITH AUTO-SAVE) =================

const NETE_THEME_CLASSES: Record<NeteColorTheme, { card: string; swatch: string; label: string }> = {
  emerald: {
    card: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    swatch: 'bg-emerald-600',
    label: 'Magariisa',
  },
  amber: {
    card: 'bg-amber-50 border-amber-200 text-amber-950',
    swatch: 'bg-amber-500',
    label: 'Keelloo',
  },
  sky: {
    card: 'bg-sky-50 border-sky-200 text-sky-950',
    swatch: 'bg-sky-600',
    label: 'Cuquliisa',
  },
  rose: {
    card: 'bg-rose-50 border-rose-200 text-rose-950',
    swatch: 'bg-rose-600',
    label: 'Diimaa',
  },
  indigo: {
    card: 'bg-indigo-50 border-indigo-200 text-indigo-950',
    swatch: 'bg-indigo-600',
    label: 'Indigo',
  },
  teal: {
    card: 'bg-teal-50 border-teal-200 text-teal-950',
    swatch: 'bg-teal-600',
    label: 'Teal',
  },
  slate: {
    card: 'bg-slate-50 border-slate-200 text-slate-900',
    swatch: 'bg-slate-700',
    label: 'Daalacha',
  },
};

interface NeteNotesViewProps {
  notes: NeteNoteItem[];
  authorName: string;
  onSaveNotes: (notes: NeteNoteItem[]) => Promise<void>;
}

export const NeteNotesView: React.FC<NeteNotesViewProps> = ({ notes, authorName, onSaveNotes }) => {
  const [localNotes, setLocalNotes] = useState<NeteNoteItem[]>(notes);
  const [search, setSearch] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    setLocalNotes(notes);
  }, [notes]);

  const triggerAutoSave = (updated: NeteNoteItem[]) => {
    setLocalNotes(updated);
    setSaveState('saving');
    window.clearTimeout((window as unknown as { __neteTimer?: number }).__neteTimer);
    (window as unknown as { __neteTimer?: number }).__neteTimer = window.setTimeout(async () => {
      try {
        await onSaveNotes(updated);
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 650);
  };

  const addNote = (theme: NeteColorTheme) => {
    const now = new Date().toISOString();
    const fresh: NeteNoteItem = {
      id: `nete-${Date.now()}`,
      title: 'Yaadannoo Haaraa',
      content: '',
      colorTheme: theme,
      pinned: false,
      authorName,
      createdAt: now,
      updatedAt: now,
    };
    triggerAutoSave([fresh, ...localNotes]);
  };

  const updateNote = (id: string, patch: Partial<NeteNoteItem>) => {
    const now = new Date().toISOString();
    const updated = localNotes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n));
    triggerAutoSave(updated);
  };

  const deleteNote = (id: string) => {
    triggerAutoSave(localNotes.filter((n) => n.id !== id));
  };

  const exportTxt = () => {
    const body = localNotes
      .map(
        (n) =>
          `=== ${n.title} [${n.colorTheme}] (${n.updatedAt.slice(0, 10)}) ===\n${n.content}\n`
      )
      .join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mite-eco-nete-notes-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...localNotes]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
  }, [localNotes, search]);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-emerald-700" />
            Nete — Yaadannoo Halluu Adda Addaa (Colorful Notes · Auto-Save)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Yaadannoo kee halluu garaagaraatiin qabadhu; yeroo barreessuu eegaltu ofumaan Save ta&apos;a.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono text-emerald-800">
            {saveState === 'saving'
              ? 'Auto-saving...'
              : saveState === 'saved'
                ? '✓ Auto-Saved'
                : `${localNotes.length} notes`}
          </span>
          <button
            type="button"
            onClick={exportTxt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export .TXT
          </button>
        </div>
      </div>

      {/* Color Creation Bar + Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
            <Palette className="w-4 h-4" /> + Note Haaraa Halluudhaan:
          </span>
          {(Object.keys(NETE_THEME_CLASSES) as NeteColorTheme[]).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => addNote(theme)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
            >
              <span className={`w-3 h-3 rounded-sm ${NETE_THEME_CLASSES[theme].swatch}`} />
              {NETE_THEME_CLASSES[theme].label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nete barbaadi..."
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-52"
        />
      </div>

      {/* Colorful Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Yaadannoon Nete hin jiru. Halluu armaan olii tuquun yaadannoo haaraa bani.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note) => {
            const cls = NETE_THEME_CLASSES[note.colorTheme] || NETE_THEME_CLASSES.emerald;
            return (
              <div
                key={note.id}
                className={`border rounded-xl p-4 space-y-2.5 transition ${cls.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={note.title}
                    onChange={(e) => updateNote(note.id, { title: e.target.value })}
                    className="flex-1 bg-transparent font-bold text-sm border-b border-black/10 pb-1 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateNote(note.id, { pinned: !note.pinned })}
                    className={`p-1 rounded ${note.pinned ? 'text-slate-900 bg-white/70' : 'text-slate-400'}`}
                    title="Pin Note"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(note.id)}
                    className="p-1 text-rose-700 hover:bg-white/60 rounded"
                    title="Delete Note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <textarea
                  rows={5}
                  value={note.content}
                  onChange={(e) => updateNote(note.id, { content: e.target.value })}
                  placeholder="Yaadannoo kee asitti barreessi..."
                  className="w-full bg-white/60 border border-black/10 rounded-lg p-2.5 text-xs leading-relaxed focus:outline-none"
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1">
                    {(Object.keys(NETE_THEME_CLASSES) as NeteColorTheme[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateNote(note.id, { colorTheme: c })}
                        className={`w-3.5 h-3.5 rounded-sm ${NETE_THEME_CLASSES[c].swatch} ${
                          note.colorTheme === c ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-65'
                        }`}
                        title={NETE_THEME_CLASSES[c].label}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono opacity-75">
                    {note.updatedAt.slice(0, 10)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ================= 4. STORE USER (USER & NATIONAL ID REGISTRY FOR ADMIN) =================

interface StoreUserViewProps {
  token: string;
  onRefreshDashboard: () => Promise<void>;
}

export const StoreUserView: React.FC<StoreUserViewProps> = ({ token, onRefreshDashboard }) => {
  const [users, setUsers] = useState<StoreUserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [subject, setSubject] = useState('');
  const [issuedCred, setIssuedCred] = useState<{
    fullName: string;
    nationalId: string;
    username: string;
    temporaryPassword: string;
    parentUsername?: string;
    parentTemporaryPassword?: string;
  } | null>(null);
  const [resetInputs, setResetInputs] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState('');

  const loadDirectory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/store-users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDirectory();
  }, [token]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.nationalId.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim() || !nationalId.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/store-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          nationalId: nationalId.trim(),
          role,
          username: username.trim() || undefined,
          password: password.trim() || undefined,
          subject: subject.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'User uumuun hin milkoofne.');
        return;
      }
      setIssuedCred(data.credential);
      setFullName('');
      setNationalId('');
      setUsername('');
      setPassword('');
      await loadDirectory();
      await onRefreshDashboard();
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (u: StoreUserSummary) => {
    setErrorMsg('');
    const customPass = (resetInputs[u.id] || '').trim();
    const res = await fetch(`/api/admin/store-users/${u.role}/${u.id}/set-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password: customPass || undefined }),
    });
    const data = await res.json();
    if (res.ok) {
      setIssuedCred({
        fullName: u.fullName,
        nationalId: u.nationalId,
        username: data.username,
        temporaryPassword: data.temporaryPassword,
      });
      setResetInputs((prev) => ({ ...prev, [u.id]: '' }));
    } else {
      setErrorMsg(data.error || 'Password haaromsuun hin milkoofne.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            Store User — Kuusa Fayyadamtootaa, National ID &amp; Eenyummaa
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fayyadamaa haaraa Maqaa, National ID, Username fi Password dhaan galmeessi ykn National ID / Maqaan barbaaddee password haaromsi (Nageenyaaf passwordoonni icciitiin eegaman).
          </p>
        </div>
        <div className="text-xs font-mono bg-slate-100 px-3 py-1.5 rounded-lg">
          Fayyadamtoota Galmaa&apos;an: <strong>{users.length}</strong>
        </div>
      </div>

      {/* Add / Register User Form */}
      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <UserPlus className="w-4 h-4 text-emerald-700" /> Fayyadamaa Haaraa (Name + National ID + Password) Galmeessi
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Maqaa Guutuu..."
            className="border border-slate-300 rounded-lg px-3 py-2"
            required
          />
          <input
            type="text"
            value={nationalId}
            onChange={(e) => setNationalId(e.target.value)}
            placeholder="National ID (fkn ET-9012)"
            className="border border-slate-300 rounded-lg px-3 py-2 font-mono"
            required
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
            className="border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="student">Barataa (Student)</option>
            <option value="teacher">Barsiisaa (Teacher)</option>
          </select>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (auto if empty)"
            className="border border-slate-300 rounded-lg px-3 py-2 font-mono"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (auto if empty)"
            className="border border-slate-300 rounded-lg px-3 py-2 font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-emerald-800 text-white font-semibold hover:bg-emerald-900"
          >
            + Store User
          </button>
        </div>
        {role === 'teacher' && (
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Gosa Barnootaa (Subject)..."
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs w-64"
          />
        )}
        {errorMsg && <div className="text-xs text-rose-700 font-semibold">{errorMsg}</div>}
      </form>

      {issuedCred && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 text-xs space-y-1">
          <div className="font-bold text-emerald-900">
            Eenyummaan Haaraan Qophaa&apos;e (One-Time View — Qabadhu):
          </div>
          <div className="font-mono text-slate-800">
            Maqaa: <strong>{issuedCred.fullName}</strong> · NID: <strong>{issuedCred.nationalId}</strong> ·
            Username: <strong>{issuedCred.username}</strong> · Password:{' '}
            <strong>{issuedCred.temporaryPassword}</strong>
          </div>
          {issuedCred.parentUsername && (
            <div className="font-mono text-slate-700">
              Maatii Username: <strong>{issuedCred.parentUsername}</strong> · Password:{' '}
              <strong>{issuedCred.parentTemporaryPassword}</strong>
            </div>
          )}
        </div>
      )}

      {/* Search Directory by National ID or Name */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-slate-900">
            Tarree Store User (National ID / Name Lookup)
          </div>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="National ID ykn Maqaa barbaadi..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-2.5">Role</th>
                <th className="text-left px-4 py-2.5">Maqaa Guutuu</th>
                <th className="text-left px-4 py-2.5">National ID</th>
                <th className="text-left px-4 py-2.5">Username</th>
                <th className="text-left px-4 py-2.5">Status</th>
                <th className="text-left px-4 py-2.5">Password Security</th>
                <th className="text-right px-4 py-2.5">Reset / Set New Password</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 uppercase font-bold text-emerald-800">{u.role}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{u.fullName}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-700">{u.nationalId}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-800">{u.username}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-bold ${
                        u.status === 'blocked' ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {u.status === 'blocked' ? 'BLOCKED' : 'Active'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">Protected (scrypt)</td>
                  <td className="px-4 py-2.5 text-right">
                    {u.role !== 'admin' && (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="password"
                          value={resetInputs[u.id] || ''}
                          onChange={(e) =>
                            setResetInputs((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                          placeholder="New pass (auto if blank)"
                          className="border border-slate-300 rounded px-2 py-1 text-xs w-36 font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleResetPassword(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800"
                        >
                          <KeyRound className="w-3 h-3" /> Set
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
