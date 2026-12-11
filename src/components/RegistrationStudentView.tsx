import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { DEFAULT_FINFINNEE_CURRICULUM, type GradeStreamKey } from '../utils/curriculum';
import type {
  AppSettings,
  PaymentServiceKey,
  RegistrationCustomField,
  RegistrationUploadFile,
  StudentGender,
  StudentRegistrationRecord,
} from '../types';

export interface RegistrationDraftPayload {
  id?: string;
  studentFullName: string;
  motherFullName: string;
  gender: StudentGender;
  studentDob: string;
  fatherDob: string;
  motherDob: string;
  birthPlace: string;
  currentAddress: string;
  livingWith: string;
  familyPhone: string;
  nationalId: string;
  gradeStream: GradeStreamKey;
  section: string;
  studentPhoto: RegistrationUploadFile | null;
  certificateFile: RegistrationUploadFile | null;
  birthCertificateFile: RegistrationUploadFile | null;
  nationalIdFile: RegistrationUploadFile | null;
  customFields: RegistrationCustomField[];
  notes: string;
}

interface RegistrationStudentViewProps {
  registrations: StudentRegistrationRecord[];
  settings: AppSettings;
  isAdmin: boolean;
  activeServices: PaymentServiceKey[];
  onGoToBankTab: () => void;
  onSaveRegistration: (draft: RegistrationDraftPayload) => Promise<void>;
  onSubmitRegistrations: () => Promise<void>;
  onDeleteRegistration: (id: string) => Promise<void>;
}

const ALLOWED_DOC_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

function compressImageToDataUrl(file: File, maxWidth = 960): Promise<RegistrationUploadFile> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.type.toLowerCase())) {
      reject(new Error('Suuraa PNG, JPG, yookaan WEBP qofa filadhu.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Suuraa dubbisuun hin milkoofne.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Faayiliin kun suuraa sirrii miti.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas hin argamne.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          fileName: file.name || `photo-${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          dataUrl,
          captureSource: 'photo',
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function readDocumentOrImageFile(file: File): Promise<RegistrationUploadFile> {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_DOC_MIMES.has(mime)) {
    return Promise.reject(new Error('PNG, JPG, WEBP, yookaan PDF qofa olkaa\'uu dandeessa.'));
  }
  if (ALLOWED_IMAGE_MIMES.has(mime)) {
    return compressImageToDataUrl(file, 1100);
  }
  if (file.size > 2.2 * 1024 * 1024) {
    return Promise.reject(new Error('Faayiliin PDF 2.2 MB caaluu hin qabu.'));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('PDF dubbisuun hin milkoofne.'));
    reader.onload = () => {
      resolve({
        fileName: file.name || `document-${Date.now()}.pdf`,
        mimeType: 'application/pdf',
        dataUrl: String(reader.result || ''),
        captureSource: 'file',
      });
    };
    reader.readAsDataURL(file);
  });
}

function createEmptyDraft(defaultStream: GradeStreamKey): RegistrationDraftPayload {
  return {
    studentFullName: '',
    motherFullName: '',
    gender: 'M',
    studentDob: '',
    fatherDob: '',
    motherDob: '',
    birthPlace: '',
    currentAddress: '',
    livingWith: '',
    familyPhone: '',
    nationalId: '',
    gradeStream: defaultStream,
    section: '',
    studentPhoto: null,
    certificateFile: null,
    birthCertificateFile: null,
    nationalIdFile: null,
    customFields: [],
    notes: '',
  };
}

