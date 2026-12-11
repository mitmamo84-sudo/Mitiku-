import React, { useMemo, useState } from 'react';
import { Search, Download, Trash2, Lock, Plus, BookOpenCheck } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { exportStudentStoryExcel } from '../utils/excelExport';
import type { AppSettings, StudentRecord, StudentStory } from '../types';

interface StudentStoryViewProps {
  stories: StudentStory[];
  students: StudentRecord[];
  settings: AppSettings;
  isAdmin: boolean;
  canWrite: boolean;
  defaultNationalId?: string;
  onAddStory?: (payload: {
    studentId?: string;
    nationalId: string;
    studentName: string;
    type: 'good' | 'bad';
    title: string;
    description: string;
    incidentDate: string;
  }) => Promise<void>;
  onDeleteStory?: (storyId: string) => Promise<void>;
}

export const StudentStoryView: React.FC<StudentStoryViewProps> = ({
  stories,
  students,
  settings,
  isAdmin,
  canWrite,
  defaultNationalId = '',
  onAddStory,
  onDeleteStory,
}) => {
  const [lookupNid, setLookupNid] = useState(defaultNationalId);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [remoteResult, setRemoteResult] = useState<{
    student: { fullName: string; nationalId: string; schoolName: string; academicYear: string };
    stories: StudentStory[];
  } | null>(null);

  // Staff create story form state
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [manualNid, setManualNid] = useState('');
  const [manualName, setManualName] = useState('');
  const [storyType, setStoryType] = useState<'good' | 'bad'>('good');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const handleLookupByNationalId = async (e: React.FormEvent) => {
    e.preventDefault();
    const nid = lookupNid.trim();
    if (!nid) return;
    setLookupError(null);
    setSearching(true);
    try {
      const res = await apiRequest<{
        found: boolean;
        student: { fullName: string; nationalId: string; schoolName: string; academicYear: string };
        stories: StudentStory[];
      }>(`/api/public/student-story-lookup?nationalId=${encodeURIComponent(nid)}`);
      setRemoteResult(res);
    } catch {
      // Fallback to local state if offline or unmatched remotely
      const norm = nid.toLowerCase();
      const localStu = students.find((s) => s.nationalId.trim().toLowerCase() === norm);
      const localStories = stories.filter((st) => st.nationalId.trim().toLowerCase() === norm);
      if (localStu || localStories.length > 0) {
        setRemoteResult({
          student: {
            fullName: localStu?.fullName || localStories[0].studentName,
            nationalId: localStu?.nationalId || localStories[0].nationalId,
            schoolName: settings.schoolName,
            academicYear: settings.academicYear,
          },
          stories: localStories,
        });
      } else {
        setRemoteResult(null);
        setLookupError(`Barataan National ID "${nid}" qabu hin argamne.`);
      }
    } finally {
      setSearching(false);
    }
  };

  const activeStories = useMemo(() => {
    if (remoteResult) {
      const norm = remoteResult.student.nationalId.trim().toLowerCase();
      const localMatches = stories.filter((st) => st.nationalId.trim().toLowerCase() === norm);
      return localMatches.length > 0 ? localMatches : remoteResult.stories;
    }
    if (lookupNid.trim()) {
      const norm = lookupNid.trim().toLowerCase();
      return stories.filter((st) => st.nationalId.trim().toLowerCase() === norm);
    }
    return stories;
  }, [remoteResult, lookupNid, stories]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddStory || !title.trim() || !description.trim()) return;
    const stu = students.find((s) => s.id === selectedStudentId);
    const finalNid = (stu?.nationalId || manualNid).trim();
    const finalName = (stu?.fullName || manualName).trim();
    if (!finalNid || !finalName) return;

    setSubmitting(true);
    try {
      await onAddStory({
        studentId: stu?.id,
        nationalId: finalNid,
        studentName: finalName,
        type: storyType,
        title: title.trim(),
        description: description.trim(),
        incidentDate,
      });
      setTitle('');
      setDescription('');
      setLookupNid(finalNid);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* National ID Instant Online Lookup */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Student Story — Seenaa Barataa Online (National ID Qofaan Ilaali)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Barataan bakka deemu hundatti osoo waraqaa tokkoyyuu hin baatin Lakk. National ID isaa qofa galchuun seenaan isaa gaariis ta&apos;ee badaa guutuu isaa asitti argama.
          </p>
        </div>

        <form onSubmit={handleLookupByNationalId} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={lookupNid}
              onChange={(e) => {
                setLookupNid(e.target.value);
                if (!e.target.value.trim()) {
                  setRemoteResult(null);
                  setLookupError(null);
                }
              }}
              placeholder="Lakk. National ID galchi (Fkn: ET-104201)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !lookupNid.trim()}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            {searching ? 'Barbaadaa jira...' : 'National ID dhaan Barbaadi'}
          </button>
          {remoteResult && (
            <button
              type="button"
              onClick={() =>
                exportStudentStoryExcel(
                  remoteResult.student.fullName,
                  remoteResult.student.nationalId,
                  activeStories,
                  settings
                )
              }
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel Download</span>
            </button>
          )}
        </form>

        {lookupError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {lookupError}
          </div>
        )}

        {remoteResult && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-display text-base font-bold text-slate-900">
                  {remoteResult.student.fullName}
                </div>
                <div className="text-xs text-slate-500">
                  National ID: <strong className="font-mono-nums text-slate-800">{remoteResult.student.nationalId}</strong> · {remoteResult.student.schoolName} · {remoteResult.student.academicYear}
                </div>
              </div>
              <div className="text-xs font-semibold text-emerald-700">
                Seenaa galmaa&apos;e: {activeStories.length}
              </div>
            </div>
            {activeStories.length === 0 && (
              <div className="p-3 bg-white border border-emerald-200 rounded-lg text-xs text-emerald-900">
                <strong>Seenaa Gaarii (Default):</strong> Barataa kana irratti seenaan badaa tokkoyyuu hin caqafamne. Barataan kun naamusa gaarii fi amala qulqulluun barnoota isaa hordofaa tureera.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Staff Add Student Story Form */}
        {canWrite && onAddStory && (
          <form
            onSubmit={handleCreate}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start"
          >
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Seenaa Barataa Online Galmeessi
              </h3>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Erga save ta&apos;ee booda hayyama Bulchaa (Admin) malee haqamuu hin danda&apos;u.</span>
              </p>
            </div>

            {students.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Barataa Filadhu (ykn National ID harkaan galchi)
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.nationalId})
                    </option>
                  ))}
                  <option value="">-- National ID &amp; Maqaa Harkaan Galchi --</option>
                </select>
              </div>
            )}

            {(!selectedStudentId || students.length === 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">National ID *</label>
                  <input
                    type="text"
                    value={manualNid}
                    onChange={(e) => setManualNid(e.target.value)}
                    placeholder="ET-104201"
                    className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Maqaa Barataa *</label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Maqaa Guutuu"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gosa Seenaa *</label>
                <select
                  value={storyType}
                  onChange={(e) => setStoryType(e.target.value as 'good' | 'bad')}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="good">Seenaa Gaarii (Good Story)</option>
                  <option value="bad">Seenaa Badaa (Disciplinary Notice)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Guyyaa</label>
                <input
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mata Duree Seenaa *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={storyType === 'good' ? 'Fkn: Qabxii Ol\'aanaa fi Naamusa Gaarii' : 'Fkn: Seera Mana Barumsaa Cabsuu'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ibsa Guutuu *
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Waan barataan kun hojjete haqaa fi dhugaan barreessi (Certificate jalattis ni ba'a)..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitting ? 'Olkaa\'aa jira...' : 'Seenaa Online Save Godhi'}</span>
            </button>
          </form>
        )}

        {/* Saved Stories List */}
        <div
          className={`${canWrite && onAddStory ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-xl p-6 space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <BookOpenCheck className="w-4 h-4 text-emerald-700" />
              <span>Tarree Seenaa Barattootaa ({activeStories.length})</span>
            </h3>
            <span className="text-xs text-slate-500">
              {isAdmin ? 'Admin: Haquuf aangoo qabda' : 'Bulchaan qofaatu haquu danda\'a'}
            </span>
          </div>

          {activeStories.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Seenaan galmaa&apos;e hin jiru. National ID galchiitii barbaadi yookaan seenaa haaraa galmeessi.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeStories.map((st) => (
                <div key={st.id} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-bold ${st.type === 'good' ? 'text-emerald-700' : 'text-red-600'}`}>
                          {st.type === 'good' ? 'Seenaa Gaarii' : 'Seenaa Badaa / Hubachiisa'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-semibold text-slate-900">{st.studentName}</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono-nums text-slate-600">{st.nationalId}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-1">{st.title}</div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-nums">{st.incidentDate}</span>
                      {isAdmin && onDeleteStory && (
                        <button
                          type="button"
                          onClick={() => void onDeleteStory(st.id)}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Admin qofaatu haquu danda'a"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{st.description}</p>
                  <div className="text-xs text-slate-400">
                    Kan galmeesse: {st.authorName} · Bara: {st.academicYear}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
