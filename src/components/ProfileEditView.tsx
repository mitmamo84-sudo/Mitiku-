import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  LayoutList,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { DEFAULT_FINFINNEE_CURRICULUM, type GradeStreamKey } from '../utils/curriculum';
import { ThoughtfulConductPanel } from './ThoughtfulConductPanel';
import type {
  AppSettings,
  AuthUser,
  ComputedStudent,
  ConductGrade,
  CustomStudentInfoItem,
  RegistrationCustomField,
  RegistrationUploadFile,
  StudentGender,
  StudentRegistrationRecord,
  StudentStory,
  TeacherRecord,
} from '../types';

export interface UnifiedStudentProfileSavePayload {
  studentId: string;
  fullName: string;
  gender: StudentGender;
  nationalId: string;
  studentCode: string;
  stream: GradeStreamKey;
  section: string;
  guardianPhone: string;
  conduct: string;
  conductSem1: ConductGrade | '';
  conductSem2: ConductGrade | '';
  absencesSem1: number;
  absencesSem2: number;
  note: string;
  rosterNotes: string[];
  customInfo: CustomStudentInfoItem[];
  registrationProfile: {
    motherFullName: string;
    studentDob: string;
    fatherDob: string;
    motherDob: string;
    birthPlace: string;
    currentAddress: string;
    livingWith: string;
    studentPhoto: RegistrationUploadFile | null;
    nationalIdFile: RegistrationUploadFile | null;
    customFields: RegistrationCustomField[];
  };
}

export interface MyProfileSavePayload {
  fullName: string;
  appOwnerName?: string;
  schoolName?: string;
  principalName?: string;
  registrarName?: string;
  teacherName?: string;
  subjectName?: string;
  gradeLevel?: string;
  academicYear?: string;
  reportDate?: string;
  subject?: string;
  phone?: string;
}

interface ProfileEditViewProps {
  user: AuthUser;
  isAdmin: boolean;
  settings: AppSettings;
  students: ComputedStudent[];
  registrations: StudentRegistrationRecord[];
  teachers: TeacherRecord[];
  stories: StudentStory[];
  menuItems?: Array<{ id: string; defaultLabel: string }>;
  onSaveStudentProfile: (payload: UnifiedStudentProfileSavePayload) => Promise<void>;
  onSaveMyProfile: (payload: MyProfileSavePayload) => Promise<void>;
  onSaveTeachersBulk: (teachers: Array<Partial<TeacherRecord> & { id: string }>) => Promise<void>;
  onAddTeacher?: (payload: {
    fullName: string;
    subject: string;
    phone?: string;
    roleTitle?: string;
    department?: string;
  }) => Promise<void>;
  onSaveCustomMenuTitles?: (customMenuTitles: Record<string, string>) => Promise<void>;
  onAddStory: (payload: {
    studentId?: string;
    nationalId: string;
    studentName: string;
    type: 'good' | 'bad';
    title: string;
    description: string;
    incidentDate: string;
  }) => Promise<void>;
  onDeleteStory: (storyId: string) => Promise<void>;
  onSelectProfile?: (studentId: string) => void;
}

type ProfileSectionTab = 'students' | 'my_account' | 'teachers';

