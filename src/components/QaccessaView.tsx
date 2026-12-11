import React, { useEffect, useMemo, useState } from 'react';
import { Download, Filter, Lock, Save, Search } from 'lucide-react';
import { exportQaccessaExcel, getQaccessaMetricValue } from '../utils/excelExport';
import {
  getDefaultQaccessaConfig,
  SERVICE_FEES,
  type AppSettings,
  type ComputedStudent,
  type PaymentServiceKey,
  type QaccessaConfig,
} from '../types';

interface QaccessaViewProps {
  students: ComputedStudent[];
  settings: AppSettings;
  isAdmin: boolean;
  activeServices: PaymentServiceKey[];
  onGoToBankTab: () => void;
  onSaveQaccessaConfig: (cfg: QaccessaConfig) => Promise<void>;
}

const BASIS_OPTIONS: Array<{ value: QaccessaConfig['basis']; label: string }> = [
  { value: 'effective', label: 'Effective Average (Gradebook + Subjects/Semesters)' },
  { value: 'gradebook_pct', label: 'Qabxii Barataa (% Percentage)' },
  { value: 'gradebook_total', label: 'Qabxii Barataa (Ida\'ama Waliigalaa)' },
  { value: 'sem1', label: 'Semester 1ffaa (100%)' },
  { value: 'sem2', label: 'Semester 2ffaa (100%)' },
  { value: 'combined', label: 'Transfer Sheet Average (Sem 1 + Sem 2 / 2)' },
];