export const RegistrationStudentView: React.FC<RegistrationStudentViewProps> = ({
  registrations,
  settings,
  isAdmin,
  activeServices,
  onGoToBankTab,
  onSaveRegistration,
  onSubmitRegistrations,
  onDeleteRegistration,
}) => {
  const editFeeMissing =
    !isAdmin &&
    Boolean(settings.paymentConfig?.requirePaymentForUsers) &&
    !activeServices.includes('edit_access');

  const [draft, setDraft] = useState<RegistrationDraftPayload>(() =>
    createEmptyDraft(settings.activeStream || 'grade10')
  );
  const [photoMode, setPhotoMode] = useState<'photo' | 'camera'>('photo');
  const [cameraTarget, setCameraTarget] = useState<'studentPhoto' | 'nationalIdFile'>('studentPhoto');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [nidCameraMode, setNidCameraMode] = useState(false);

  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomValue, setNewCustomValue] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'saved' | 'submitted'>('all');
  const [previewRecord, setPreviewRecord] = useState<StudentRegistrationRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const startCameraFor = async (target: 'studentPhoto' | 'nationalIdFile') => {
    setCameraError('');
    setUploadError('');
    setCameraTarget(target);
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Kaameeraan browser kana keessatti kallattiin hin argamne. Qabduu "Kaameeraa Mobaayilaan Kaasi" jedhu gadii fayyadami.'
      );
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: target === 'studentPhoto' ? 'user' : 'environment' },
        audio: false,
      });
      streamRef.current = media;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = media;
          void videoRef.current.play().catch(() => {
            // ignore autoplay gesture warning
          });
        }
      }, 60);
    } catch {
      setCameraError(
        'Hayyamni kaameeraa hin kennamne ykn kaameeraan hin argamne. Hayyama kaameeraa bani yookaan filannoo "Photo" fayyadami.'
      );
    }
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const maxW = 900;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    const w = Math.max(1, Math.round(video.videoWidth * scale));
    const h = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    const captured: RegistrationUploadFile = {
      fileName: `${cameraTarget === 'studentPhoto' ? 'student-camera' : 'national-id-camera'}-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      dataUrl,
      captureSource: 'camera',
    };
    setDraft((prev) => ({
      ...prev,
      [cameraTarget]: captured,
    }));
    stopCamera();
  };

  const handleSelectPhotoFile = async (
    file: File | undefined,
    field: 'studentPhoto' | 'nationalIdFile',
    source: 'photo' | 'camera'
  ) => {
    if (!file) return;
    setUploadError('');
    try {
      const processed =
        field === 'studentPhoto'
          ? await compressImageToDataUrl(file, 900)
          : await readDocumentOrImageFile(file);
      setDraft((prev) => ({
        ...prev,
        [field]: { ...processed, captureSource: source },
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Suuraa olkaa\'uun hin milkoofne.');
    }
  };

  const handleSelectDocFile = async (
    file: File | undefined,
    field: 'certificateFile' | 'birthCertificateFile' | 'nationalIdFile'
  ) => {
    if (!file) return;
    setUploadError('');
    try {
      const processed = await readDocumentOrImageFile(file);
      setDraft((prev) => ({
        ...prev,
        [field]: processed,
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Faayilii olkaa\'uun hin milkoofne.');
    }
  };

  const handleAddCustomField = () => {
    if (!newCustomLabel.trim() || !newCustomValue.trim()) return;
    const item: RegistrationCustomField = {
      id: `cf-${Date.now()}`,
      label: newCustomLabel.trim(),
      value: newCustomValue.trim(),
    };
    setDraft((prev) => ({
      ...prev,
      customFields: [...prev.customFields, item],
    }));
    setNewCustomLabel('');
    setNewCustomValue('');
  };

  const handleRemoveCustomField = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((f) => f.id !== id),
    }));
  };

  const handleResetForm = () => {
    stopCamera();
    setDraft(createEmptyDraft(settings.activeStream || 'grade10'));
    setNewCustomLabel('');
    setNewCustomValue('');
    setUploadError('');
    setCameraError('');
  };

  const handleSaveOneStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editFeeMissing || !draft.studentFullName.trim()) return;
    setSaving(true);
    try {
      await onSaveRegistration(draft);
      handleResetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleEditRecord = (rec: StudentRegistrationRecord) => {
    stopCamera();
    setDraft({
      id: rec.id,
      studentFullName: rec.studentFullName,
      motherFullName: rec.motherFullName,
      gender: rec.gender,
      studentDob: rec.studentDob,
      fatherDob: rec.fatherDob,
      motherDob: rec.motherDob,
      birthPlace: rec.birthPlace,
      currentAddress: rec.currentAddress,
      livingWith: rec.livingWith,
      familyPhone: rec.familyPhone,
      nationalId: rec.nationalId,
      gradeStream: rec.gradeStream,
      section: rec.section || '',
      studentPhoto: rec.studentPhoto || null,
      certificateFile: rec.certificateFile || null,
      birthCertificateFile: rec.birthCertificateFile || null,
      nationalIdFile: rec.nationalIdFile || null,
      customFields: [...(rec.customFields || [])],
      notes: rec.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmitBatch = async () => {
    if (editFeeMissing || savedPendingCount === 0) return;
    setSubmitting(true);
    try {
      await onSubmitRegistrations();
    } finally {
      setSubmitting(false);
    }
  };

  const savedPendingCount = useMemo(
    () => registrations.filter((r) => r.status === 'saved').length,
    [registrations]
  );
  const submittedCount = useMemo(
    () => registrations.filter((r) => r.status === 'submitted').length,
    [registrations]
  );
  const maleCount = useMemo(
    () => registrations.filter((r) => r.gender === 'M').length,
    [registrations]
  );
  const femaleCount = useMemo(
    () => registrations.filter((r) => r.gender === 'F').length,
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    if (filterStatus === 'all') return registrations;
    return registrations.filter((r) => r.status === filterStatus);
  }, [registrations, filterStatus]);

  const downloadAttachment = (file: RegistrationUploadFile) => {
    const a = document.createElement('a');
    a.href = file.dataUrl;
    a.download = file.fileName || 'mite-eco-document';
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-emerald-700" />
              <span>Registration Student — Galmee Odeeffannoo Barataa Guutuu (Kutaa 1–12)</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Seenaa fi odeeffannoo barataa tokkoo erga guuttee xumurteen booda <strong>Save</strong> cuqaasii barataa itti aanutti darbi; xumura irratti qabduu <strong>Submit</strong> cuqaasuun hunda isaanii gara sirnaatti galchi.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Save (Submit Eegu)</div>
              <div className="font-mono-nums font-bold text-amber-700 text-sm">{savedPendingCount}</div>
            </div>
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="text-emerald-700">Submitted (Mirkan.)</div>
              <div className="font-mono-nums font-bold text-emerald-800 text-sm">{submittedCount}</div>
            </div>
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Dhiira (M)</div>
              <div className="font-mono-nums font-bold text-slate-900 text-sm">{maleCount}</div>
            </div>
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">Dhalaa (F)</div>
              <div className="font-mono-nums font-bold text-slate-900 text-sm">{femaleCount}</div>
            </div>
          </div>
        </div>

        {editFeeMissing && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Galmee haaraa save/submit gochuuf hayyamni <strong>Edit Access (200 ETB)</strong> barbaachisa.
              </span>
            </div>
            <button
              type="button"
              onClick={onGoToBankTab}
              className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Bank / TeleBirr 200 ETB</span>
            </button>
          </div>
        )}
      </div>

      {/* Registration Form */}
      <form
        onSubmit={handleSaveOneStudent}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {draft.id
                ? `Galmee Barataa Gulaalaa Jirta: ${draft.studentFullName}`
                : 'Unka Galmee Barataa Haaraa (1–12)'}
            </h3>
            <p className="text-xs text-slate-500">
              Maqaa barataa fi maatii hanga akaakayyuutti, bara dhalootaa, suuraa (Camera / Photo), ragaa fi teessoo ammaa guuti.
            </p>
          </div>
          {draft.id && (
            <button
              type="button"
              onClick={handleResetForm}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Galmee Haaraa Jalqabi</span>
            </button>
          )}
        </div>

        {/* Section 1: Student & Parent Identity */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Maqaa Barataa Hamma Akaakayyutti (Student Full Name — 3 Generations) *
            </label>
            <input
              type="text"
              value={draft.studentFullName}
              onChange={(e) => setDraft({ ...draft, studentFullName: e.target.value })}
              placeholder="Fkn: Caaltuu Tolasaa Galataa"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Saala (M / F) *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, gender: 'M' })}
                className={`py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  draft.gender === 'M'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                M — Dhiira
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, gender: 'F' })}
                className={`py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                  draft.gender === 'F'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                F — Dhalaa
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Maqaa Haadhaa Hanga Akaakayyutti (Mother Full Name — 3 Generations)
            </label>
            <input
              type="text"
              value={draft.motherFullName}
              onChange={(e) => setDraft({ ...draft, motherFullName: e.target.value })}
              placeholder="Fkn: Ayyaantuu Baqqalaa Guddataa"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              National ID (Lakk. Eenyummaa Biyyaalessaa)
            </label>
            <input
              type="text"
              value={draft.nationalId}
              onChange={(e) => setDraft({ ...draft, nationalId: e.target.value })}
              placeholder="Fkn: ETH-NID-908812"
              className="w-full px-3 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Section 2: Birth Years / Dates & Birth Place */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bara Dhaloota Barataa (Student DOB / Year)
            </label>
            <input
              type="text"
              value={draft.studentDob}
              onChange={(e) => setDraft({ ...draft, studentDob: e.target.value })}
              placeholder="Fkn: 2002 E.C / 12-05-2010"
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bara Dhaloota Abbaa (Father DOB / Year)
            </label>
            <input
              type="text"
              value={draft.fatherDob}
              onChange={(e) => setDraft({ ...draft, fatherDob: e.target.value })}
              placeholder="Fkn: 1972 E.C / 1980"
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bara Dhaloota Haadhaa (Mother DOB / Year)
            </label>
            <input
              type="text"
              value={draft.motherDob}
              onChange={(e) => setDraft({ ...draft, motherDob: e.target.value })}
              placeholder="Fkn: 1976 E.C / 1984"
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Bakka Dhaloota Isaa (Place of Birth)
            </label>
            <input
              type="text"
              value={draft.birthPlace}
              onChange={(e) => setDraft({ ...draft, birthPlace: e.target.value })}
              placeholder="Fkn: Finfinnee / Amboo / Adaamaa"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Section 3: Current Address, Guardian / Living With, Family Phone & Grade */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Amma Eessa Akka Jiraatu (Current Address)
            </label>
            <input
              type="text"
              value={draft.currentAddress}
              onChange={(e) => setDraft({ ...draft, currentAddress: e.target.value })}
              placeholder="Fkn: Kutaa Magaalaa Boolee, Aanaa 04"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Eenyuun Bira Jiraata / Eenyu Isa Gargaara?
            </label>
            <input
              type="text"
              value={draft.livingWith}
              onChange={(e) => setDraft({ ...draft, livingWith: e.target.value })}
              placeholder="Fkn: Maatii isaa / Eessuma isaa"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lakk. Bilbilaa Maatii (Family Phone Number)
            </label>
            <input
              type="tel"
              value={draft.familyPhone}
              onChange={(e) => setDraft({ ...draft, familyPhone: e.target.value })}
              placeholder="09xxxxxxxx"
              className="w-full px-3 py-2 text-xs font-mono-nums border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sadarkaa / Kutaa (1–12)
              </label>
              <select
                value={draft.gradeStream}
                onChange={(e) =>
                  setDraft({ ...draft, gradeStream: e.target.value as GradeStreamKey })
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {(Object.keys(DEFAULT_FINFINNEE_CURRICULUM) as GradeStreamKey[]).map((key) => (
                  <option key={key} value={key}>
                    {DEFAULT_FINFINNEE_CURRICULUM[key].labelOm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dareen
              </label>
              <input
                type="text"
                value={draft.section}
                onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                placeholder="A"
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Photo Upload (Camera OR Photo Choice) & Document Uploads */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">
              Suuraa Barataa (Camera ykn Photo) fi Ragaalee Barbaachisoo Upload Gochuu
            </h4>
            {uploadError && (
              <span className="text-xs font-semibold text-red-600">{uploadError}</span>
            )}
          </div>

          {/* Live Camera Viewport (shared whenever Camera active for Photo or National ID) */}
          {cameraActive && (
            <div className="bg-slate-950 rounded-xl p-4 space-y-3 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="font-semibold">
                  {cameraTarget === 'studentPhoto'
                    ? 'Kaameeraa Suuraa Barataa (Live Camera)'
                    : 'Kaameeraa National ID (Live Camera)'}
                </span>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs cursor-pointer"
                >
                  Cufi (Close)
                </button>
              </div>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full max-w-md mx-auto rounded-lg bg-black max-h-64 object-cover"
              />
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Suuraa Kaasi (Capture)</span>
                </button>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {cameraError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 1. Student Photo: Camera OR Photo choice */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">1. Photo Barataa</span>
                {draft.studentPhoto && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, studentPhoto: null })}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Haqi
                  </button>
                )}
              </div>

              {/* Filannoo Camera or Photo */}
              <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMode('photo');
                    stopCamera();
                  }}
                  className={`py-1.5 text-xs font-semibold rounded flex items-center justify-center gap-1 cursor-pointer ${
                    photoMode === 'photo'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMode('camera');
                  }}
                  className={`py-1.5 text-xs font-semibold rounded flex items-center justify-center gap-1 cursor-pointer ${
                    photoMode === 'camera'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </button>
              </div>

              {photoMode === 'photo' ? (
                <label className="block border border-dashed border-slate-300 rounded-lg p-3 text-center bg-white hover:border-emerald-500 cursor-pointer">
                  <Upload className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                  <span className="text-xs font-semibold text-slate-700 block">
                    Suuraa (Photo) Filadhu
                  </span>
                  <span className="text-[11px] text-slate-400">PNG / JPG / WEBP</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      void handleSelectPhotoFile(e.target.files?.[0], 'studentPhoto', 'photo');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void startCameraFor('studentPhoto')}
                    className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Kaameeraa Bani (Live)</span>
                  </button>
                  <label className="block w-full py-1.5 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg text-center cursor-pointer">
                    Kaameeraa Mobaayilaan Kaasi
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={(e) => {
                        void handleSelectPhotoFile(e.target.files?.[0], 'studentPhoto', 'camera');
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {draft.studentPhoto && (
                <div className="flex items-center gap-2.5 bg-white border border-emerald-200 rounded-lg p-2">
                  <img
                    src={draft.studentPhoto.dataUrl}
                    alt="Student preview"
                    className="w-12 h-12 rounded-md object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-emerald-800 truncate">
                      {draft.studentPhoto.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Source: {draft.studentPhoto.captureSource === 'camera' ? 'Camera' : 'Photo'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Certificate Upload */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">2. Certificate Upload</span>
                {draft.certificateFile && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, certificateFile: null })}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Haqi
                  </button>
                )}
              </div>
              <label className="block border border-dashed border-slate-300 rounded-lg p-4 text-center bg-white hover:border-emerald-500 cursor-pointer">
                <FileText className="w-5 h-5 text-emerald-700 mx-auto mb-1" />
                <span className="text-xs font-semibold text-slate-700 block">
                  Certificate Olkaa&apos;i
                </span>
                <span className="text-[11px] text-slate-400">Image ykn PDF</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={(e) => {
                    void handleSelectDocFile(e.target.files?.[0], 'certificateFile');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              {draft.certificateFile && (
                <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg p-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs text-emerald-900 font-medium truncate">
                    {draft.certificateFile.fileName}
                  </span>
                </div>
              )}
            </div>

            {/* 3. Birth Certificate / Ragaa Dhalootaa Upload */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  3. Ragaa Dhalootaa Upload
                </span>
                {draft.birthCertificateFile && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, birthCertificateFile: null })}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Haqi
                  </button>
                )}
              </div>
              <label className="block border border-dashed border-slate-300 rounded-lg p-4 text-center bg-white hover:border-emerald-500 cursor-pointer">
                <FileText className="w-5 h-5 text-emerald-700 mx-auto mb-1" />
                <span className="text-xs font-semibold text-slate-700 block">
                  Birth Certificate Olkaa&apos;i
                </span>
                <span className="text-[11px] text-slate-400">Image ykn PDF</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={(e) => {
                    void handleSelectDocFile(e.target.files?.[0], 'birthCertificateFile');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              {draft.birthCertificateFile && (
                <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg p-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs text-emerald-900 font-medium truncate">
                    {draft.birthCertificateFile.fileName}
                  </span>
                </div>
              )}
            </div>

            {/* 4. National ID Document Upload (Photo/PDF or Camera) */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">4. National ID Upload</span>
                {draft.nationalIdFile && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, nationalIdFile: null })}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Haqi
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setNidCameraMode(false)}
                  className={`py-1.5 text-xs font-semibold rounded flex items-center justify-center gap-1 cursor-pointer ${
                    !nidCameraMode ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>File/Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNidCameraMode(true)}
                  className={`py-1.5 text-xs font-semibold rounded flex items-center justify-center gap-1 cursor-pointer ${
                    nidCameraMode ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </button>
              </div>

              {!nidCameraMode ? (
                <label className="block border border-dashed border-slate-300 rounded-lg p-3 text-center bg-white hover:border-emerald-500 cursor-pointer">
                  <Upload className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                  <span className="text-xs font-semibold text-slate-700 block">
                    National ID Olkaa&apos;i
                  </span>
                  <span className="text-[11px] text-slate-400">Image ykn PDF</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(e) => {
                      void handleSelectDocFile(e.target.files?.[0], 'nationalIdFile');
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void startCameraFor('nationalIdFile')}
                    className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Kaameeraa Bani</span>
                  </button>
                  <label className="block w-full py-1.5 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg text-center cursor-pointer">
                    Mobaayilaan Suuraa Kaasi
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => {
                        void handleSelectPhotoFile(e.target.files?.[0], 'nationalIdFile', 'camera');
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {draft.nationalIdFile && (
                <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg p-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs text-emerald-900 font-medium truncate">
                    {draft.nationalIdFile.fileName}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 5: Bottom "+ Add" Custom Info Section (Gajjellaa Isaatti) */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Yaada / Ibsa Dabalataa (Notes)
            </label>
            <input
              type="text"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Hubachiisa ykn seenaa gabaabaa barataa..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold text-slate-900">
              Waan Itti Add Ta&apos;u Yoo Jiraate (+ Add — Gajjellaa Isaatti)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newCustomLabel}
                onChange={(e) => setNewCustomLabel(e.target.value)}
                placeholder="Mata duree (Fkn: Bilbila Gargaaraa / Dhibee / Haala Maatii)"
                className="sm:col-span-5 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                value={newCustomValue}
                onChange={(e) => setNewCustomValue(e.target.value)}
                placeholder="Odeeffannoo isaa..."
                className="sm:col-span-5 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <button
                type="button"
                onClick={handleAddCustomField}
                className="sm:col-span-2 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {draft.customFields.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {draft.customFields.map((cf) => (
                  <div
                    key={cf.id}
                    className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{cf.label}:</span>{' '}
                      <span className="text-slate-700">{cf.value}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomField(cf.id)}
                      className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                      title="Haqi"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Save Barataa Button */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Haqii Jalqabi (Clear)</span>
          </button>

          <button
            type="submit"
            disabled={saving || editFeeMissing}
            className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? 'Olkaa\'aa jira...'
                : draft.id
                  ? 'Save Jijjiiramaa (Update)'
                  : 'Save Barataa (Olkaa\'i & Nama Itti Aanu Galchi)'}
            </span>
          </button>
        </div>
      </form>

      {/* Saved Batch Queue & Final Submit Section */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Barattoota Save Ta&apos;anii fi Submit Godhaman ({registrations.length})
            </h3>
            <p className="text-xs text-slate-500">
              Barataa tokko tokko save jechaa erga deemtee booda xumura irratti Submit cuqaasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'saved', 'submitted'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setFilterStatus(statusKey)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  filterStatus === statusKey
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {statusKey === 'all'
                  ? `Hunda (${registrations.length})`
                  : statusKey === 'saved'
                    ? `Saved (${savedPendingCount})`
                    : `Submitted (${submittedCount})`}
              </button>
            ))}
          </div>
        </div>

        {filteredRegistrations.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Galmeen barataa ammaaf hin jiru. Formii armaan olii guutii &ldquo;Save Barataa&rdquo; cuqaasi.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRegistrations.map((rec, idx) => (
              <div
                key={rec.id}
                className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {rec.studentPhoto?.dataUrl ? (
                      <img
                        src={rec.studentPhoto.dataUrl}
                        alt={rec.studentFullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono-nums text-xs font-bold text-slate-500">
                        #{idx + 1}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {rec.studentFullName}
                      </span>
                      <span className="text-xs font-mono-nums px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {rec.gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)'}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-semibold ${
                          rec.status === 'submitted'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {rec.status === 'submitted' ? 'Submitted' : 'Saved (Submit Eega)'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-0.5">
                      <span>
                        Kutaa:{' '}
                        <strong>
                          {DEFAULT_FINFINNEE_CURRICULUM[rec.gradeStream]?.labelOm || rec.gradeStream}
                        </strong>
                        {rec.section ? ` (${rec.section})` : ''}
                      </span>
                      {rec.nationalId && (
                        <span className="font-mono-nums">National ID: {rec.nationalId}</span>
                      )}
                      {rec.motherFullName && <span>Haadha: {rec.motherFullName}</span>}
                      {rec.familyPhone && (
                        <span className="font-mono-nums">Bilbila Maatii: {rec.familyPhone}</span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>Dhaloota: {rec.studentDob || '—'}</span>
                      <span>Bakka: {rec.birthPlace || '—'}</span>
                      <span>Teessoo: {rec.currentAddress || '—'}</span>
                      <span>Bira Jiraatu: {rec.livingWith || '—'}</span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-0.5 text-[11px]">
                      {rec.studentPhoto && (
                        <span className="text-emerald-700 font-semibold">✓ Photo</span>
                      )}
                      {rec.certificateFile && (
                        <span className="text-emerald-700 font-semibold">✓ Certificate</span>
                      )}
                      {rec.birthCertificateFile && (
                        <span className="text-emerald-700 font-semibold">✓ Ragaa Dhalootaa</span>
                      )}
                      {rec.nationalIdFile && (
                        <span className="text-emerald-700 font-semibold">✓ National ID</span>
                      )}
                      {rec.customFields.length > 0 && (
                        <span className="text-slate-600">
                          +{rec.customFields.length} Dabalata
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewRecord(rec)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    Ragaalee Ilaali
                  </button>
                  <button
                    type="button"
                    disabled={editFeeMissing}
                    onClick={() => handleEditRecord(rec)}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void onDeleteRegistration(rec.id)}
                      className="p-1.5 text-red-600 hover:text-red-700 border border-red-200 rounded-lg cursor-pointer"
                      title="Haqi (Admin)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Prominent Final Submit Bar */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-700">
            {savedPendingCount > 0 ? (
              <span>
                Barattoonni <strong>{savedPendingCount}</strong> save ta&apos;anii jiru. Xumura irratti{' '}
                <strong>Submit</strong> cuqaasuun gara sirna qabxii fi eenyummaa maatii/barataatti dabarsi.
              </span>
            ) : (
              <span>
                Galmeen submit eeggachaa jiru ammaaf hin jiru. Dura barattoota &ldquo;Save Barataa&rdquo; godhi.
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={submitting || savedPendingCount === 0 || editFeeMissing}
            onClick={() => void handleFinalSubmitBatch()}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <span>Submit gochaa jira...</span>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit ({savedPendingCount} Barattoota Mirkanneessi)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Attachment Preview Modal */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">
                  {previewRecord.studentFullName}
                </h4>
                <p className="text-xs text-slate-500">
                  Haadha: {previewRecord.motherFullName || '—'} · National ID:{' '}
                  {previewRecord.nationalId || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Bara Dhaloota Barataa</div>
                <div className="font-semibold text-slate-900 font-mono-nums">
                  {previewRecord.studentDob || '—'}
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Bara Dhaloota Abbaa / Haadhaa</div>
                <div className="font-semibold text-slate-900 font-mono-nums">
                  Abbaa: {previewRecord.fatherDob || '—'} · Haadhaa: {previewRecord.motherDob || '—'}
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Bakka Dhalootaa &amp; Teessoo Ammaa</div>
                <div className="font-semibold text-slate-900">
                  {previewRecord.birthPlace || '—'} · {previewRecord.currentAddress || '—'}
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-slate-500">Eenyuun Bira Jiraata &amp; Bilbila</div>
                <div className="font-semibold text-slate-900">
                  {previewRecord.livingWith || '—'} · {previewRecord.familyPhone || '—'}
                </div>
              </div>
            </div>

            {previewRecord.customFields.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-800">Odeeffannoo Dabalataa (+ Add)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {previewRecord.customFields.map((cf) => (
                    <div key={cf.id} className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      <span className="font-semibold text-slate-900">{cf.label}:</span>{' '}
                      <span className="text-slate-700">{cf.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">Ragaalee Upload Ta&apos;an</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { label: 'Photo Barataa', file: previewRecord.studentPhoto },
                    { label: 'Certificate', file: previewRecord.certificateFile },
                    { label: 'Ragaa Dhalootaa', file: previewRecord.birthCertificateFile },
                    { label: 'National ID', file: previewRecord.nationalIdFile },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.label}
                    className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800">{item.label}</span>
                      {item.file && (
                        <button
                          type="button"
                          onClick={() => downloadAttachment(item.file!)}
                          className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      )}
                    </div>
                    {!item.file ? (
                      <div className="text-xs text-slate-400">Hin fe&apos;amne</div>
                    ) : item.file.mimeType.startsWith('image/') ? (
                      <img
                        src={item.file.dataUrl}
                        alt={item.label}
                        className="w-full h-36 object-contain bg-white rounded border border-slate-200"
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-700 bg-white p-2 rounded border border-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="truncate">{item.file.fileName} (PDF)</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
