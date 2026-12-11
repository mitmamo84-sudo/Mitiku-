import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import type { ConductGrade, ConductTraits } from '../types';
import { evaluateStudentConductRubric } from '../types';

interface ThoughtfulConductPanelProps {
  studentName: string;
  initialGrade?: ConductGrade | '';
  disabled?: boolean;
  onApply: (result: {
    grade: ConductGrade;
    shortConduct: string;
    thoughtfulRemark: string;
    percentage: number;
  }) => void;
}

const TRAIT_DEFS: Array<{
  key: keyof ConductTraits;
  labelOm: string;
  hintOm: string;
}> = [
  {
    key: 'respect',
    labelOm: 'Kabaja Barsiisaa & Hiriyaa',
    hintOm: 'Haasaa kabajaa fi wal-danda\'uu kutaa keessaa',
  },
  {
    key: 'punctuality',
    labelOm: 'Yeroo Eeguu & Argamuu',
    hintOm: 'Sa\'aatii barnootaa kabajuu fi kutaa keessatti argamuu',
  },
  {
    key: 'responsibility',
    labelOm: 'Itti Gaafatamummaa & Hojii Manaa',
    hintOm: 'Hojii manaa, assignment fi qulqullinaan xumuruu',
  },
  {
    key: 'honesty',
    labelOm: 'Amanamummaa & Haqaa',
    hintOm: 'Qormaata qulqullinaan hojjechuu fi dhugaa dubbachuu',
  },
  {
    key: 'cooperation',
    labelOm: 'Tumsa Garee & Qabeenya Eeguu',
    hintOm: 'Garee waliin hojjechuu fi qabeenya mana barumsaa kunuunsuu',
  },
];

function getInitialTraitsForGrade(grade?: ConductGrade | ''): ConductTraits {
  const base =
    grade === 'A' ? 5 : grade === 'B' ? 4 : grade === 'C' ? 3 : grade === 'D' ? 2 : 4;
  return {
    respect: base,
    punctuality: base,
    responsibility: base,
    honesty: base,
    cooperation: base,
  };
}

export const ThoughtfulConductPanel: React.FC<ThoughtfulConductPanelProps> = ({
  studentName,
  initialGrade,
  disabled = false,
  onApply,
}) => {
  const [traits, setTraits] = useState<ConductTraits>(() => getInitialTraitsForGrade(initialGrade));
  const [appliedFlash, setAppliedFlash] = useState(false);

  const preview = useMemo(
    () => evaluateStudentConductRubric(traits, studentName),
    [traits, studentName]
  );

  const setTraitScore = (key: keyof ConductTraits, score: number) => {
    if (disabled) return;
    setTraits((prev) => ({ ...prev, [key]: score }));
    setAppliedFlash(false);
  };

  const handleApply = () => {
    if (disabled) return;
    onApply({
      grade: preview.grade,
      shortConduct: preview.shortConduct,
      thoughtfulRemark: preview.thoughtfulRemark,
      percentage: preview.percentage,
    });
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 2500);
  };

  return (
    <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
              Madaallii Amala Barataa Itti Yaadamee Qophaa&apos;e (5-Criteria Rubric)
            </h4>
            <p className="text-[11px] text-emerald-800">
              Ulaagaa 5 irratti qabxii 1–5 kennuun Sadarkaa Amalaa (A/B/C/D) fi yaada ijaaraa ofumaan maddisiisi.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg px-3 py-1.5">
          <Award className="w-4 h-4 text-emerald-700" />
          <span className="text-xs font-bold text-slate-800 tabular-nums">
            Sadarkaa: {preview.grade} ({preview.percentage}%)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {TRAIT_DEFS.map((t) => {
          const current = traits[t.key];
          return (
            <div
              key={t.key}
              className="bg-white border border-slate-200 rounded-lg p-2.5 flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-xs font-semibold text-slate-900">{t.labelOm}</p>
                <p className="text-[11px] text-slate-500">{t.hintOm}</p>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTraitScore(t.key, val)}
                    className={`flex-1 py-1 text-xs font-bold rounded border transition-colors tabular-nums ${
                      current === val
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-emerald-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-900">
            Bu&apos;aa Amalaa: <span className="text-emerald-800">{preview.shortConduct}</span>
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">{preview.thoughtfulRemark}</p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={handleApply}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors shrink-0 disabled:opacity-50"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {appliedFlash ? 'Amalli Galmaa\'eera ✓' : 'Amala & Yaada Itti Dabali'}
        </button>
      </div>
    </div>
  );
};
