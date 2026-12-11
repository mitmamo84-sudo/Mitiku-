import React, { useState } from 'react';
import { Languages, Plus, X } from 'lucide-react';
import {
  TRANSLATION_KEYS_FOR_EDITOR,
  translate,
  type CustomLanguage,
  type TranslationKey,
} from '../utils/i18n';

interface LanguageSidebarControlProps {
  lang: string;
  onChangeLang: (code: string) => void;
  customLanguages: CustomLanguage[];
  canAddLanguage?: boolean;
  onAddCustomLanguage?: (newLang: CustomLanguage) => Promise<void> | void;
}

export const LanguageSidebarControl: React.FC<LanguageSidebarControlProps> = ({
  lang,
  onChangeLang,
  customLanguages,
  canAddLanguage = false,
  onAddCustomLanguage,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [newLangName, setNewLangName] = useState('');
  const [draftLabels, setDraftLabels] = useState<Partial<Record<TranslationKey, string>>>({});
  const [saving, setSaving] = useState(false);

  const builtinLangs = [
    { code: 'om', label: 'Afaan Oromoo' },
    { code: 'en', label: 'English' },
    { code: 'am', label: 'አማርኛ' },
  ];

  const handleSaveCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLangName.trim() || !onAddCustomLanguage) return;
    setSaving(true);
    try {
      const code =
        newLangName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 12) || `lang_${Date.now()}`;
      const payload: CustomLanguage = {
        code: ['om', 'en', 'am'].includes(code) ? `${code}_${Date.now()}` : code,
        name: newLangName.trim(),
        labels: draftLabels,
      };
      await onAddCustomLanguage(payload);
      onChangeLang(payload.code);
      setNewLangName('');
      setDraftLabels({});
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-3 py-3 border-t border-slate-200 space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 px-1">
        <span className="flex items-center gap-1.5">
          <Languages className="w-3.5 h-3.5 text-emerald-700" />
          <span>{translate(lang, 'languageLabel', customLanguages)}</span>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {builtinLangs.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => onChangeLang(item.code)}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate cursor-pointer ${
              lang === item.code
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {customLanguages.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {customLanguages.map((cl) => (
            <button
              key={cl.code}
              type="button"
              onClick={() => onChangeLang(cl.code)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                lang === cl.code
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cl.name}
            </button>
          ))}
        </div>
      )}

      {canAddLanguage && onAddCustomLanguage && (
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="w-full py-1.5 px-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{translate(lang, 'addLanguage', customLanguages)}</span>
        </button>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCustom}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Afaan Haaraa Menu Keessatti Dabali
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Maqaa Afaanii (Language Name) *
              </label>
              <input
                type="text"
                value={newLangName}
                onChange={(e) => setNewLangName(e.target.value)}
                placeholder="Fkn: Tigrigna, Somali, Français..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-xs font-semibold text-slate-600">
                Hiika Menu (Filannoo — duwwaa yoo dhiiste English fayyadama)
              </div>
              {TRANSLATION_KEYS_FOR_EDITOR.map((item) => (
                <div key={item.key} className="grid grid-cols-12 gap-2 items-center">
                  <span className="col-span-5 text-xs text-slate-600 truncate">
                    {item.hint}
                  </span>
                  <input
                    type="text"
                    value={draftLabels[item.key] || ''}
                    onChange={(e) =>
                      setDraftLabels((prev) => ({ ...prev, [item.key]: e.target.value }))
                    }
                    placeholder={item.hint}
                    className="col-span-7 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={saving || !newLangName.trim()}
                className="flex-1 py-2 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {saving ? 'Olkaa\'aa jira...' : 'Afaan Dabali & Fayyadami'}
              </button>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Dhiisi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