export const ProfileEditView: React.FC<ProfileEditViewProps> = ({
  user,
  isAdmin,
  settings,
  students,
  registrations,
  teachers,
  stories,
  menuItems = [],
  onSaveStudentProfile,
  onSaveMyProfile,
  onSaveTeachersBulk,
  onAddTeacher,
  onSaveCustomMenuTitles,
  onAddStory,
  onDeleteStory,
  onSelectProfile,
}) => {
  const [section, setSection] = useState<ProfileSectionTab>('students');
  const [menuTitleDrafts, setMenuTitleDrafts] = useState<Record<string, string>>(
    () => ({ ...(settings.customMenuTitles || {}) })
  );
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerRole, setNewWorkerRole] = useState('Barsiisaa');
  const [newWorkerDept, setNewWorkerDept] = useState('');
  const [newWorkerSubject, setNewWorkerSubject] = useState(settings.subjectName || '');
  const [newWorkerPhone, setNewWorkerPhone] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  // Build student draft whenever selection changes
  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || students[0] || null,
    [students, selectedStudentId]
  );

  const linkedRegistration = useMemo(() => {
    if (!selectedStudent) return null;
    return (
      registrations.find(
        (r) =>
          r.linkedStudentId === selectedStudent.id ||
          (r.nationalId &&
            selectedStudent.nationalId &&
            r.nationalId.toLowerCase() === selectedStudent.nationalId.toLowerCase())
      ) || null
    );
  }, [registrations, selectedStudent]);

  // Student form states
  const [stuFullName, setStuFullName] = useState('');
  const [stuGender, setStuGender] = useState<StudentGender>('M');
  const [stuNationalId, setStuNationalId] = useState('');
  const [stuCode, setStuCode] = useState('');
  const [stuStream, setStuStream] = useState<GradeStreamKey>(settings.activeStream);
  const [stuSection, setStuSection] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuConduct, setStuConduct] = useState('');
  const [stuConductS1, setStuConductS1] = useState<ConductGrade | ''>('A');
  const [stuConductS2, setStuConductS2] = useState<ConductGrade | ''>('');
  const [stuAbsS1, setStuAbsS1] = useState(0);
  const [stuAbsS2, setStuAbsS2] = useState(0);
  const [stuNote, setStuNote] = useState('');
  const [stuRosterNotes, setStuRosterNotes] = useState<string[]>([]);
  const [newRosterNote, setNewRosterNote] = useState('');
  const [stuCustomInfo, setStuCustomInfo] = useState<CustomStudentInfoItem[]>([]);
  const [newInfoLabel, setNewInfoLabel] = useState('');
  const [newInfoValue, setNewInfoValue] = useState('');

  // Linked Registration / Personal Family fields
  const [motherFullName, setMotherFullName] = useState('');
  const [studentDob, setStudentDob] = useState('');
  const [fatherDob, setFatherDob] = useState('');
  const [motherDob, setMotherDob] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [livingWith, setLivingWith] = useState('');
  const [studentPhoto, setStudentPhoto] = useState<RegistrationUploadFile | null>(null);
  const [nationalIdFile, setNationalIdFile] = useState<RegistrationUploadFile | null>(null);
  const [regCustomFields, setRegCustomFields] = useState<RegistrationCustomField[]>([]);

  // Story inline add state
  const [storyType, setStoryType] = useState<'good' | 'bad'>('good');
  const [storyTitle, setStoryTitle] = useState('');
  const [storyDesc, setStoryDesc] = useState('');

  // Sync draft when selectedStudent changes
  React.useEffect(() => {
    if (!selectedStudent) return;
    setStuFullName(selectedStudent.fullName || '');
    setStuGender(selectedStudent.gender === 'F' ? 'F' : 'M');
    setStuNationalId(selectedStudent.nationalId || '');
    setStuCode(selectedStudent.studentCode || '');
    setStuStream(selectedStudent.stream || settings.activeStream);
    setStuSection(selectedStudent.section || '');
    setStuPhone(selectedStudent.guardianPhone || linkedRegistration?.familyPhone || '');
    setStuConduct(selectedStudent.conduct || '');
    setStuConductS1(selectedStudent.conductSem1 || '');
    setStuConductS2(selectedStudent.conductSem2 || '');
    setStuAbsS1(selectedStudent.absencesSem1 || 0);
    setStuAbsS2(selectedStudent.absencesSem2 || 0);
    setStuNote(selectedStudent.note || linkedRegistration?.notes || '');
    setStuRosterNotes([...(selectedStudent.rosterNotes || [])]);
    setStuCustomInfo([...(selectedStudent.customInfo || [])]);
    setMotherFullName(linkedRegistration?.motherFullName || '');
    setStudentDob(linkedRegistration?.studentDob || '');
    setFatherDob(linkedRegistration?.fatherDob || '');
    setMotherDob(linkedRegistration?.motherDob || '');
    setBirthPlace(linkedRegistration?.birthPlace || '');
    setCurrentAddress(linkedRegistration?.currentAddress || '');
    setLivingWith(linkedRegistration?.livingWith || '');
    setStudentPhoto(linkedRegistration?.studentPhoto || null);
    setNationalIdFile(linkedRegistration?.nationalIdFile || null);
    setRegCustomFields([...(linkedRegistration?.customFields || [])]);
  }, [selectedStudent?.id, linkedRegistration?.id]);

  // My Account & School Profile Draft
  const myTeacher = useMemo(
    () => teachers.find((t) => t.id === user.teacherId) || null,
    [teachers, user.teacherId]
  );
  const [myFullName, setMyFullName] = useState(user.fullName);
  const [appOwnerName, setAppOwnerName] = useState(settings.appOwnerName || user.fullName);
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [principalName, setPrincipalName] = useState(settings.principalName || '');
  const [registrarName, setRegistrarName] = useState(settings.registrarName || '');
  const [teacherNameCtx, setTeacherNameCtx] = useState(settings.teacherName || '');
  const [subjectName, setSubjectName] = useState(settings.subjectName || '');
  const [gradeLevel, setGradeLevel] = useState(settings.gradeLevel || '');
  const [academicYear, setAcademicYear] = useState(settings.academicYear || '');
  const [reportDate, setReportDate] = useState(settings.reportDate || '');
  const [mySubject, setMySubject] = useState(myTeacher?.subject || settings.subjectName);
  const [myPhone, setMyPhone] = useState(myTeacher?.phone || '');

  // Teachers bulk edit drafts
  const [teacherDrafts, setTeacherDrafts] = useState<Record<string, TeacherRecord>>(() =>
    Object.fromEntries(teachers.map((t) => [t.id, { ...t }]))
  );
  React.useEffect(() => {
    setTeacherDrafts(Object.fromEntries(teachers.map((t) => [t.id, { ...t }])));
  }, [teachers]);
  React.useEffect(() => {
    setMenuTitleDrafts({ ...(settings.customMenuTitles || {}) });
  }, [settings.customMenuTitles]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.nationalId.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        (s.section || '').toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const studentStories = useMemo(() => {
    if (!selectedStudent) return [];
    return stories.filter(
      (st) =>
        st.studentId === selectedStudent.id ||
        (st.nationalId &&
          selectedStudent.nationalId &&
          st.nationalId.toLowerCase() === selectedStudent.nationalId.toLowerCase())
    );
  }, [stories, selectedStudent]);

  const handleFileUpload = (
    file: File | undefined,
    target: 'photo' | 'nid',
    source: 'camera' | 'photo' | 'file'
  ) => {
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const item: RegistrationUploadFile = {
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        captureSource: source,
      };
      if (target === 'photo') setStudentPhoto(item);
      else setNationalIdFile(item);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !stuFullName.trim()) return;
    setSaving(true);
    setSavedFlag(false);
    try {
      await onSaveStudentProfile({
        studentId: selectedStudent.id,
        fullName: stuFullName.trim(),
        gender: stuGender,
        nationalId: stuNationalId.trim(),
        studentCode: stuCode.trim(),
        stream: stuStream,
        section: stuSection.trim(),
        guardianPhone: stuPhone.trim(),
        conduct: stuConduct.trim(),
        conductSem1: stuConductS1,
        conductSem2: stuConductS2,
        absencesSem1: Number(stuAbsS1) || 0,
        absencesSem2: Number(stuAbsS2) || 0,
        note: stuNote.trim(),
        rosterNotes: stuRosterNotes,
        customInfo: stuCustomInfo,
        registrationProfile: {
          motherFullName: motherFullName.trim(),
          studentDob: studentDob.trim(),
          fatherDob: fatherDob.trim(),
          motherDob: motherDob.trim(),
          birthPlace: birthPlace.trim(),
          currentAddress: currentAddress.trim(),
          livingWith: livingWith.trim(),
          studentPhoto,
          nationalIdFile,
          customFields: regCustomFields,
        },
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedFlag(false);
    try {
      await onSaveMyProfile(
        isAdmin
          ? {
              fullName: myFullName.trim(),
              appOwnerName: appOwnerName.trim(),
              schoolName: schoolName.trim(),
              principalName: principalName.trim(),
              registrarName: registrarName.trim(),
              teacherName: teacherNameCtx.trim(),
              subjectName: subjectName.trim(),
              gradeLevel: gradeLevel.trim(),
              academicYear: academicYear.trim(),
              reportDate: reportDate.trim(),
            }
          : {
              fullName: myFullName.trim(),
              subject: mySubject.trim(),
              phone: myPhone.trim(),
            }
      );
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTeachers = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      await onSaveTeachersBulk(Object.values(teacherDrafts));
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMenuLabels = async () => {
    if (!isAdmin || !onSaveCustomMenuTitles) return;
    setSaving(true);
    try {
      await onSaveCustomMenuTitles(menuTitleDrafts);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !onAddTeacher || !newWorkerName.trim()) return;
    setSaving(true);
    try {
      await onAddTeacher({
        fullName: newWorkerName.trim(),
        roleTitle: newWorkerRole.trim() || 'Barsiisaa',
        department: newWorkerDept.trim(),
        subject: newWorkerSubject.trim() || settings.subjectName,
        phone: newWorkerPhone.trim(),
      });
      setNewWorkerName('');
      setNewWorkerDept('');
      setNewWorkerPhone('');
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleAddInlineStory = async () => {
    if (!selectedStudent || !storyTitle.trim()) return;
    await onAddStory({
      studentId: selectedStudent.id,
      nationalId: stuNationalId || selectedStudent.nationalId,
      studentName: stuFullName || selectedStudent.fullName,
      type: storyType,
      title: storyTitle.trim(),
      description: storyDesc.trim() || storyTitle.trim(),
      incidentDate: new Date().toISOString().slice(0, 10),
    });
    setStoryTitle('');
    setStoryDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Section Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-emerald-700" />
              <span>Profile Edit — Eenyummaa &amp; Odeeffannoo Hunda Bakka Tokkotti Sirreessi</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Wanti profile barataa, maatii, barsiisaa, fi bulchaa irratti barreeffame hundi as jalatti bakka tokkotti dubbifamee edit ta&apos;a.
            </p>
          </div>
          {savedFlag && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <Check className="w-4 h-4" />
              <span>Profile Sirriitti Olkaa&apos;ameera</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSection('students')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              section === 'students' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Profile Barattootaa ({students.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('my_account')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              section === 'my_account' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile Koo &amp; Abbaa App / Mana Barumsaa</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setSection('teachers')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                section === 'teachers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Hojjettoota &amp; Maqaa Menu ({teachers.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: STUDENT COMPLETE UNIFIED PROFILE EDITOR */}
      {section === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Student Picker */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Maqaa, National ID, ykn Koodii barbaadi..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Barataan tokkoyyuu hin argamne. Gabatee Qabxii ykn Registration keessaa jalqaba dabali.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                {filteredStudents.map((s) => {
                  const active = selectedStudent?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(s.id);
                        onSelectProfile?.(s.id);
                      }}
                      className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active ? 'bg-emerald-50 text-emerald-950' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{s.fullName}</div>
                        <div className="text-[11px] font-mono-nums text-slate-500 truncate">
                          {s.nationalId} · {s.studentCode} · {s.gender || 'M'}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-nums font-semibold text-emerald-800 shrink-0">
                        {s.effectiveAverage100}%
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Complete Profile Editor */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedStudent ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Profile gulaaluuf bitaa irraa barataa tokko filadhu.
              </div>
            ) : (
              <form onSubmit={handleSaveStudent} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    {studentPhoto?.dataUrl ? (
                      <img
                        src={studentPhoto.dataUrl}
                        alt={stuFullName}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold">
                        {(stuFullName || 'B').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {stuFullName || selectedStudent.fullName}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono-nums">
                        {stuNationalId} · {stuCode} · Average {selectedStudent.effectiveAverage100}% · Grade {selectedStudent.letterGrade}
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Olkaa\'aa jira...' : 'Profile Guutuu Save Godhi'}</span>
                  </button>
                </div>

                {/* Core Identity & Academic Info */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-900">
                    1. Odeeffannoo Bu&apos;uuraa &amp; Barnootaa
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 mb-1">Maqaa Barataa Hamma Akaakayyuutti *</label>
                      <input
                        type="text"
                        value={stuFullName}
                        onChange={(e) => setStuFullName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-medium"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Saala (Gender)</label>
                      <select
                        value={stuGender}
                        onChange={(e) => setStuGender(e.target.value === 'F' ? 'F' : 'M')}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="M">Dhiira (M)</option>
                        <option value="F">Dhalaa (F)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">National ID</label>
                      <input
                        type="text"
                        value={stuNationalId}
                        onChange={(e) => setStuNationalId(e.target.value)}
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Koodii Barataa</label>
                      <input
                        type="text"
                        value={stuCode}
                        onChange={(e) => setStuCode(e.target.value)}
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Sadarkaa / Stream</label>
                      <select
                        value={stuStream}
                        onChange={(e) => setStuStream(e.target.value as GradeStreamKey)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {Object.values(DEFAULT_FINFINNEE_CURRICULUM).map((st) => (
                          <option key={st.key} value={st.key}>
                            {st.labelOm}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Kutaa (Section)</label>
                      <input
                        type="text"
                        value={stuSection}
                        onChange={(e) => setStuSection(e.target.value)}
                        placeholder="A"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Bilbila Maatii (Phone)</label>
                      <input
                        type="text"
                        value={stuPhone}
                        onChange={(e) => setStuPhone(e.target.value)}
                        placeholder="+251 9..."
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Amala Waliigalaa</label>
                      <input
                        type="text"
                        value={stuConduct}
                        onChange={(e) => setStuConduct(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                    <div>
                      <label className="block text-slate-600 mb-1">Amala Sem 1</label>
                      <select
                        value={stuConductS1}
                        onChange={(e) => setStuConductS1(e.target.value as ConductGrade | '')}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">—</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Amala Sem 2</label>
                      <select
                        value={stuConductS2}
                        onChange={(e) => setStuConductS2(e.target.value as ConductGrade | '')}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">—</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Hafuu Sem 1</label>
                      <input
                        type="number"
                        min={0}
                        value={stuAbsS1}
                        onChange={(e) => setStuAbsS1(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Hafuu Sem 2</label>
                      <input
                        type="number"
                        min={0}
                        value={stuAbsS2}
                        onChange={(e) => setStuAbsS2(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Thoughtful 5-Criteria Conduct Evaluation */}
                  <div className="pt-2">
                    <ThoughtfulConductPanel
                      studentName={stuFullName || selectedStudent.fullName}
                      initialGrade={stuConductS2 || stuConductS1 || 'A'}
                      onApply={(res) => {
                        setStuConduct(res.shortConduct);
                        if (settings.activeSemester === 'sem2') {
                          setStuConductS2(res.grade);
                        } else {
                          setStuConductS1(res.grade);
                        }
                        setStuNote(res.thoughtfulRemark);
                        setStuRosterNotes((prev) => [
                          ...prev.filter((x) => !x.includes('Madaallii Amalaa:')),
                          res.thoughtfulRemark,
                        ]);
                      }}
                    />
                  </div>
                </div>

                {/* Personal & Family Profile (Synced to Registration) */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="text-xs font-bold text-slate-900">
                    2. Odeeffannoo Maatii, Dhalootaa &amp; Teessoo
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 mb-1">Maqaa Haadhaa Hamma Akaakayyuutti</label>
                      <input
                        type="text"
                        value={motherFullName}
                        onChange={(e) => setMotherFullName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Bakka Dhalootaa</label>
                      <input
                        type="text"
                        value={birthPlace}
                        onChange={(e) => setBirthPlace(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Bara Dhaloota Barataa</label>
                      <input
                        type="text"
                        value={studentDob}
                        onChange={(e) => setStudentDob(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Bara Dhaloota Abbaa</label>
                      <input
                        type="text"
                        value={fatherDob}
                        onChange={(e) => setFatherDob(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Bara Dhaloota Haadhaa</label>
                      <input
                        type="text"
                        value={motherDob}
                        onChange={(e) => setMotherDob(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-600 mb-1">Amma Eessa Jiraata (Current Address)</label>
                      <input
                        type="text"
                        value={currentAddress}
                        onChange={(e) => setCurrentAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Eenyu Bira Jiraata / Gargaara</label>
                      <input
                        type="text"
                        value={livingWith}
                        onChange={(e) => setLivingWith(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Photo & ID Upload */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="p-3 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">Suuraa Barataa</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {studentPhoto ? studentPhoto.fileName : 'Hin fe\'amne'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="px-2.5 py-1.5 bg-white border border-slate-300 rounded cursor-pointer flex items-center gap-1 hover:bg-slate-100">
                          <Camera className="w-3.5 h-3.5" />
                          <span>Camera</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="user"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e.target.files?.[0], 'photo', 'camera')}
                          />
                        </label>
                        <label className="px-2.5 py-1.5 bg-white border border-slate-300 rounded cursor-pointer flex items-center gap-1 hover:bg-slate-100">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e.target.files?.[0], 'photo', 'photo')}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="p-3 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">Waraqaa National ID</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {nationalIdFile ? nationalIdFile.fileName : 'Hin fe\'amne'}
                        </div>
                      </div>
                      <label className="px-2.5 py-1.5 bg-white border border-slate-300 rounded cursor-pointer flex items-center gap-1 hover:bg-slate-100 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload NID</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e.target.files?.[0], 'nid', 'file')}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Notes, Roster Notes, and Custom Info */}
                <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
                  <div className="font-bold text-slate-900">
                    3. Hubachiisa, Roster Notes &amp; Odeeffannoo Dabalataa (+Add / Edit)
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Hubachiisa Waliigalaa (General Profile Note)</label>
                    <textarea
                      rows={2}
                      value={stuNote}
                      onChange={(e) => setStuNote(e.target.value)}
                      placeholder="Yaada ykn hubachiisa barataa kanaa..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  {/* Roster Notes Edit */}
                  <div className="space-y-2">
                    <div className="text-slate-700 font-semibold">Roster &amp; Certificate Notes ({stuRosterNotes.length})</div>
                    {stuRosterNotes.map((rn, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={rn}
                          onChange={(e) => {
                            const next = [...stuRosterNotes];
                            next[idx] = e.target.value;
                            setStuRosterNotes(next);
                          }}
                          className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => setStuRosterNotes((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newRosterNote}
                        onChange={(e) => setNewRosterNote(e.target.value)}
                        placeholder="+ Yaada haaraa dabali..."
                        className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newRosterNote.trim()) return;
                          setStuRosterNotes((prev) => [...prev, newRosterNote.trim()]);
                          setNewRosterNote('');
                        }}
                        className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {/* Custom Info Fields Edit */}
                  <div className="space-y-2 pt-2">
                    <div className="text-slate-700 font-semibold">Odeeffannoo Dabalataa ({stuCustomInfo.length})</div>
                    {stuCustomInfo.map((ci, idx) => (
                      <div key={ci.id} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={ci.label}
                          onChange={(e) => {
                            const next = [...stuCustomInfo];
                            next[idx] = { ...ci, label: e.target.value };
                            setStuCustomInfo(next);
                          }}
                          className="col-span-4 px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
                        />
                        <input
                          type="text"
                          value={ci.value}
                          onChange={(e) => {
                            const next = [...stuCustomInfo];
                            next[idx] = { ...ci, value: e.target.value };
                            setStuCustomInfo(next);
                          }}
                          className="col-span-7 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => setStuCustomInfo((prev) => prev.filter((_, i) => i !== idx))}
                          className="col-span-1 p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={newInfoLabel}
                        onChange={(e) => setNewInfoLabel(e.target.value)}
                        placeholder="Mata duree (fkn: Gargaarsa)"
                        className="col-span-4 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={newInfoValue}
                        onChange={(e) => setNewInfoValue(e.target.value)}
                        placeholder="Ibsa / Gatiin isaa..."
                        className="col-span-6 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newInfoLabel.trim() || !newInfoValue.trim()) return;
                          setStuCustomInfo((prev) => [
                            ...prev,
                            {
                              id: `ci-${Date.now()}`,
                              label: newInfoLabel.trim(),
                              value: newInfoValue.trim(),
                              addedBy: user.fullName,
                              createdAt: new Date().toISOString(),
                            },
                          ]);
                          setNewInfoLabel('');
                          setNewInfoValue('');
                        }}
                        className="col-span-2 py-1.5 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline Student Stories inside Profile Edit */}
                <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
                  <div className="font-bold text-slate-900">
                    4. Seenaa Barataa (Student Story — {studentStories.length})
                  </div>
                  {studentStories.length > 0 && (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {studentStories.map((st) => (
                        <div key={st.id} className="p-3 flex items-start justify-between gap-2">
                          <div>
                            <div className={st.type === 'good' ? 'font-bold text-emerald-700' : 'font-bold text-red-700'}>
                              {st.type === 'good' ? 'Seenaa Gaarii' : 'Seenaa Badaa'} — {st.title} ({st.incidentDate})
                            </div>
                            <p className="text-slate-600 mt-0.5">{st.description}</p>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void onDeleteStory(st.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="Seenaa haqi (Admin Only)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <select
                      value={storyType}
                      onChange={(e) => setStoryType(e.target.value === 'bad' ? 'bad' : 'good')}
                      className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="good">Seenaa Gaarii</option>
                      <option value="bad">Seenaa Badaa</option>
                    </select>
                    <input
                      type="text"
                      value={storyTitle}
                      onChange={(e) => setStoryTitle(e.target.value)}
                      placeholder="Mata duree seenaa..."
                      className="sm:col-span-4 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={storyDesc}
                      onChange={(e) => setStoryDesc(e.target.value)}
                      placeholder="Ibsa bal'aa..."
                      className="sm:col-span-4 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddInlineStory()}
                      className="sm:col-span-2 py-1.5 bg-slate-900 text-white font-semibold rounded-lg cursor-pointer"
                    >
                      + Story
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: MY ACCOUNT, APP OWNER & SCHOOL PROFILE */}
      {section === 'my_account' && (
        <form onSubmit={handleSaveMyAccount} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {isAdmin ? 'Profile Abbaa Appilikeeshinii (Admin Owner) & Mana Barumsaa' : 'Profile Barsiisaa'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Maqaa kee, maqaa Abbaa Appilikeeshinii (About irratti Bold ta&apos;ee mul&apos;atu), fi odeeffannoo mana barumsaa sirreessi.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Olkaa\'aa jira...' : 'Save My Profile'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Maqaa Guutuu Koo *</label>
              <input
                type="text"
                value={myFullName}
                onChange={(e) => setMyFullName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>

            {isAdmin ? (
              <>
                <div>
                  <label className="block font-bold text-slate-900 mb-1">
                    Abbaa Appilikeeshinii Winner Country (Bold About Attribution)
                  </label>
                  <input
                    type="text"
                    value={appOwnerName}
                    onChange={(e) => setAppOwnerName(e.target.value)}
                    placeholder="Mitiku Mamo"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Maqaa Mana Barumsaa</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Maqaa Daayirektaraa (Principal)</label>
                  <input
                    type="text"
                    value={principalName}
                    onChange={(e) => setPrincipalName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Maqaa Registrar</label>
                  <input
                    type="text"
                    value={registrarName}
                    onChange={(e) => setRegistrarName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Maqaa Barsiisaa Itti Aanaa</label>
                  <input
                    type="text"
                    value={teacherNameCtx}
                    onChange={(e) => setTeacherNameCtx(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gosa Barnootaa</label>
                  <input
                    type="text"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Kutaa (Grade)</label>
                  <input
                    type="text"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Bara Barnootaa</label>
                  <input
                    type="text"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Guyyaa Gabaasaa</label>
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Gosa Barnootaa Barsiistu</label>
                  <input
                    type="text"
                    value={mySubject}
                    onChange={(e) => setMySubject(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Bilbila</label>
                  <input
                    type="text"
                    value={myPhone}
                    onChange={(e) => setMyPhone(e.target.value)}
                    className="w-full px-3 py-2 font-mono-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}
          </div>
        </form>
      )}

      {/* SECTION 3: WORKERS / STAFF PROFILES & MENU NAME EDITOR (ADMIN) */}
      {section === 'teachers' && isAdmin && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Hojjettoota &amp; Barsiisota Sirreessi ({teachers.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Maqaa hojjettootaa, gahee hojii (Role/Title), kutaa hojii (Department), gosa barnootaa fi bilbila isaanii edit godhi.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveTeachers()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Workers (Olkaa&apos;i)</span>
              </button>
            </div>

            {onAddTeacher && (
              <form
                onSubmit={handleQuickAddWorker}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <input
                  type="text"
                  required
                  value={newWorkerName}
                  onChange={(e) => setNewWorkerName(e.target.value)}
                  placeholder="Maqaa hojjetaa haaraa *"
                  className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  value={newWorkerRole}
                  onChange={(e) => setNewWorkerRole(e.target.value)}
                  placeholder="Gahee (fkn: Barsiisaa / Registrar)"
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  value={newWorkerDept}
                  onChange={(e) => setNewWorkerDept(e.target.value)}
                  placeholder="Kutaa / Dept"
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  value={newWorkerSubject}
                  onChange={(e) => setNewWorkerSubject(e.target.value)}
                  placeholder="Gosa Barnootaa"
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Hojjetaa</span>
                </button>
              </form>
            )}

            {teachers.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Hojjetaan ykn barsiisaan galmaa&apos;e hin jiru. Formii gubbaa ykn Menu &ldquo;Barsiisota &amp; Baay&apos;ina&rdquo; irraa dabali.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-3">Koodii / User</th>
                      <th className="py-2.5 px-3">Maqaa Guutuu</th>
                      <th className="py-2.5 px-3">Gahee Hojii (Role)</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3">Gosa Barnootaa</th>
                      <th className="py-2.5 px-3">Bilbila</th>
                      <th className="py-2.5 px-3">Haala</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teachers.map((tr) => {
                      const draft = teacherDrafts[tr.id] || tr;
                      return (
                        <tr key={tr.id}>
                          <td className="py-2 px-3 font-mono-nums text-slate-600 whitespace-nowrap">
                            <div>{tr.teacherCode}</div>
                            <div className="text-[11px] text-slate-400">@{tr.username}</div>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={draft.fullName}
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...draft, fullName: e.target.value },
                                }))
                              }
                              className="w-full min-w-[140px] px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={draft.roleTitle || 'Barsiisaa'}
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...draft, roleTitle: e.target.value },
                                }))
                              }
                              className="w-full min-w-[110px] px-2.5 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={draft.department || ''}
                              placeholder="Fkn: Science"
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...draft, department: e.target.value },
                                }))
                              }
                              className="w-full min-w-[100px] px-2.5 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={draft.subject}
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...draft, subject: e.target.value },
                                }))
                              }
                              className="w-full min-w-[120px] px-2.5 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={draft.phone || ''}
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...draft, phone: e.target.value },
                                }))
                              }
                              className="w-full min-w-[110px] px-2.5 py-1.5 font-mono-nums border border-slate-300 rounded-lg"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <select
                              value={draft.status || 'active'}
                              onChange={(e) =>
                                setTeacherDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: {
                                    ...draft,
                                    status: e.target.value === 'on_leave' ? 'on_leave' : 'active',
                                  },
                                }))
                              }
                              className="px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="active">Active</option>
                              <option value="on_leave">On Leave</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Menu Labels Editor */}
          {menuItems.length > 0 && onSaveCustomMenuTitles && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <LayoutList className="w-4 h-4 text-emerald-700" />
                    <span>Maqaa Tarree Menu Sirreessi (Menu Customization)</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Maqaa tarree Menu bitaa keessa jiran (kan hojjetan hunda) akka fedha keetti sirreessitee barreessuu dandeessa.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMenuTitleDrafts({})}
                    className="px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Default Deebisi</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveMenuLabels()}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Menu Names</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {menuItems.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 border border-slate-200 rounded-lg bg-slate-50/70 space-y-1"
                  >
                    <div className="text-[11px] font-medium text-slate-500 truncate">
                      Default: {m.defaultLabel}
                    </div>
                    <input
                      type="text"
                      value={menuTitleDrafts[m.id] ?? ''}
                      placeholder={m.defaultLabel}
                      onChange={(e) =>
                        setMenuTitleDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold text-slate-900"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
