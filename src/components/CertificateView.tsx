import React, { useMemo, useState } from 'react';
import { Printer, Award, Download, Plus, Save, Lock } from 'lucide-react';
import {
  DEFAULT_FINFINNEE_CURRICULUM,
  getSubjectDisplayName,
  type GradeStreamKey,
} from '../utils/curriculum';
import { exportSingleStudentScoreExcel } from '../utils/excelExport';
import {
  getLetterGrade,
  isSem1EditLocked,
  isSem2EditLocked,
  type AppSettings,
  type AttendanceRecord,
  type ComputedStudent,
  type ConductGrade,
  type StudentGender,
  type StudentStory,
} from '../types';

interface CertificateViewProps {
  student: ComputedStudent;
  settings: AppSettings;
  attendance: AttendanceRecord[];
  stories?: StudentStory[];
  lang: string;
  totalStudents: number;
  editable?: boolean;
  isAdmin?: boolean;
  onUpdateSubjectScore?: (studentId: string, subjectId: string, value: number) => void;
  onUpdateConduct?: (studentId: string, conduct: string) => void;
  onSaveRosterPatch?: (
    studentId: string,
    patch: {
      gender?: StudentGender;
      conductSem1?: ConductGrade | '';
      conductSem2?: ConductGrade | '';
      absencesSem1?: number;
      absencesSem2?: number;
      rosterNotes?: string[];
    }
  ) => Promise<void>;
}