export const QaccessaView: React.FC<QaccessaViewProps> = ({
  students,
  settings,
  isAdmin,
  activeServices,
  onGoToBankTab,
  onSaveQaccessaConfig,
}) => {
  const requiresPayment = !isAdmin && Boolean(settings.paymentConfig?.requirePaymentForUsers);
  const editFeeMissing = requiresPayment && !activeServices.includes('edit_access');

  const [cfg, setCfg] = useState<QaccessaConfig>(() => ({
    ...getDefaultQaccessaConfig(),
    ...(settings.qaccessaConfig || {}),
  }));
  const [queryMode, setQueryMode] = useState<'all' | 'pass' | 'fail' | 'range'>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | 'M' | 'F'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCfg({
      ...getDefaultQaccessaConfig(),
      ...(settings.qaccessaConfig || {}),
    });
  }, [settings.qaccessaConfig]);

  const basisLabel =
    BASIS_OPTIONS.find((b) => b.value === cfg.basis)?.label || 'Effective Average';

  const summary = useMemo(() => {
    const metricOf = (s: ComputedStudent) => getQaccessaMetricValue(s, cfg.basis);
    const rangeLow = Math.min(cfg.rangeMin, cfg.rangeMax);
    const rangeHigh = Math.max(cfg.rangeMin, cfg.rangeMax);

    const passList = students.filter((s) => metricOf(s) >= cfg.passMark);
    const belowList = students.filter((s) => metricOf(s) < cfg.passMark);
    const rangeList = students.filter((s) => {
      const v = metricOf(s);
      return v >= rangeLow && v <= rangeHigh;
    });

    const males = students.filter((s) => (s.gender || 'M') === 'M');
    const females = students.filter((s) => s.gender === 'F');

    const avgOf = (list: ComputedStudent[]) =>
      list.length > 0
        ? Math.round((list.reduce((sum, s) => sum + metricOf(s), 0) / list.length) * 10) / 10
        : 0;
    const pctOf = (part: number, total: number) =>
      total > 0 ? Math.round((part / total) * 1000) / 10 : 0;

    return {
      total: students.length,
      maleTotal: males.length,
      femaleTotal: females.length,
      maleAvg: avgOf(males),
      femaleAvg: avgOf(females),
      passTotal: passList.length,
      passRate: pctOf(passList.length, students.length),
      passMale: passList.filter((s) => (s.gender || 'M') === 'M').length,
      passFemale: passList.filter((s) => s.gender === 'F').length,
      belowTotal: belowList.length,
      belowRate: pctOf(belowList.length, students.length),
      belowMale: belowList.filter((s) => (s.gender || 'M') === 'M').length,
      belowFemale: belowList.filter((s) => s.gender === 'F').length,
      rangeTotal: rangeList.length,
      rangeMale: rangeList.filter((s) => (s.gender || 'M') === 'M').length,
      rangeFemale: rangeList.filter((s) => s.gender === 'F').length,
      rangeLow,
      rangeHigh,
    };
  }, [students, cfg]);

  const filteredStudents = useMemo(() => {
    const metricOf = (s: ComputedStudent) => getQaccessaMetricValue(s, cfg.basis);
    const rangeLow = Math.min(cfg.rangeMin, cfg.rangeMax);
    const rangeHigh = Math.max(cfg.rangeMin, cfg.rangeMax);

    return [...students]
      .filter((s) => {
        const val = metricOf(s);
        if (queryMode === 'pass' && val < cfg.passMark) return false;
        if (queryMode === 'fail' && val >= cfg.passMark) return false;
        if (queryMode === 'range' && (val < rangeLow || val > rangeHigh)) return false;
        if (genderFilter !== 'all' && (s.gender || 'M') !== genderFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            s.fullName.toLowerCase().includes(q) ||
            s.nationalId.toLowerCase().includes(q) ||
            s.studentCode.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => metricOf(b) - metricOf(a) || a.fullName.localeCompare(b.fullName));
  }, [students, cfg, queryMode, genderFilter, searchQuery]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveQaccessaConfig(cfg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header + Save & Download Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Qaccessa — Xiinxala Qabxii Darbiinsaa (Dhiira &amp; Dhalaa)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Barataan meeqa qabxii darbiinsaa (fkn: 50 ol), meeqa gadi (50 gadi), yookaan gidduu barbaadde akka fide edit gochuun gaafadhu, Save godhi, Exceliin Download godhadhu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving || editFeeMissing}
              onClick={handleSave}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Olkaa\'aa jira...' : 'Save Qaccessa (Olkaa\'i)'}</span>
            </button>
            <button
              type="button"
              disabled={students.length === 0}
              onClick={() => exportQaccessaExcel(students, cfg, settings, basisLabel)}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Excel (Qaccessa)</span>
            </button>
          </div>
        </div>

        {editFeeMissing && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Daangaa Qaccessa Save gochuuf kaffaltiin Edit ({SERVICE_FEES.edit_access.amountEtb} ETB) barbaachisa.
              </span>
            </div>
            <button
              type="button"
              onClick={onGoToBankTab}
              className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-md cursor-pointer"
            >
              200 ETB Kaffali →
            </button>
          </div>
        )}

        {/* Editable Threshold & Custom Range Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-slate-100 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bu&apos;uura Qabxii (Score Source)
            </label>
            <select
              value={cfg.basis}
              onChange={(e) =>
                setCfg({ ...cfg, basis: e.target.value as QaccessaConfig['basis'] })
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {BASIS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Qabxii Darbiinsaa (Pass ≥)
            </label>
            <input
              type="number"
              step="0.5"
              value={cfg.passMark}
              onChange={(e) => setCfg({ ...cfg, passMark: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-xs font-mono-nums font-bold border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Gaaffii Gadii (Min ≥)
            </label>
            <input
              type="number"
              step="0.5"
              value={cfg.rangeMin}
              onChange={(e) => setCfg({ ...cfg, rangeMin: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Gaaffii Olaanaa (Max ≤)
            </label>
            <input
              type="number"
              step="0.5"
              value={cfg.rangeMax}
              onChange={(e) => setCfg({ ...cfg, rangeMax: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg bg-white"
            />
          </div>

          <div className="md:col-span-2 flex gap-1.5">
            {[50, 60, 75].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCfg({ ...cfg, passMark: preset, rangeMin: preset, rangeMax: 100 })}
                className={`flex-1 py-2 text-xs font-mono-nums font-semibold rounded-lg border cursor-pointer ${
                  cfg.passMark === preset
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Summary KPI Cards Always Split by Dhiira (M) & Dhalaa (F) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            Darban ({cfg.passMark} fi {cfg.passMark} ol)
          </div>
          <div className="font-mono-nums text-2xl font-bold text-emerald-700 mt-1">
            {summary.passTotal}{' '}
            <span className="text-xs font-normal text-slate-500">
              / {summary.total} ({summary.passRate}%)
            </span>
          </div>
          <div className="text-xs font-mono-nums text-slate-600 mt-1">
            Dhiira (M): {summary.passMale} · Dhalaa (F): {summary.passFemale}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            Gadi Kan Fidan (&lt; {cfg.passMark})
          </div>
          <div className="font-mono-nums text-2xl font-bold text-red-600 mt-1">
            {summary.belowTotal}{' '}
            <span className="text-xs font-normal text-slate-500">
              / {summary.total} ({summary.belowRate}%)
            </span>
          </div>
          <div className="text-xs font-mono-nums text-slate-600 mt-1">
            Dhiira (M): {summary.belowMale} · Dhalaa (F): {summary.belowFemale}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">
            Gaaffii Fedhaa ({summary.rangeLow} – {summary.rangeHigh})
          </div>
          <div className="font-mono-nums text-2xl font-bold text-sky-700 mt-1">
            {summary.rangeTotal}{' '}
            <span className="text-xs font-normal text-slate-500">barattoota</span>
          </div>
          <div className="text-xs font-mono-nums text-slate-600 mt-1">
            Dhiira (M): {summary.rangeMale} · Dhalaa (F): {summary.rangeFemale}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Giddugaleessa Saalaa (M vs F Avg)</div>
          <div className="font-mono-nums text-2xl font-bold text-slate-900 mt-1">
            {summary.maleAvg}{' '}
            <span className="text-sm font-normal text-slate-400">vs</span>{' '}
            <span className="text-emerald-700">{summary.femaleAvg}</span>
          </div>
          <div className="text-xs font-mono-nums text-slate-600 mt-1">
            Dhiira ({summary.maleTotal}) · Dhalaa ({summary.femaleTotal})
          </div>
        </div>
      </div>

      {/* Interactive Query Filter Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Gaaffii:</span>
          </div>
          {[
            { id: 'all', label: `Hunduma (${summary.total})` },
            { id: 'pass', label: `${cfg.passMark} ol (${summary.passTotal})` },
            { id: 'fail', label: `${cfg.passMark} gadi (${summary.belowTotal})` },
            { id: 'range', label: `${summary.rangeLow}–${summary.rangeHigh} (${summary.rangeTotal})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQueryMode(tab.id as typeof queryMode)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                queryMode === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            {[
              { id: 'all', label: 'M & F' },
              { id: 'M', label: `Dhiira (${summary.maleTotal})` },
              { id: 'F', label: `Dhalaa (${summary.femaleTotal})` },
            ].map((gTab) => (
              <button
                key={gTab.id}
                type="button"
                onClick={() => setGenderFilter(gTab.id as typeof genderFilter)}
                className={`px-2.5 py-1 font-medium rounded-md cursor-pointer ${
                  genderFilter === gTab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {gTab.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Maqaa / National ID..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-48"
            />
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Barataan ulaagaa filatame keessatti argamu hin jiru.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Lakk.</th>
                  <th className="py-3 px-4">National ID</th>
                  <th className="py-3 px-4">Maqaa Barataa</th>
                  <th className="py-3 px-3">Saala (M/F)</th>
                  <th className="py-3 px-3 text-right">Gradebook</th>
                  <th className="py-3 px-3 text-right">Sem 1</th>
                  <th className="py-3 px-3 text-right">Sem 2</th>
                  <th className="py-3 px-3 text-right">Effective Avg</th>
                  <th className="py-3 px-3 text-right">Qabxii Qaccessa</th>
                  <th className="py-3 px-4">Haala Darbiinsaa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((s, idx) => {
                  const val = getQaccessaMetricValue(s, cfg.basis);
                  const passed = val >= cfg.passMark;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono-nums text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-mono-nums text-slate-700">{s.nationalId}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {s.fullName}
                      </td>
                      <td className="py-2.5 px-3 font-mono-nums text-slate-700 whitespace-nowrap">
                        {s.gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-slate-700">
                        {s.total} ({s.percentage}%)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-slate-700">
                        {s.sem1.total100}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-nums text-slate-700">
                        {s.sem2.total100}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-nums font-semibold text-slate-900">
                        {s.effectiveAverage100}%
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-nums font-bold ${
                          passed ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {val}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap font-semibold">
                        <span className={passed ? 'text-emerald-700' : 'text-red-600'}>
                          {passed ? `Darbeera (≥ ${cfg.passMark})` : `Gadi (< ${cfg.passMark})`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
