import React, { useMemo, useState } from 'react';
import { Download, Lock, RefreshCw, CreditCard } from 'lucide-react';
import { exportTransferSheetExcel } from '../utils/excelExport';
import {
  SEMESTER_COMPONENTS,
  SERVICE_FEES,
  type AppSettings,
  type ComputedStudent,
  type PaymentServiceKey,
  type SemesterScores,
} from '../types';

interface TransferSheetViewProps {
  students: ComputedStudent[];
  settings: AppSettings;
  isAdmin: boolean;
  activeServices: PaymentServiceKey[];
  onGoToBankTab: () => void;
  onUpdateSemester: (
    studentId: string,
    semesterKey: 'semester1' | 'semester2',
    nextSem: SemesterScores
  ) => void;
}

type TransferSubTab = 'transfer' | 'sem1' | 'sem2';

export const TransferSheetView: React.FC<TransferSheetViewProps> = ({
  students,
  settings,
  isAdmin,
  activeServices,
  onGoToBankTab,
  onUpdateSemester,
}) => {
  const [subTab, setSubTab] = useState<TransferSubTab>('transfer');

  const paymentRequired = !isAdmin && settings.paymentConfig?.requirePaymentForUsers;
  const hasService = (key: PaymentServiceKey) => !paymentRequired || activeServices.includes(key);

  const canRoster = hasService('roster');
  const canAssessment = hasService('assessment');
  const canMed = hasService('med_exam');
  const canFinal = hasService('final_exam');

  const sortedStudents = useMemo(
    () =>
      [...students].sort(
        (a, b) => b.combinedAverage100 - a.combinedAverage100 || a.fullName.localeCompare(b.fullName)
      ),
    [students]
  );

  const handleComponentChange = (
    student: ComputedStudent,
    semKey: 'semester1' | 'semester2',
    compId: string,
    rawVal: string
  ) => {
    const val = rawVal === '' ? 0 : parseFloat(rawVal);
    if (Number.isNaN(val) || val < 0) return;
    const currentSem = student[semKey] || { components: {}, scale52To60: false };
    const nextSem: SemesterScores = {
      ...currentSem,
      components: {
        ...currentSem.components,
        [compId]: Math.round(val * 100) / 100,
      },
    };
    onUpdateSemester(student.id, semKey, nextSem);
  };

  const handleToggleScaleAll = (semKey: 'semester1' | 'semester2', enable: boolean) => {
    for (const s of students) {
      const currentSem = s[semKey] || { components: {}, scale52To60: false };
      onUpdateSemester(s.id, semKey, {
        ...currentSem,
        scale52To60: enable,
      });
    }
  };

  const isSemScaled = (semKey: 'semester1' | 'semester2') =>
    students.some((s) => Boolean(s[semKey]?.scale52To60));

  const missingFeeBadges = [
    !canAssessment ? `Assessment (${SERVICE_FEES.assessment.amountEtb} ETB)` : null,
    !canMed ? `Med Exam (${SERVICE_FEES.med_exam.amountEtb} ETB)` : null,
    !canFinal ? `Final Exam (${SERVICE_FEES.final_exam.amountEtb} ETB)` : null,
    !canRoster ? `Roster / Transfer Sheet (${SERVICE_FEES.roster.amountEtb} ETB)` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Transfer Sheet · Semester 1 &amp; Semester 2 (60% + 40% = 100%)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Class work 3%, Homework 3%, Group work 4%, Class activity 4%, Practical 5%, Assignment 5%, Project 4%, Field 4%, Med 20% = 60% · Final 40% · Total 100% · Average (Sem 1 + Sem 2).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={students.length === 0 || !canRoster}
            onClick={() => exportTransferSheetExcel(sortedStudents, settings)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Transfer Sheet Download (Excel)</span>
          </button>
        </div>
      </div>

      {missingFeeBadges.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <div className="font-semibold text-sm">
                Tajaajila kana guutummaatti banuuf Bank Account ykn TeleBirr irratti kaffaltii galchi
              </div>
              <div>
                Kan ammaaf cufamee jiru: {missingFeeBadges.join(' · ')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToBankTab}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Bank &amp; TeleBirr Irratti Kaffali</span>
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('transfer')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              subTab === 'transfer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Transfer Sheet (40% &amp; 60% = 100% + Avg)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sem1')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              subTab === 'sem1' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            First Semester (100%)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sem2')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              subTab === 'sem2' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Second Semester (100%)
          </button>
        </div>

        {(subTab === 'sem1' || subTab === 'sem2') && (
          <button
            type="button"
            onClick={() => {
              const key = subTab === 'sem1' ? 'semester1' : 'semester2';
              handleToggleScaleAll(key, !isSemScaled(key));
            }}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {isSemScaled(subTab === 'sem1' ? 'semester1' : 'semester2')
                ? 'Direct Sum Fayyadami'
                : '52 -> 60% Auto-Scale Godhi'}
            </span>
          </button>
        )}
      </div>

      {/* Sub-tab 1: Transfer Sheet */}
      {subTab === 'transfer' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {!canRoster ? (
            <div className="p-10 text-center space-y-3">
              <Lock className="w-7 h-7 text-amber-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">
                Roster / Transfer Sheet (Qarshii 100 ETB) Kaffaltii Barbaada
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Transfer sheet fi roster guutuu fayyadamuuf dura TeleBirr ykn Bank Account irratti Qarshii 100 galchi.
              </p>
              <button
                type="button"
                onClick={onGoToBankTab}
                className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Bank Account &amp; TeleBirr Bani
              </button>
            </div>
          ) : sortedStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Barattoonni hin galmoofne. Gabatee Qabxii keessatti maqaa barataa galchi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Lakk.</th>
                    <th className="py-3 px-4">National ID</th>
                    <th className="py-3 px-4">Maqaa Barataa</th>
                    <th className="py-3 px-3 text-right">Sem 1 (60%)</th>
                    <th className="py-3 px-3 text-right">Sem 1 (40%)</th>
                    <th className="py-3 px-3 text-right bg-emerald-50/60 text-emerald-900">Sem 1 (100%)</th>
                    <th className="py-3 px-3 text-right">Sem 2 (60%)</th>
                    <th className="py-3 px-3 text-right">Sem 2 (40%)</th>
                    <th className="py-3 px-3 text-right bg-sky-50/60 text-sky-900">Sem 2 (100%)</th>
                    <th className="py-3 px-4 text-right bg-slate-100 text-slate-900">Average (100%)</th>
                    <th className="py-3 px-4">Haala</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-mono-nums text-xs text-slate-600">{s.nationalId}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">{s.fullName}</td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-700">{s.sem1.total60}</td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-700">{s.sem1.final40}</td>
                      <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-emerald-800 bg-emerald-50/40">
                        {s.sem1.total100}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-700">{s.sem2.total60}</td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-xs text-slate-700">{s.sem2.final40}</td>
                      <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-sky-800 bg-sky-50/40">
                        {s.sem2.total100}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-nums font-bold text-slate-900 bg-slate-50">
                        {s.combinedAverage100}%
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span className={s.combinedAverage100 >= 50 ? 'text-emerald-700' : 'text-red-600'}>
                          {s.combinedAverage100 >= 50 ? 'Darbeera' : 'Xiyyeeffannoo'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 2 & 3: First Semester & Second Semester Detailed Breakdown */}
      {(subTab === 'sem1' || subTab === 'sem2') && (() => {
        const semComps =
          settings.semesterComponents && settings.semesterComponents.length > 0
            ? settings.semesterComponents
            : SEMESTER_COMPONENTS;
        const preFinalComps = semComps.filter((c) => c.group !== 'final');
        const finalComps = semComps.filter((c) => c.group === 'final');
        const preFinalMax = preFinalComps.reduce((sum, c) => sum + Number(c.maxScore || 0), 0);
        const finalMax = finalComps.reduce((sum, c) => sum + Number(c.maxScore || 0), 0);
        const grandMax = preFinalMax + finalMax;
        return (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-900">
              {subTab === 'sem1' ? `First Semester Breakdown (${grandMax}%)` : `Second Semester Breakdown (${grandMax}%)`}
            </div>
            <div className="text-xs text-slate-500">
              {semComps.map((c) => `${c.nameOm}`).join(' · ')} = Total {grandMax}%
            </div>
          </div>

          {sortedStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Barattoonni hin galmoofne.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-3 whitespace-nowrap">National ID</th>
                    <th className="py-3 px-3 whitespace-nowrap">Maqaa Barataa</th>
                    {preFinalComps.map((c) => (
                      <th key={c.id} className="py-3 px-2 text-right whitespace-nowrap">
                        {c.nameOm}
                      </th>
                    ))}
                    <th className="py-3 px-3 text-right whitespace-nowrap bg-amber-50/70 text-amber-900">
                      Total {preFinalMax}%
                    </th>
                    {finalComps.map((fc) => (
                      <th key={fc.id} className="py-3 px-2 text-right whitespace-nowrap">
                        {fc.nameOm}
                      </th>
                    ))}
                    <th className="py-3 px-3 text-right whitespace-nowrap bg-emerald-50 text-emerald-900">
                      Total {grandMax}%
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {sortedStudents.map((s) => {
                    const semKey = subTab === 'sem1' ? 'semester1' : 'semester2';
                    const comp = s[semKey]?.components || {};
                    const computed = subTab === 'sem1' ? s.sem1 : s.sem2;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono-nums text-slate-600 whitespace-nowrap">
                          {s.nationalId}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {s.fullName}
                        </td>
                        {preFinalComps.map((c) => {
                          const locked =
                            (c.group === 'ca' && !canAssessment) ||
                            (c.group === 'med' && !canMed);
                          return (
                            <td key={c.id} className="py-1.5 px-2 text-right">
                              {locked ? (
                                <span className="text-slate-400 font-mono-nums">Locked</span>
                              ) : (
                                <input
                                  type="number"
                                  min={0}
                                  step="0.5"
                                  value={comp[c.id] ?? 0}
                                  onChange={(e) =>
                                    handleComponentChange(s, semKey, c.id, e.target.value)
                                  }
                                  className="w-14 px-1.5 py-1 text-right font-mono-nums bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600"
                                />
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2 px-3 text-right font-mono-nums font-bold text-amber-900 bg-amber-50/40">
                          {computed.total60}
                        </td>
                        {finalComps.map((fc) => (
                          <td key={fc.id} className="py-1.5 px-2 text-right">
                            {!canFinal ? (
                              <span className="text-slate-400 font-mono-nums">Locked</span>
                            ) : (
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={comp[fc.id] ?? 0}
                                onChange={(e) =>
                                  handleComponentChange(s, semKey, fc.id, e.target.value)
                                }
                                className="w-16 px-1.5 py-1 text-right font-mono-nums bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-emerald-600"
                              />
                            )}
                          </td>
                        ))}
                        <td className="py-2 px-3 text-right font-mono-nums font-bold text-emerald-800 bg-emerald-50/40">
                          {computed.total100}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        );
      })()}
    </div>
  );
};