export const CertificateView: React.FC<CertificateViewProps> = ({
  student,
  settings,
  attendance,
  stories = [],
  lang,
  totalStudents,
  editable = false,
  isAdmin = false,
  onUpdateSubjectScore,
  onUpdateConduct,
  onSaveRosterPatch,
}) => {
  const [newAddedNote, setNewAddedNote] = useState('');
  const [savingCert, setSavingCert] = useState(false);

  const streamKey: GradeStreamKey = student.stream || settings.activeStream || 'grade10';
  const streamDef = DEFAULT_FINFINNEE_CURRICULUM[streamKey];
  const subjects = settings.subjectsByStream?.[streamKey] || streamDef.subjects;

  const sem1Locked = isSem1EditLocked(settings, isAdmin);
  const sem2Locked = isSem2EditLocked(settings, isAdmin);

  const streamLabel =
    lang === 'en'
      ? streamDef.labelEn
      : lang === 'am'
        ? streamDef.labelAm
        : streamDef.labelOm;

  const studentAttendance = useMemo(
    () => attendance.filter((a) => a.studentId === student.id),
    [attendance, student.id]
  );

  const attendedDays = studentAttendance.filter((a) => a.status !== 'absent').length;
  const attAbsentDays = studentAttendance.filter((a) => a.status === 'absent').length;
  const attendancePct =
    studentAttendance.length > 0
      ? Math.round((attendedDays / studentAttendance.length) * 100)
      : 100;

  const absSem1 = student.absencesSem1 ?? 0;
  const absSem2 = student.absencesSem2 ?? 0;
  const totalDaysAbsent = absSem1 + absSem2 || attAbsentDays;

  const subjectStats = useMemo(() => {
    const scoresMap = student.subjectScores || {};
    let sum = 0;
    let maxSum = 0;
    const rows = subjects.map((sub, idx) => {
      const val = Number(scoresMap[sub.id]) || 0;
      const max = Number(sub.maxScore) || 100;
      const pct = max > 0 ? Math.round((val / max) * 1000) / 10 : 0;
      const grade = getLetterGrade(pct);
      sum += val;
      maxSum += max;
      const remark =
        pct >= 85
          ? 'Baay\'ee Ol\'aanaa / Distinction'
          : pct >= 70
            ? 'Baay\'ee Gaarii / Very Good'
            : pct >= 50
              ? 'Darbeera / Pass'
              : 'Xiyyeeffannoo Barbaada / Support';
      return {
        index: idx + 1,
        subject: sub,
        name: getSubjectDisplayName(sub, lang),
        score: val,
        maxScore: max,
        pct,
        grade,
        remark,
      };
    });
    const avgPct = maxSum > 0 ? Math.round((sum / maxSum) * 1000) / 10 : 0;
    const avgPerSubject = subjects.length > 0 ? Math.round((sum / subjects.length) * 10) / 10 : 0;
    return {
      rows,
      sum: Math.round(sum * 100) / 100,
      maxSum,
      avgPct,
      avgPerSubject,
      overallGrade: getLetterGrade(avgPct),
      promoted: avgPct >= 50 || (student.subjectTotal === 0 && student.isMidPlus),
    };
  }, [subjects, student.subjectScores, student.subjectTotal, student.isMidPlus, lang]);

  const issueDate = settings.reportDate?.trim() || new Date().toISOString().slice(0, 10);
  const teacherDisplay = settings.teacherName?.trim() || 'Barsiisaa / Homeroom Teacher';
  const serialNumber = `FIN-${settings.academicYear.replace(/[^0-9]/g, '').slice(0, 4) || '2026'}-${student.studentCode}`;
  const genderLabel = student.gender === 'F' ? 'Dhalaa (Female · F)' : 'Dhiira (Male · M)';
  const rosterNotes = student.rosterNotes || [];

  const handleSaveSnapshot = async () => {
    if (!onSaveRosterPatch) return;
    setSavingCert(true);
    try {
      await onSaveRosterPatch(student.id, {
        gender: student.gender || 'M',
        conductSem1: student.conductSem1 || 'A',
        conductSem2: student.conductSem2 || '',
        absencesSem1: absSem1,
        absencesSem2: absSem2,
        rosterNotes,
      });
    } finally {
      setSavingCert(false);
    }
  };

  const handleAddCertNote = async () => {
    const trimmed = newAddedNote.trim();
    if (!trimmed || !onSaveRosterPatch) return;
    setNewAddedNote('');
    await onSaveRosterPatch(student.id, {
      rosterNotes: [...rosterNotes, trimmed],
    });
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Award className="w-4 h-4 text-emerald-700" />
          <span>The end Certificate — Magaalaa Finfinnee ({student.fullName})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable && onSaveRosterPatch && (
            <button
              type="button"
              disabled={savingCert}
              onClick={handleSaveSnapshot}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingCert ? 'Olkaa\'aa jira...' : 'Save Certificate (Olkaa\'i)'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => exportSingleStudentScoreExcel(student, settings, lang)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Qabxii Download (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Certificate Maxxansi / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Official Finfinnee Certificate Sheet */}
      <div className="print-only-sheet bg-white border-2 border-slate-800 rounded-xl p-8 lg:p-10 space-y-6 text-slate-900">
        {/* Official Addis Ababa / Finfinnee Header */}
        <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold tracking-wide text-emerald-800">
              BIIROO BARNOOTAA BULCHIINSA MAGAALAA FINFINNEE · WINNER COUNTRY
            </div>
            <div className="text-xs font-semibold text-slate-700">
              Addis Ababa City Administration Education Bureau · Official Student Transcript &amp; The end Certificate
            </div>
            <div className="text-xs text-slate-500">
              በአዲስ አበባ ከተማ አስተዳደር ትምህርት ቢሮ · የተማሪ የውጤት ማረጋገጫ ሰርተፍኬት
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 pt-1">
              {settings.schoolName}
            </h2>
            <div className="text-sm font-medium text-slate-700">
              {streamLabel} · {settings.subjectName} · Bara Barnootaa: {settings.academicYear}
            </div>
            <div className="text-xs text-slate-600">
              Maqaa Barsiisaa / Homeroom Teacher: <strong className="text-slate-900">{teacherDisplay}</strong>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs space-y-1 font-mono-nums">
            <div className="font-bold text-slate-900">Lakk. Certificate: {serialNumber}</div>
            <div className="text-slate-600">Guyyaa Kenname: {issueDate}</div>
            <div className="text-emerald-800 font-bold">STANDARD: FINFINNEE (ADDIS ABABA)</div>
          </div>
        </div>

        {/* Complete Student Identification Grid including Gender & Absences */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs">
          <div>
            <div className="text-slate-500">Maqaa Guutuu / Full Name</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{student.fullName}</div>
          </div>
          <div>
            <div className="text-slate-500">Saala / Gender (M/F)</div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{genderLabel}</div>
          </div>
          <div>
            <div className="text-slate-500">National ID</div>
            <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
              {student.nationalId}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Koodii Barataa</div>
            <div className="font-mono-nums text-sm font-semibold text-slate-900 mt-0.5">
              {student.studentCode}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Hirmaannaa / Days Absent</div>
            <div className="font-mono-nums text-sm font-semibold text-slate-900 mt-0.5">
              {attendancePct}% · Hafuu: {totalDaysAbsent} guyyoota
            </div>
          </div>
        </div>

        {/* Complete Subject-by-Subject Score Table */}
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 mb-3">
            Tarree Qabxii Gosoota Barnootaa Hundaa (Complete Finfinnee Subject Results)
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Lakk.</th>
                  <th className="py-2.5 px-4">Gosa Barnootaa / Subject</th>
                  <th className="py-2.5 px-3 text-right">Qabxii Argame</th>
                  <th className="py-2.5 px-3 text-right">Qabxii Ol&apos;aanaa</th>
                  <th className="py-2.5 px-3 text-right">%</th>
                  <th className="py-2.5 px-3 text-center">Sadarkaa</th>
                  <th className="py-2.5 px-4">Ibsa / Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {subjectStats.rows.map((row) => (
                  <tr key={row.subject.id}>
                    <td className="py-2 px-3 font-mono-nums text-slate-500">{row.index}</td>
                    <td className="py-2 px-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-2 px-3 text-right font-mono-nums font-bold text-slate-900">
                      {editable && onUpdateSubjectScore ? (
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={row.score}
                          onChange={(e) =>
                            onUpdateSubjectScore(
                              student.id,
                              row.subject.id,
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="no-print w-20 px-2 py-1 text-right font-mono-nums text-xs border border-slate-300 rounded bg-white"
                        />
                      ) : (
                        row.score
                      )}
                      {editable && <span className="hidden print:inline">{row.score}</span>}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-nums text-slate-500">
                      {row.maxScore}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-nums text-slate-700">
                      {row.pct}%
                    </td>
                    <td className="py-2 px-3 text-center font-mono-nums font-semibold text-slate-900">
                      {row.grade}
                    </td>
                    <td className="py-2 px-4 text-slate-600">{row.remark}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                  <td className="py-2.5 px-3" colSpan={2}>
                    Ida&apos;ama Waliigalaa Gosoota Barnootaa / Grand Total
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-nums">{subjectStats.sum}</td>
                  <td className="py-2.5 px-3 text-right font-mono-nums">{subjectStats.maxSum}</td>
                  <td className="py-2.5 px-3 text-right font-mono-nums">{subjectStats.avgPct}%</td>
                  <td className="py-2.5 px-3 text-center font-mono-nums">
                    {subjectStats.overallGrade}
                  </td>
                  <td className="py-2.5 px-4">
                    Giddugaleessa: {subjectStats.avgPerSubject} / barnoota
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Continuous Assessment / Active Subject Summary */}
        <div className="p-4 border border-slate-200 rounded-lg space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            Qabxii Dabalataa ({settings.subjectName}): {student.total} / {student.maxTotal} ({student.percentage}%) · {student.categoryLabel}
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            {settings.columns.map((col) => (
              <span key={col.id} className="font-mono-nums">
                {col.name}: <strong>{student.scores[col.id] ?? 0}</strong>/{col.maxScore}
              </span>
            ))}
          </div>
        </div>

        {/* Semester 1, Semester 2 & Transfer Average Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 border border-slate-200 rounded-lg text-xs">
          <div>
            <div className="text-slate-500">Semester 1 (60% + 40%)</div>
            <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
              {student.sem1.total60} + {student.sem1.final40} = {student.sem1.total100}%
            </div>
          </div>
          <div>
            <div className="text-slate-500">Semester 2 (60% + 40%)</div>
            <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
              {student.sem2.total60} + {student.sem2.final40} = {student.sem2.total100}%
            </div>
          </div>
          <div>
            <div className="text-slate-500">Giddugaleessa (Average 100%)</div>
            <div className="font-mono-nums text-sm font-bold text-emerald-700 mt-0.5">
              {student.combinedAverage100}%
            </div>
          </div>
          <div>
            <div className="text-slate-500">Sadarkaa Kutaa / Class Rank</div>
            <div className="font-mono-nums text-sm font-bold text-slate-900 mt-0.5">
              #{student.rank} / {totalStudents}
            </div>
          </div>
        </div>

        {/* Conduct (A, B, C, D), Days Absent (Hafuu), & Promotion Decision */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 border border-slate-200 rounded-lg text-xs">
          <div>
            <div className="text-slate-500 flex items-center gap-1">
              <span>Amala Sem 1 (Conduct A–D)</span>
              {sem1Locked && <Lock className="w-3 h-3 text-red-600" />}
            </div>
            <div className="mt-1">
              {editable && onSaveRosterPatch ? (
                <select
                  disabled={sem1Locked}
                  value={student.conductSem1 || 'A'}
                  onChange={(e) =>
                    void onSaveRosterPatch(student.id, {
                      conductSem1: e.target.value as ConductGrade,
                    })
                  }
                  className="no-print px-2.5 py-1 border border-slate-300 rounded font-mono-nums font-bold bg-white disabled:bg-slate-100"
                >
                  <option value="A">A — Excellent</option>
                  <option value="B">B — Very Good</option>
                  <option value="C">C — Satisfactory</option>
                  <option value="D">D — Needs Improvement</option>
                </select>
              ) : null}
              <span className={editable ? 'hidden print:inline font-mono-nums font-bold' : 'font-mono-nums font-bold text-sm'}>
                {student.conductSem1 || 'A'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-slate-500 flex items-center gap-1">
              <span>Amala Sem 2 (Conduct A–D)</span>
              {sem2Locked && <Lock className="w-3 h-3 text-red-600" />}
            </div>
            <div className="mt-1">
              {editable && onSaveRosterPatch ? (
                <select
                  disabled={sem2Locked}
                  value={student.conductSem2 || ''}
                  onChange={(e) =>
                    void onSaveRosterPatch(student.id, {
                      conductSem2: e.target.value as ConductGrade | '',
                    })
                  }
                  className="no-print px-2.5 py-1 border border-slate-300 rounded font-mono-nums font-bold bg-white disabled:bg-slate-100"
                >
                  <option value="">- (Hin Guutamne)</option>
                  <option value="A">A — Excellent</option>
                  <option value="B">B — Very Good</option>
                  <option value="C">C — Satisfactory</option>
                  <option value="D">D — Needs Improvement</option>
                </select>
              ) : null}
              <span className={editable ? 'hidden print:inline font-mono-nums font-bold' : 'font-mono-nums font-bold text-sm'}>
                {student.conductSem2 || '-'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-slate-500">Hafuu / Days Absent</div>
            <div className="font-mono-nums font-bold text-slate-900 mt-1">
              Sem 1: {absSem1} · Sem 2: {absSem2} (Total: {totalDaysAbsent})
            </div>
            {editable && onUpdateConduct && (
              <input
                type="text"
                value={student.conduct || "Baay'ee Gaarii / Very Good"}
                onChange={(e) => onUpdateConduct(student.id, e.target.value)}
                placeholder="Ibsa amala waliigalaa"
                className="no-print mt-1 w-full px-2 py-1 text-xs border border-slate-200 rounded"
              />
            )}
          </div>

          <div>
            <div className="text-slate-500">Murtoo Xumuraa / Final Decision</div>
            <div
              className={`text-sm font-bold mt-1 ${
                subjectStats.promoted ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {subjectStats.promoted
                ? 'Kutaa Itti Aanutti Darbeera (Promoted)'
                : 'Xiyyeeffannoo Barbaada (Needs Support)'}
            </div>
          </div>
        </div>

        {/* Added Roster Notes & Admin Custom Info (Dabalata) */}
        <div className="p-4 border border-slate-200 rounded-lg space-y-2 text-xs">
          <div className="font-display text-sm font-bold text-slate-900">
            Dabalata Rostera fi Certificate (Added Notes &amp; Custom Info)
          </div>
          {(student.section || student.guardianPhone || student.note) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700 pb-1">
              {student.section && (
                <span>
                  <strong>Kutaa Xiqqaa (Section):</strong> {student.section}
                </span>
              )}
              {student.guardianPhone && (
                <span>
                  <strong>Bilbila Maatii:</strong> {student.guardianPhone}
                </span>
              )}
              {student.note && (
                <span>
                  <strong>Yaada:</strong> {student.note}
                </span>
              )}
            </div>
          )}
          {(student.customInfo || []).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pb-1">
              {(student.customInfo || []).map((ci) => (
                <div key={ci.id} className="bg-slate-50 px-2.5 py-1 rounded border border-slate-200 text-slate-800">
                  <strong>{ci.label}:</strong> {ci.value}
                </div>
              ))}
            </div>
          )}
          {rosterNotes.length === 0 && (student.customInfo || []).length === 0 ? (
            <p className="text-slate-500">Yaadni dabalataa ammaaf hin galmoofne.</p>
          ) : (
            rosterNotes.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 text-slate-800">
                {rosterNotes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            )
          )}
          {editable && onSaveRosterPatch && (
            <div className="no-print flex gap-2 pt-2">
              <input
                type="text"
                value={newAddedNote}
                onChange={(e) => setNewAddedNote(e.target.value)}
                placeholder="Waan dabalataa (Add) barreessi..."
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                disabled={!newAddedNote.trim()}
                onClick={handleAddCertNote}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          )}
        </div>

        {/* Hubachiisa: Certificate Good/Bad Story Notice */}
        {(() => {
          const goodStories = stories.filter((st) => st.type === 'good');
          const badStories = stories.filter((st) => st.type === 'bad');
          const hasAnyStory = goodStories.length > 0 || badStories.length > 0;
          return (
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50/70 space-y-2.5 text-xs">
              <div className="font-display text-sm font-bold text-slate-900">
                Hubachiisa Seenaa fi Naamusa Barataa (Official Certificate Notice)
              </div>
              {!hasAnyStory ? (
                <p className="text-slate-700 leading-relaxed">
                  <strong>Seenaa Gaarii / Commendation:</strong> Barataan kun yeroo barnoota isaa keessatti naamusa gaarii, kabaja barsiisotaa fi hirmaannaa qulqulluu agarsiisuun barnoota isaa sirriitti hordofeera. Seenaan badaa tokkoyyuu hin galmoofne; kanaafuu barataa gaarii fi amala qabeessa ta&apos;uun isaa mirkanaa&apos;eera.
                </p>
              ) : (
                <div className="space-y-2">
                  {goodStories.map((st) => (
                    <div key={st.id} className="text-emerald-900 leading-relaxed">
                      <strong>Seenaa Gaarii ({st.incidentDate}) — {st.title}:</strong> {st.description}{' '}
                      <span className="text-slate-600">(Galmeesse: {st.authorName})</span>
                    </div>
                  ))}
                  {badStories.map((st) => (
                    <div key={st.id} className="text-red-800 leading-relaxed">
                      <strong>Hubachiisa Seenaa Badaa ({st.incidentDate}) — {st.title}:</strong> {st.description}{' '}
                      <span className="text-slate-600">(Galmeesse: {st.authorName})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Official Sign-Off & Stamp Protocol */}
        <div className="pt-6 grid grid-cols-3 gap-6 text-xs text-slate-700 border-t border-slate-200">
          <div className="space-y-6">
            <div className="font-semibold">Barsiisaa: {teacherDisplay}</div>
            <div className="border-b border-slate-400 pt-4"></div>
            <div className="text-slate-500">Mallattoo fi Guyyaa ({issueDate})</div>
          </div>
          <div className="space-y-6">
            <div className="font-semibold">Daayirektara / School Director</div>
            <div className="border-b border-slate-400 pt-4"></div>
            <div className="text-slate-500">Mallattoo fi Guyyaa</div>
          </div>
          <div className="border border-dashed border-slate-300 rounded-lg p-3 flex flex-col items-center justify-center text-center text-slate-500">
            <span className="font-semibold text-slate-700">Chaappaa Bulchiinsa Finfinnee</span>
            <span className="mt-1">Official Finfinnee School Seal · Winner Country</span>
          </div>
        </div>
      </div>
    </div>
  );
};

