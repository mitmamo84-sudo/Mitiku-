import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  Film,
  Headphones,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, getAuthToken } from '../utils/api';
import { cacheLibraryItems, loadCachedLibraryItems } from '../utils/pwa';
import {
  DEFAULT_LIBRARY_CATEGORIES,
  getDefaultLibraryItems,
  type LibraryItem,
  type LibraryMediaType,
} from '../types';

interface LibraryViewProps {
  isAdmin?: boolean;
  isOffline?: boolean;
  onQueueOfflineMutation?: (url: string, method: string, body?: unknown, label?: string) => void;
  onLibraryChange?: (items: LibraryItem[]) => void;
  initialItems?: LibraryItem[];
  initialCategories?: string[];
  compact?: boolean;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  isAdmin = false,
  isOffline = false,
  onQueueOfflineMutation,
  onLibraryChange,
  initialItems,
  initialCategories,
  compact = false,
}) => {
  const cachedLib = loadCachedLibraryItems();
  const [items, setItems] = useState<LibraryItem[]>(
    initialItems && initialItems.length > 0
      ? initialItems
      : cachedLib?.items && cachedLib.items.length > 0
        ? cachedLib.items
        : getDefaultLibraryItems()
  );
  const [categories, setCategories] = useState<string[]>(
    initialCategories ||
      (cachedLib?.categories && cachedLib.categories.length > 0
        ? cachedLib.categories
        : [...DEFAULT_LIBRARY_CATEGORIES])
  );
  const [loading, setLoading] = useState(!initialItems && !cachedLib?.items?.length);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Book reader / Video preview modal
  const [activeReaderItem, setActiveReaderItem] = useState<LibraryItem | null>(null);

  // Admin Upload / Add forms
  const [showAdminAdd, setShowAdminAdd] = useState(false);
  const [addMode, setAddMode] = useState<'text_or_link' | 'file_upload'>('file_upload');

  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState(DEFAULT_LIBRARY_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [formLanguage, setFormLanguage] = useState('Hindi');
  const [formMediaType, setFormMediaType] = useState<LibraryMediaType>('book');
  const [formAuthor, setFormAuthor] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formContentText, setFormContentText] = useState('');
  const [formExternalUrl, setFormExternalUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const syncLocalLib = (nextItems: LibraryItem[], nextCats?: string[]) => {
    setItems(nextItems);
    if (nextCats?.length) setCategories(nextCats);
    cacheLibraryItems(nextItems, nextCats || categories);
    onLibraryChange?.(nextItems);
  };

  const fetchLibrary = async () => {
    if (isOffline) {
      const snap = loadCachedLibraryItems();
      if (snap?.items?.length) {
        setItems(snap.items);
        if (snap.categories?.length) setCategories(snap.categories);
      }
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<{ items: LibraryItem[]; categories: string[] }>(
        '/api/public/library'
      );
      syncLocalLib(res.items, res.categories);
    } catch {
      const snap = loadCachedLibraryItems();
      if (snap?.items?.length) {
        setItems(snap.items);
        if (snap.categories?.length) setCategories(snap.categories);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLibrary();
  }, [isOffline]);

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>(['Hindi', 'Afaan Oromoo', 'English', 'አማርኛ']);
    items.forEach((it) => {
      if (it.language) langs.add(it.language);
    });
    return Array.from(langs);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (selectedCategory !== 'all' && it.category !== selectedCategory) return false;
      if (languageFilter !== 'all' && it.language !== languageFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          it.title.toLowerCase().includes(q) ||
          it.author.toLowerCase().includes(q) ||
          it.language.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCategory, languageFilter, searchQuery]);

  const handleAddTextOrLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    setSubmitting(true);
    setMsg(null);
    const finalCat = customCategory.trim() || formCategory;
    const payload = {
      title: formTitle.trim(),
      category: finalCat,
      language: formLanguage.trim() || 'Hindi',
      mediaType: formMediaType,
      author: formAuthor.trim(),
      description: formDesc.trim(),
      contentText: formContentText.trim(),
      externalUrl: formExternalUrl.trim(),
    };

    if (isOffline) {
      const localItem: LibraryItem = {
        id: `lib-offline-${Date.now()}`,
        title: payload.title,
        category: payload.category,
        language: payload.language,
        mediaType: payload.mediaType,
        author: payload.author || 'Admin (Offline)',
        description: payload.description,
        contentText: payload.contentText,
        externalUrl: payload.externalUrl || undefined,
        uploadedBy: 'Admin (Offline)',
        downloadsCount: 0,
        createdAt: new Date().toISOString(),
      };
      const nextCats = categories.includes(finalCat) ? categories : [...categories, finalCat];
      syncLocalLib([localItem, ...items], nextCats);
      onQueueOfflineMutation?.('/api/admin/library/items', 'POST', payload, `Labirar: ${payload.title}`);
      setFormTitle('');
      setCustomCategory('');
      setFormAuthor('');
      setFormDesc('');
      setFormContentText('');
      setFormExternalUrl('');
      setShowAdminAdd(false);
      setSubmitting(false);
      setMsg({ type: 'success', text: 'Kitaabni offline keessatti Labiraritti dabalameera!' });
      return;
    }

    try {
      const res = await apiRequest<{ items: LibraryItem[]; categories: string[] }>(
        '/api/admin/library/items',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      syncLocalLib(res.items, res.categories);
      setFormTitle('');
      setCustomCategory('');
      setFormAuthor('');
      setFormDesc('');
      setFormContentText('');
      setFormExternalUrl('');
      setShowAdminAdd(false);
      setMsg({ type: 'success', text: 'Kitaabni / Qabeenyi Labiraritti dabalameera!' });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Dabaluun hin milkoofne.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setMsg({ type: 'error', text: 'Maaloo faayila Video / PDF / Kitaabaa filadhu.' });
      return;
    }
    setSubmitting(true);
    setMsg(null);
    const finalCat = customCategory.trim() || formCategory;
    const token = getAuthToken();
    try {
      const res = await fetch('/api/admin/library/upload', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'x-file-name': encodeURIComponent(selectedFile.name),
          'x-title': encodeURIComponent(formTitle.trim() || selectedFile.name),
          'x-category': encodeURIComponent(finalCat),
          'x-language': encodeURIComponent(formLanguage.trim() || 'Afaan Oromoo'),
          'x-author': encodeURIComponent(formAuthor.trim() || 'Admin'),
          'x-description': encodeURIComponent(formDesc.trim()),
          'x-mime-type': selectedFile.type || 'application/octet-stream',
        },
        body: selectedFile,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Upload error (${res.status})`);
      }
      setItems(data.items || []);
      if (data.categories) setCategories(data.categories);
      setSelectedFile(null);
      setFormTitle('');
      setCustomCategory('');
      setFormAuthor('');
      setFormDesc('');
      setShowAdminAdd(false);
      setMsg({ type: 'success', text: 'Faayilli (Video / PDF / Document) milkaa\'inaan ol-kaa\'ameera!' });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload gochuun hin milkoofne.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (isOffline) {
      const next = items.filter((it) => it.id !== id);
      syncLocalLib(next);
      if (activeReaderItem?.id === id) setActiveReaderItem(null);
      if (!id.startsWith('lib-offline-')) {
        onQueueOfflineMutation?.(`/api/admin/library/${id}`, 'DELETE', undefined, 'Labirar item haqi');
      }
      setMsg({ type: 'success', text: 'Qabeenyi Labirar offline haqameera.' });
      return;
    }
    try {
      const res = await apiRequest<{ items: LibraryItem[] }>(`/api/admin/library/${id}`, {
        method: 'DELETE',
      });
      syncLocalLib(res.items);
      if (activeReaderItem?.id === id) setActiveReaderItem(null);
      setMsg({ type: 'success', text: 'Qabeenyi Labirar haqameera.' });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Haquun hin milkoofne.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-emerald-700">
              MITE ECO LABIRAR · HINDI BOOKS · FINFINNEE · VIDEOS · PDF
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
              Labirar — Mana Kitaabaa fi Viidiyoo Addunyaa (Namni Kam Iyyuu Seenee Dubbisa &amp; Buufata)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Kitaabota Afaan Hindi (हिन्दी), qajeelfama Finfinnee 9–12, PDF fi viidiyoowwan barnootaa hundi tolaan dubbisuu fi download gochuu ni danda&apos;a. Bulchaan (Admin) upload gochuu fi waan haaraa dabaluu ni danda&apos;a.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdminAdd(!showAdminAdd)}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload / Kitaaba &amp; Video Dabali</span>
            </button>
          )}
        </div>

        {msg && (
          <div
            className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between ${
              msg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{msg.text}</span>
            <button type="button" onClick={() => setMsg(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kitaaba Hindi, barreessaa, ykn viidiyoo barbaadi..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">Ramaddii Hunduma ({items.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">Afaan Hunduma</option>
            {availableLanguages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Hindi Filter Button */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setLanguageFilter('all');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              selectedCategory === 'all' && languageFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Hunduma ({items.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setLanguageFilter('Hindi');
              setSelectedCategory('all');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
              languageFilter === 'Hindi'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            Kitaabota Hindi (हिन्दी Books)
          </button>
          {categories
            .filter((c) => !c.toLowerCase().includes('hindi'))
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLanguageFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
        </div>
      </div>

      {/* Admin Upload / Add Panel */}
      {isAdmin && showAdminAdd && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Labirar Keessatti Upload &amp; Dabali (Admin Only)
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setAddMode('file_upload')}
                className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                  addMode === 'file_upload' ? 'bg-white text-slate-900' : 'text-slate-600'
                }`}
              >
                Video / PDF / File Upload
              </button>
              <button
                type="button"
                onClick={() => setAddMode('text_or_link')}
                className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                  addMode === 'text_or_link' ? 'bg-white text-slate-900' : 'text-slate-600'
                }`}
              >
                Kitaaba Barreessi / Hindi / Link
              </button>
            </div>
          </div>

          <form
            onSubmit={addMode === 'file_upload' ? handleUploadFile : handleAddTextOrLink}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mata Duree *</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Fkn: Barnoota Hindi / Video Herregaa"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  required={addMode === 'text_or_link'}
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Ramaddii (Category)</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Ykn Ramaddii Haaraa Add Godhi (Filannoo)
                </label>
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Fkn: Science Videos / Hindi Novels"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Afaan (Language)</label>
                <input
                  type="text"
                  value={formLanguage}
                  onChange={(e) => setFormLanguage(e.target.value)}
                  placeholder="Hindi / Afaan Oromoo / English"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Barreessaa / Author</label>
                <input
                  type="text"
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  placeholder="Maqaa barreessaa ykn barsiisaa"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              {addMode === 'text_or_link' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gosa (Media Type)</label>
                  <select
                    value={formMediaType}
                    onChange={(e) => setFormMediaType(e.target.value as LibraryMediaType)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="book">Kitaaba (Book)</option>
                    <option value="video">Viidiyoo (Video Link)</option>
                    <option value="pdf">PDF</option>
                    <option value="audio">Audio</option>
                    <option value="document">Document</option>
                  </select>
                </div>
              )}
            </div>

            <div className="text-xs">
              <label className="block font-medium text-slate-700 mb-1">Ibsa Gabaabaa</label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Waa'ee kitaabichaa ykn viidiyichaa..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            {addMode === 'file_upload' ? (
              <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs space-y-2">
                <label className="block font-semibold text-slate-800">
                  Faayila Filadhu (.mp4, .webm, .mov, .mp3, .pdf, .docx, .xlsx, .txt — hanga 50MB)
                </label>
                <input
                  type="file"
                  accept=".mp4,.webm,.mov,.mkv,.mp3,.wav,.ogg,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600"
                />
                {selectedFile && (
                  <div className="font-mono-nums text-emerald-700 font-semibold">
                    Filatame: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    URL Alaa (External Video / Book URL — filannoo)
                  </label>
                  <input
                    type="url"
                    value={formExternalUrl}
                    onChange={(e) => setFormExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Qabiyyee Kitaabaa (Hindi / Oromoo / English Text — Online Dubbisuuf &amp; Buufachuuf)
                  </label>
                  <textarea
                    rows={5}
                    value={formContentText}
                    onChange={(e) => setFormContentText(e.target.value)}
                    placeholder="Boqonnaa kitaabaa ykn barreeffama asitti galchi..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{submitting ? 'Ol-kaa\'aa jira...' : 'Save & Publish to Labirar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAdminAdd(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Dhiisi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Reader / Video Player Modal */}
      {activeReaderItem && (
        <div className="bg-white border-2 border-emerald-600 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <div className="text-xs font-semibold text-emerald-700">
                {activeReaderItem.category} · {activeReaderItem.language}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                {activeReaderItem.title}
              </h3>
              <div className="text-xs text-slate-500 mt-0.5">
                Barreessaa: {activeReaderItem.author}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(activeReaderItem.fileName || activeReaderItem.contentText) && (
                <a
                  href={`/api/library/${activeReaderItem.id}/file?download=1`}
                  download
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save / Download</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveReaderItem(null)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeReaderItem.mediaType === 'video' && activeReaderItem.fileName && (
            <video
              controls
              className="w-full max-h-[420px] rounded-lg bg-slate-900"
              src={`/api/library/${activeReaderItem.id}/file`}
            />
          )}

          {activeReaderItem.mediaType === 'audio' && activeReaderItem.fileName && (
            <audio
              controls
              className="w-full"
              src={`/api/library/${activeReaderItem.id}/file`}
            />
          )}

          {activeReaderItem.mediaType === 'pdf' && activeReaderItem.fileName && (
            <iframe
              title={activeReaderItem.title}
              src={`/api/library/${activeReaderItem.id}/file`}
              className="w-full h-[460px] border border-slate-200 rounded-lg"
            />
          )}

          {activeReaderItem.contentText && (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg whitespace-pre-wrap text-sm leading-relaxed text-slate-900 max-h-[420px] overflow-y-auto">
              {activeReaderItem.contentText}
            </div>
          )}

          {activeReaderItem.externalUrl && (
            <div className="text-xs">
              <a
                href={activeReaderItem.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Linkii Alaa Bani ({activeReaderItem.externalUrl})</span>
              </a>
            </div>
          )}
        </div>
      )}

      {/* Library Grid */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Labirar fe&apos;amaa jira...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Kitaabni ykn viidiyoon barbaadde hin argamne.
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            compact ? 'md:grid-cols-1' : 'md:grid-cols-2 lg:grid-cols-3'
          } gap-4`}
        >
          {filteredItems.map((item) => {
            const Icon =
              item.mediaType === 'video'
                ? Film
                : item.mediaType === 'audio'
                  ? Headphones
                  : item.mediaType === 'pdf'
                    ? FileText
                    : BookOpen;

            const canDownload = Boolean(item.fileName || item.contentText);

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>
                        {item.language} · {item.mediaType.toUpperCase()}
                      </span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item.id)}
                        className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                        title="Haqi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <div className="text-xs text-slate-500">
                    {item.author} · {item.category}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono-nums text-slate-400">
                    Downloads: {item.downloadsCount || 0}
                  </span>
                  <div className="flex items-center gap-2">
                    {(item.contentText || item.fileName || item.externalUrl) && (
                      <button
                        type="button"
                        onClick={() => setActiveReaderItem(item)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer"
                      >
                        {item.mediaType === 'video' ? 'Ilaali / Watch' : 'Dubbisi / Read'}
                      </button>
                    )}
                    {canDownload && (
                      <a
                        href={`/api/library/${item.id}/file?download=1`}
                        download
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Buufadhu</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
