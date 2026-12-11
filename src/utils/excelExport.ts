import * as XLSX from 'xlsx';
import {
  DEFAULT_FINFINNEE_CURRICULUM,
  getSubjectDisplayName,
  type GradeStreamKey,
  type SubjectItem,
} from './curriculum';
import {
  SEMESTER_COMPONENTS,
  normalizeGenderToken,
  type AppSettings,
  type AttendanceRecord,
  type ComputedStudent,
  type ConductGrade,
  type GeneratedCredential,
  type GeneratedTeacherCredential,
  type ParsedStudentRow,
  type QaccessaConfig,
  type StudentStory,
} from '../types';

function buildProtocolHeaderRows(
  settings: AppSettings,
  categoryTitle: string,
  totalStudents: number
): (string | number)[][] {
  const stream = settings.activeStream || 'grade10';
  const streamLabel = DEFAULT_FINFINNEE_CURRICULUM[stream]?.labelEn || settings.gradeLevel;
  const dateStr = settings.reportDate?.trim() || new Date().toISOString().slice(0, 10);
  const teacherStr = settings.teacherName?.trim() || 'Barsiisaa / Admin';

  return [
    ['MITE ECO — PROVISIONAL ACADEMIC RESULT SHEET (OFFICIAL SCHOOL PROTOCOL)'],
    [`Addis Ababa / Finfinnee Education Bureau · School: ${settings.schoolName}`],
    [`Grade & Stream: ${streamLabel} · Subject: ${settings.subjectName} · Academic Year: ${settings.academicYear}`],
    [`Maqaa Barsiisaa (Teacher): ${teacherStr} · Guyyaa (Date): ${dateStr}`],
    [`Category: ${categoryTitle} · Total Listed: ${totalStudents} · Status: PROVISIONAL`],
    [],
  ];
}

function buildProtocolFooterRows(
  students: ComputedStudent[],
  settings: AppSettings
): (string | number)[][] {
  const count = students.length;
  const avg =
    count > 0
      ? Math.round((students.reduce((s, x) => s + x.total, 0) / count) * 100) / 100
      : 0;
  const passCount = students.filter((s) => s.isMidPlus).length;
  const passRate = count > 0 ? Math.round((passCount / count) * 1000) / 10 : 0;
  const teacherStr = settings.teacherName?.trim() || '_______________________';
  const dateStr = settings.reportDate?.trim() || new Date().toISOString().slice(0, 10);

  const maleList = students.filter((s) => (s.gender || 'M') === 'M');
  const femaleList = students.filter((s) => s.gender === 'F');
  const maleAvg =
    maleList.length > 0
      ? Math.round((maleList.reduce((s, x) => s + x.total, 0) / maleList.length) * 100) / 100
      : 0;
  const femaleAvg =
    femaleList.length > 0
      ? Math.round((femaleList.reduce((s, x) => s + x.total, 0) / femaleList.length) * 100) / 100
      : 0;

  return [
    [],
    ['PROTOCOL SUMMARY & GENDER BREAKDOWN (DHIIRA / DHALAA)'],
    [
      `Total Students: ${count}`,
      `Dhiira (Male): ${maleList.length} (Avg: ${maleAvg})`,
      `Dhalaa (Female): ${femaleList.length} (Avg: ${femaleAvg})`,
      `Class Average: ${avg}`,
      `Pass Rate (>= ${settings.thresholds.midMin}): ${passRate}%`,
      `Date: ${dateStr}`,
    ],
    [],
    [
      `Prepared By (Teacher): ${teacherStr}`,
      'Checked By (Department Head): _______________________',
      'Approved By (Director & Stamp): _______________________',
    ],
  ];
}

function buildProtocolSheet(
  students: ComputedStudent[],
  settings: AppSettings,
  categoryTitle: string,
  emptyMsg: string
) {
  const headerRows = buildProtocolHeaderRows(settings, categoryTitle, students.length);
  const colHeaders = [
    'Lakk.',
    'National ID',
    'Koodii',
    'Maqaa Barataa',
    'Saala (Gender)',
    ...settings.columns.map((c) => `${c.name} (/${c.maxScore})`),
    "Ida'ama",
    'Dhibbeentaa (%)',
    'Qabxii',
    'Sadarkaa',
    'Ramaddii',
    'Haala (Provisional)',
  ];

  const dataRows =
    students.length === 0
      ? [[emptyMsg]]
      : students.map((s, idx) => [
          idx + 1,
          s.nationalId,
          s.studentCode,
          s.fullName,
          s.gender === 'F' ? 'Dhalaa (F)' : 'Dhiira (M)',
          ...settings.columns.map((c) => Number(s.scores[c.id]) || 0),
          s.total,
          s.percentage,
          s.letterGrade,
          s.rank,
          s.categoryLabel,
          s.statusLabel,
        ]);

  const footerRows = buildProtocolFooterRows(students, settings);
  const aoa = [...headerRows, colHeaders, ...dataRows, ...footerRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  ws['!cols'] = colHeaders.map((h) => {
    if (h === 'Maqaa Barataa') return { wch: 28 };
    if (h === 'National ID') return { wch: 18 };
    if (h === 'Ramaddii' || h === 'Haala (Provisional)') return { wch: 24 };
    return { wch: Math.max(12, h.length + 3) };
  });

  return ws;
}

function buildSubjectMatrixSheet(
  students: ComputedStudent[],
  settings: AppSettings,
  lang: string
) {
  const stream = settings.activeStream || 'grade10';
  const subjects =
    settings.subjectsByStream?.[stream] || DEFAULT_FINFINNEE_CURRICULUM[stream].subjects;
  const headerRows = buildProtocolHeaderRows(
    settings,
    'Complete Subject Matrix (Grade 9–12 Certificate Data)',
    students.length
  );

  const colHeaders = [
    'Lakk.',
    'National ID',
    'Maqaa Barataa',
    ...subjects.map((sub) => `${getSubjectDisplayName(sub, lang)} (/${sub.maxScore})`),
    "Ida'ama Barnootaa",
    'Giddugaleessa (%)',
  ];

  const dataRows = students.map((s, idx) => [
    idx + 1,
    s.nationalId,
    s.fullName,
    ...subjects.map((sub) => Number(s.subjectScores?.[sub.id]) || 0),
    s.subjectTotal,
    s.subjectMaxTotal > 0 ? Math.round((s.subjectTotal / s.subjectMaxTotal) * 1000) / 10 : 0,
  ]);

  const footerRows = buildProtocolFooterRows(students, settings);
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows, ...footerRows]);
  ws['!cols'] = colHeaders.map((h) => {
    if (h === 'Maqaa Barataa') return { wch: 28 };
    if (h === 'National ID') return { wch: 18 };
    return { wch: Math.max(14, h.length + 3) };
  });
  return ws;
}

export function exportCategorizedWorkbook(
  students: ComputedStudent[],
  settings: AppSettings,
  lang = 'om'
): void {
  const wb = XLSX.utils.book_new();
  const { lowMax, midMin, highMin } = settings.thresholds;

  const sorted = [...students].sort((a, b) => a.rank - b.rank || a.fullName.localeCompare(b.fullName));
  const lowList = sorted.filter((s) => s.isLow);
  const midOnlyList = sorted.filter((s) => s.isMidOnly);
  const midPlusList = sorted.filter((s) => s.isMidPlus);
  const highPlusList = sorted.filter((s) => s.isHighPlus);

  const sheets: { name: string; list: ComputedStudent[]; emptyMsg: string }[] = [
    { name: 'Hunduma (All)', list: sorted, emptyMsg: "Barataan galmaa'e hin jiru" },
    { name: `${lowMax} fi ${lowMax} gadi`, list: lowList, emptyMsg: `Barataan ${lowMax} fi ${lowMax} gadi hin jiru` },
    { name: `${midMin} - ${highMin - 1}`, list: midOnlyList, emptyMsg: `Barataan ${midMin} hanga ${highMin - 1} hin jiru` },
    { name: `${midMin} fi ${midMin} ol`, list: midPlusList, emptyMsg: `Barataan ${midMin} fi ${midMin} ol hin jiru` },
    { name: `${highMin} fi ${highMin} ol`, list: highPlusList, emptyMsg: `Barataan ${highMin} fi ${highMin} ol hin jiru` },
  ];

  for (const sheet of sheets) {
    const safeName = sheet.name.replace(/[\\/?*[\]:]/g, '').slice(0, 31);
    const ws = buildProtocolSheet(sheet.list, settings, sheet.name, sheet.emptyMsg);
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }

  const subjectWs = buildSubjectMatrixSheet(sorted, settings, lang);
  XLSX.utils.book_append_sheet(wb, subjectWs, 'Subjects (Provisional)');

  const safeSubject = settings.subjectName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20) || 'MiteEco';
  XLSX.writeFile(wb, `MiteEco_Provisional_${safeSubject}.xlsx`);
}

export function exportSingleCategoryExcel(
  students: ComputedStudent[],
  settings: AppSettings,
  filterKey: 'all' | 'low' | 'midOnly' | 'midPlus' | 'high'
): void {
  const { lowMax, midMin, highMin } = settings.thresholds;
  const sorted = [...students].sort((a, b) => a.rank - b.rank || a.fullName.localeCompare(b.fullName));

  let list = sorted;
  let title = 'Hunduma';

  if (filterKey === 'low') {
    list = sorted.filter((s) => s.isLow);
    title = `${lowMax}_fi_${lowMax}_gadi`;
  } else if (filterKey === 'midOnly') {
    list = sorted.filter((s) => s.isMidOnly);
    title = `${midMin}_hanga_${highMin - 1}`;
  } else if (filterKey === 'midPlus') {
    list = sorted.filter((s) => s.isMidPlus);
    title = `${midMin}_fi_${midMin}_ol`;
  } else if (filterKey === 'high') {
    list = sorted.filter((s) => s.isHighPlus);
    title = `${highMin}_fi_${highMin}_ol`;
  }

  const wb = XLSX.utils.book_new();
  const ws = buildProtocolSheet(
    list,
    settings,
    title.replace(/_/g, ' '),
    'Barataan ramaddii kana keessatti hin argamne'
  );
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
  XLSX.writeFile(wb, `MiteEco_Provisional_${title}.xlsx`);
}

export function exportCredentialsExcel(
  credentials: GeneratedCredential[],
  settings: AppSettings
): void {
  const headerRows = buildProtocolHeaderRows(settings, 'Student & Parent Credentials', credentials.length);
  const colHeaders = [
    'Lakk.',
    'National ID',
    'Koodii',
    'Maqaa Barataa',
    'Username Barataa',
    'Password Barataa',
    'Username Maatii',
    'Password Maatii',
  ];
  const dataRows = credentials.map((c, idx) => [
    idx + 1,
    c.nationalId,
    c.studentCode,
    c.fullName,
    c.username,
    c.temporaryPassword,
    c.parentUsername,
    c.parentTemporaryPassword,
  ]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows]);
  ws['!cols'] = colHeaders.map((h) => ({ wch: h === 'Maqaa Barataa' ? 26 : 20 }));
  XLSX.utils.book_append_sheet(wb, ws, 'Seensa Barataa fi Maatii');
  XLSX.writeFile(wb, 'MiteEco_Eenyummaa_Barataa_fi_Maatii.xlsx');
}

export function exportTeacherCredentialsExcel(
  credentials: GeneratedTeacherCredential[],
  settings: AppSettings
): void {
  const headerRows = buildProtocolHeaderRows(settings, 'Teacher Credentials', credentials.length);
  const colHeaders = ['Lakk.', 'Koodii Barsiisaa', 'Maqaa Guutuu', 'Gosa Barumsaa', 'Username', 'Password'];
  const dataRows = credentials.map((c, idx) => [
    idx + 1,
    c.teacherCode,
    c.fullName,
    c.subject,
    c.username,
    c.temporaryPassword,
  ]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows]);
  ws['!cols'] = colHeaders.map((h) => ({ wch: h === 'Maqaa Guutuu' ? 26 : 20 }));
  XLSX.utils.book_append_sheet(wb, ws, 'Eenyummaa Barsiisotaa');
  XLSX.writeFile(wb, 'MiteEco_Eenyummaa_Barsiisotaa.xlsx');
}

export function exportAttendanceExcel(
  students: ComputedStudent[],
  attendance: AttendanceRecord[],
  date: string,
  settings: AppSettings
): void {
  const headerRows = buildProtocolHeaderRows(settings, `Daily Attendance (${date})`, students.length);
  const attMap = new Map(attendance.filter((a) => a.date === date).map((a) => [a.studentId, a]));
  const colHeaders = ['Lakk.', 'National ID', 'Koodii', 'Maqaa Barataa', 'Guyyaa', 'Haala Hirmaannaa', 'Yaada'];
  const dataRows = students.map((s, idx) => {
    const entry = attMap.get(s.id);
    const statusText =
      entry?.status === 'online'
        ? 'Online Hordofaa Jira'
        : entry?.status === 'present'
          ? 'Argamera'
          : entry?.status === 'late'
            ? 'Barfaateera'
            : entry?.status === 'absent'
              ? 'Hafeera'
              : 'Hin galmoofne';
    return [idx + 1, s.nationalId, s.studentCode, s.fullName, date, statusText, entry?.note || ''];
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows]);
  ws['!cols'] = colHeaders.map((h) => ({ wch: h === 'Maqaa Barataa' ? 26 : 20 }));
  XLSX.utils.book_append_sheet(wb, ws, `Attendance_${date}`);
  XLSX.writeFile(wb, `MiteEco_Provisional_Attendance_${date}.xlsx`);
}

export function exportSingleStudentScoreExcel(
  student: ComputedStudent,
  settings: AppSettings,
  lang = 'om'
): void {
  const wb = XLSX.utils.book_new();
  const ws = buildProtocolSheet([student], settings, `Student Result - ${student.fullName}`, '');
  XLSX.utils.book_append_sheet(wb, ws, 'Qabxii Barataa');

  const subWs = buildSubjectMatrixSheet([student], settings, lang);
  XLSX.utils.book_append_sheet(wb, subWs, 'Subjects (Provisional)');

  const safeName = student.fullName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) || 'Student';
  XLSX.writeFile(wb, `MiteEco_${safeName}_Result.xlsx`);
}

function buildSemesterDetailSheet(
  students: ComputedStudent[],
  settings: AppSettings,
  semesterNum: 1 | 2
) {
  const headerRows = buildProtocolHeaderRows(
    settings,
    `Semester ${semesterNum} Detailed Breakdown (60% CA+Med + 40% Final = 100%)`,
    students.length
  );
  const colHeaders = [
    'Lakk.',
    'National ID',
    'Koodii',
    'Maqaa Barataa',
    ...SEMESTER_COMPONENTS.filter((c) => c.group !== 'final').map((c) => c.nameOm),
    'Total (60%)',
    'Final (40%)',
    "Ida'ama (100%)",
    'Grade',
  ];

  const dataRows = students.map((s, idx) => {
    const semObj = semesterNum === 1 ? s.semester1 : s.semester2;
    const comp = semObj?.components || {};
    const computed = semesterNum === 1 ? s.sem1 : s.sem2;
    return [
      idx + 1,
      s.nationalId,
      s.studentCode,
      s.fullName,
      ...SEMESTER_COMPONENTS.filter((c) => c.group !== 'final').map((c) => Number(comp[c.id]) || 0),
      computed.total60,
      computed.final40,
      computed.total100,
      computed.grade,
    ];
  });

  const footerRows = buildProtocolFooterRows(students, settings);
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows, ...footerRows]);
  ws['!cols'] = colHeaders.map((h) => ({
    wch: h === 'Maqaa Barataa' ? 28 : h === 'National ID' ? 18 : Math.max(13, h.length + 2),
  }));
  return ws;
}

export function exportTransferSheetExcel(
  students: ComputedStudent[],
  settings: AppSettings
): void {
  const wb = XLSX.utils.book_new();
  const sorted = [...students].sort(
    (a, b) => b.combinedAverage100 - a.combinedAverage100 || a.fullName.localeCompare(b.fullName)
  );

  const headerRows = buildProtocolHeaderRows(
    settings,
    'Transfer Sheet & Roster (Sem 1 60%/40% + Sem 2 60%/40% + Average 100%)',
    sorted.length
  );
  const colHeaders = [
    'Lakk.',
    'National ID',
    'Koodii',
    'Maqaa Barataa',
    'Sem 1 (60%)',
    'Sem 1 (40%)',
    'Sem 1 Total (100%)',
    'Sem 2 (60%)',
    'Sem 2 (40%)',
    'Sem 2 Total (100%)',
    'Average (100%)',
    'Grade',
    'Haala',
  ];

  const dataRows = sorted.map((s, idx) => [
    idx + 1,
    s.nationalId,
    s.studentCode,
    s.fullName,
    s.sem1.total60,
    s.sem1.final40,
    s.sem1.total100,
    s.sem2.total60,
    s.sem2.final40,
    s.sem2.total100,
    s.combinedAverage100,
    s.combinedAverage100 >= 85
      ? 'A'
      : s.combinedAverage100 >= 70
        ? 'B'
        : s.combinedAverage100 >= 50
          ? 'C'
          : s.combinedAverage100 >= 40
            ? 'D'
            : 'F',
    s.combinedAverage100 >= 50 ? 'Darbeera (Promoted)' : 'Xiyyeeffannoo Barbaada',
  ]);

  const footerRows = buildProtocolFooterRows(sorted, settings);
  const transferWs = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows, ...footerRows]);
  transferWs['!cols'] = colHeaders.map((h) => ({
    wch: h === 'Maqaa Barataa' ? 28 : h === 'National ID' ? 18 : Math.max(14, h.length + 2),
  }));
  XLSX.utils.book_append_sheet(wb, transferWs, 'Transfer Sheet (60-40-100)');
  XLSX.utils.book_append_sheet(wb, buildSemesterDetailSheet(sorted, settings, 1), 'Semester 1 (60+40=100)');
  XLSX.utils.book_append_sheet(wb, buildSemesterDetailSheet(sorted, settings, 2), 'Semester 2 (60+40=100)');

  const safeSubject = settings.subjectName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20) || 'MiteEco';
  XLSX.writeFile(wb, `MiteEco_Transfer_Sheet_${safeSubject}.xlsx`);
}

export function exportStudentStoryExcel(
  studentName: string,
  nationalId: string,
  stories: StudentStory[],
  settings: AppSettings
): void {
  const headerRows = buildProtocolHeaderRows(
    settings,
    `Student Conduct & Story Record (${nationalId})`,
    stories.length
  );
  const colHeaders = [
    'Lakk.',
    'National ID',
    'Maqaa Barataa',
    'Gosa Seenaa',
    'Mata Duree',
    'Ibsa Guutuu',
    'Guyyaa',
    'Bara Barnootaa',
    'Kan Galmeesse',
  ];
  const dataRows =
    stories.length === 0
      ? [
          [
            1,
            nationalId,
            studentName,
            'Seenaa Gaarii (Default)',
            'Naamusa Gaarii',
            "Barataan kun seenaa badaa tokkoyyuu hin qabu; amala gaariidhaan barnoota isaa hordofeera.",
            settings.reportDate || new Date().toISOString().slice(0, 10),
            settings.academicYear,
            settings.teacherName || 'Admin',
          ],
        ]
      : stories.map((st, idx) => [
          idx + 1,
          st.nationalId,
          st.studentName,
          st.type === 'good' ? 'Seenaa Gaarii (Good)' : 'Seenaa Badaa (Notice)',
          st.title,
          st.description,
          st.incidentDate,
          st.academicYear,
          st.authorName,
        ]);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows]);
  ws['!cols'] = colHeaders.map((h) => ({
    wch: h === 'Ibsa Guutuu' ? 42 : h === 'Maqaa Barataa' ? 24 : 18,
  }));
  XLSX.utils.book_append_sheet(wb, ws, 'Student Story');
  XLSX.writeFile(wb, `MiteEco_Student_Story_${nationalId.replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
}

export function exportRosterExcel(
  students: ComputedStudent[],
  attendance: AttendanceRecord[],
  settings: AppSettings,
  lang = 'om'
): void {
  const wb = XLSX.utils.book_new();
  const stream = settings.activeStream || 'grade10';
  const subjects =
    settings.subjectsByStream?.[stream] || DEFAULT_FINFINNEE_CURRICULUM[stream].subjects;

  const sorted = [...students].sort(
    (a, b) => b.combinedAverage100 - a.combinedAverage100 || a.rank - b.rank
  );
  const headerRows = buildProtocolHeaderRows(
    settings,
    'Official Addis Ababa / Finfinnee Student Roster (Conduct, Absences & Notes)',
    sorted.length
  );

  const colHeaders = [
    'Lakk.',
    'National ID',
    'Maqaa Barataa',
    'Saala (M/F)',
    'Sem 1 (100%)',
    'Amala Sem 1 (A-D)',
    'Hafe Sem 1 (Days)',
    'Sem 2 (100%)',
    'Amala Sem 2 (A-D)',
    'Hafe Sem 2 (Days)',
    'Total Absent Days',
    'Average (100%)',
    ...subjects.map((sub) => getSubjectDisplayName(sub, lang)),
    'Dabalata (Add Notes)',
  ];

  const dataRows = sorted.map((s, idx) => {
    const autoAbsences = attendance.filter(
      (a) => a.studentId === s.id && a.status === 'absent'
    ).length;
    const abs1 = s.absencesSem1 ?? 0;
    const abs2 = s.absencesSem2 ?? 0;
    const totalAbs = abs1 + abs2 > 0 ? abs1 + abs2 : autoAbsences;
    return [
      idx + 1,
      s.nationalId,
      s.fullName,
      s.gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)',
      s.sem1.total100,
      s.conductSem1 || 'A',
      abs1,
      s.sem2.total100,
      s.conductSem2 || 'A',
      abs2,
      totalAbs,
      s.combinedAverage100,
      ...subjects.map((sub) => Number(s.subjectScores?.[sub.id]) || 0),
      (s.rosterNotes || []).join(' | '),
    ];
  });

  const footerRows = buildProtocolFooterRows(sorted, settings);
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, colHeaders, ...dataRows, ...footerRows]);
  ws['!cols'] = colHeaders.map((h) => ({
    wch: h === 'Maqaa Barataa' ? 26 : h.includes('Notes') ? 32 : 16,
  }));
  XLSX.utils.book_append_sheet(wb, ws, 'Official Roster');

  // Second sheet: Roster 1, 2, 3 Vertical Subject Breakdown per Student
  const verticalHeaderRows = buildProtocolHeaderRows(
    settings,
    'Roster Vertical (1, 2, 3 Subject Breakdown: Sem 1 · Sem 2 · Average)',
    sorted.length
  );
  const verticalCols = [
    'Lakk. Gosa',
    'National ID',
    'Maqaa Barataa',
    'Saala (M/F)',
    'Gosa Barnootaa (Subject)',
    'Semester 1ffaa',
    'Semester 2ffaa',
    'Average',
    'Amala Sem 1 / Sem 2',
  ];
  const verticalRows: (string | number)[][] = [];
  for (const s of sorted) {
    const streamKey = s.stream || stream;
    const stuSubjects =
      settings.subjectsByStream?.[streamKey] ||
      DEFAULT_FINFINNEE_CURRICULUM[streamKey]?.subjects ||
      subjects;

    verticalRows.push([
      'BARATAA',
      s.nationalId,
      s.fullName,
      s.gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)',
      `Subject Summary (${stuSubjects.length} subjects)`,
      s.sem1.total100,
      s.sem2.total100,
      s.effectiveAverage100,
      `${s.conductSem1 || 'A'} / ${s.conductSem2 || '-'}`,
    ]);

    stuSubjects.forEach((sub, subIdx) => {
      const s1Val = s.subjectScoresSem1?.[sub.id];
      const s2Val = s.subjectScoresSem2?.[sub.id];
      const hasS1 = typeof s1Val === 'number' && !Number.isNaN(s1Val);
      const hasS2 = typeof s2Val === 'number' && !Number.isNaN(s2Val);
      const fallbackSub = s.subjectScores?.[sub.id];
      const avgVal =
        hasS1 && hasS2
          ? Math.round(((s1Val + s2Val) / 2) * 10) / 10
          : hasS1
            ? s1Val
            : hasS2
              ? s2Val
              : typeof fallbackSub === 'number'
                ? fallbackSub
                : 0;
      verticalRows.push([
        subIdx + 1,
        s.nationalId,
        s.fullName,
        s.gender === 'F' ? 'F' : 'M',
        getSubjectDisplayName(sub, lang),
        hasS1 ? s1Val : '-',
        hasS2 ? s2Val : '-',
        avgVal,
        `${s.conductSem1 || 'A'} / ${s.conductSem2 || '-'}`,
      ]);
    });
    verticalRows.push([]);
  }

  const wsVertical = XLSX.utils.aoa_to_sheet([
    ...verticalHeaderRows,
    verticalCols,
    ...verticalRows,
    ...footerRows,
  ]);
  wsVertical['!cols'] = verticalCols.map((h) => ({
    wch: h.includes('Maqaa') || h.includes('Subject') ? 28 : 16,
  }));
  XLSX.utils.book_append_sheet(wb, wsVertical, 'Roster 1,2,3 (Vertical)');

  XLSX.writeFile(wb, `MiteEco_Official_Roster_${settings.academicYear.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function getQaccessaMetricValue(
  s: ComputedStudent,
  basis: QaccessaConfig['basis']
): number {
  if (basis === 'gradebook_pct') return s.percentage;
  if (basis === 'gradebook_total') return s.total;
  if (basis === 'sem1') return s.sem1.total100;
  if (basis === 'sem2') return s.sem2.total100;
  if (basis === 'combined') return s.combinedAverage100;
  return s.effectiveAverage100;
}

export function exportQaccessaExcel(
  students: ComputedStudent[],
  qaccessaCfg: QaccessaConfig,
  settings: AppSettings,
  basisLabel: string
): void {
  const wb = XLSX.utils.book_new();
  const metricOf = (s: ComputedStudent) => getQaccessaMetricValue(s, qaccessaCfg.basis);

  const sorted = [...students].sort((a, b) => metricOf(b) - metricOf(a) || a.fullName.localeCompare(b.fullName));
  const passList = sorted.filter((s) => metricOf(s) >= qaccessaCfg.passMark);
  const belowList = sorted.filter((s) => metricOf(s) < qaccessaCfg.passMark);
  const rangeMin = Math.min(qaccessaCfg.rangeMin, qaccessaCfg.rangeMax);
  const rangeMax = Math.max(qaccessaCfg.rangeMin, qaccessaCfg.rangeMax);
  const rangeList = sorted.filter((s) => {
    const val = metricOf(s);
    return val >= rangeMin && val <= rangeMax;
  });

  const males = sorted.filter((s) => (s.gender || 'M') === 'M');
  const females = sorted.filter((s) => s.gender === 'F');
  const passMales = passList.filter((s) => (s.gender || 'M') === 'M');
  const passFemales = passList.filter((s) => s.gender === 'F');
  const belowMales = belowList.filter((s) => (s.gender || 'M') === 'M');
  const belowFemales = belowList.filter((s) => s.gender === 'F');
  const rangeMales = rangeList.filter((s) => (s.gender || 'M') === 'M');
  const rangeFemales = rangeList.filter((s) => s.gender === 'F');

  const avgOf = (list: ComputedStudent[]) =>
    list.length > 0
      ? Math.round((list.reduce((sum, s) => sum + metricOf(s), 0) / list.length) * 10) / 10
      : 0;
  const pctOf = (part: number, total: number) =>
    total > 0 ? Math.round((part / total) * 1000) / 10 : 0;

  const summaryHeader = buildProtocolHeaderRows(
    settings,
    `Qaccessa Analytics (${basisLabel} · Pass Mark: ${qaccessaCfg.passMark})`,
    sorted.length
  );
  const summaryRows: (string | number)[][] = [
    ['QACCESSA SUMMARY (DHIIRA & DHALAA SPLIT)', 'Total', 'Dhiira (M)', 'Dhalaa (F)', 'Rate (%)'],
    [
      'Barattoota Waliigalaa (Total Students)',
      sorted.length,
      males.length,
      females.length,
      '100%',
    ],
    [
      `Qabxii Darbiinsaa Kan Fidan (>= ${qaccessaCfg.passMark})`,
      passList.length,
      passMales.length,
      passFemales.length,
      `${pctOf(passList.length, sorted.length)}%`,
    ],
    [
      `Qabxii Darbiinsaa Gadi (< ${qaccessaCfg.passMark})`,
      belowList.length,
      belowMales.length,
      belowFemales.length,
      `${pctOf(belowList.length, sorted.length)}%`,
    ],
    [
      `Custom Query Range (${rangeMin} – ${rangeMax})`,
      rangeList.length,
      rangeMales.length,
      rangeFemales.length,
      `${pctOf(rangeList.length, sorted.length)}%`,
    ],
    [
      'Giddugaleessa Qabxii (Average)',
      avgOf(sorted),
      avgOf(males),
      avgOf(females),
      '-',
    ],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet([
    ...summaryHeader,
    ...summaryRows,
    ...buildProtocolFooterRows(sorted, settings),
  ]);
  wsSummary['!cols'] = [{ wch: 44 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Qaccessa Summary (M & F)');

  const buildListSheet = (
    list: ComputedStudent[],
    title: string,
    emptyText: string
  ) => {
    const hRows = buildProtocolHeaderRows(settings, title, list.length);
    const cols = [
      'Lakk.',
      'National ID',
      'Maqaa Barataa',
      'Saala (M/F)',
      'Gradebook Total',
      'Gradebook %',
      'Sem 1 (100%)',
      'Sem 2 (100%)',
      'Effective Avg',
      `Qabxii Qaccessa (${basisLabel})`,
      'Haala Darbiinsaa',
    ];
    const rows =
      list.length === 0
        ? [[emptyText]]
        : list.map((s, idx) => {
            const val = metricOf(s);
            return [
              idx + 1,
              s.nationalId,
              s.fullName,
              s.gender === 'F' ? 'Dhalaa (F)' : 'Dhiira (M)',
              s.total,
              s.percentage,
              s.sem1.total100,
              s.sem2.total100,
              s.effectiveAverage100,
              val,
              val >= qaccessaCfg.passMark
                ? `Darbeera (>= ${qaccessaCfg.passMark})`
                : `Gadi (< ${qaccessaCfg.passMark})`,
            ];
          });
    const ws = XLSX.utils.aoa_to_sheet([
      ...hRows,
      cols,
      ...rows,
      ...buildProtocolFooterRows(list, settings),
    ]);
    ws['!cols'] = cols.map((c) => ({
      wch: c === 'Maqaa Barataa' ? 28 : c.includes('Haala') ? 22 : 16,
    }));
    return ws;
  };

  XLSX.utils.book_append_sheet(
    wb,
    buildListSheet(
      passList,
      `Barattoota Qabxii Darbiinsaa Fidan (>= ${qaccessaCfg.passMark})`,
      `Barataan ${qaccessaCfg.passMark} fi isaa ol fide hin jiru.`
    ),
    'Darban (>= PassMark)'
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildListSheet(
      belowList,
      `Barattoota Qabxii Darbiinsaa Gadi (< ${qaccessaCfg.passMark})`,
      `Barataan ${qaccessaCfg.passMark} gadi fide hin jiru.`
    ),
    'Gadi (< PassMark)'
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildListSheet(
      rangeList,
      `Custom Query Range (${rangeMin} – ${rangeMax})`,
      `Barataan ${rangeMin} hanga ${rangeMax} gidduutti argamu hin jiru.`
    ),
    'Custom Range Query'
  );

  XLSX.writeFile(
    wb,
    `MiteEco_Qaccessa_${qaccessaCfg.passMark}_${settings.academicYear.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`
  );
}

export async function parseExcelUpload(file: File): Promise<{
  rows: ParsedStudentRow[];
  hasNationalIdColumn: boolean;
}> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) return { rows: [], hasNationalIdColumn: false };

  const ws = wb.Sheets[firstSheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  if (json.length === 0) return { rows: [], hasNationalIdColumn: false };

  const sampleKeys = Object.keys(json[0]);
  const nidKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('national') || lower.includes('eenyummaa') || lower === 'nid' || lower === 'id';
  });
  const nameKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('maqaa') || lower.includes('name') || lower.includes('student');
  });
  const genderKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('saala') || lower.includes('gender') || lower === 'sex' || lower === 'm/f';
  });
  const conductKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('amala') || lower.includes('conduct');
  });
  const absKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('absent') || lower.includes('hafe');
  });
  const noteKey = sampleKeys.find((k) => {
    const lower = k.toLowerCase();
    return lower.includes('note') || lower.includes('dabalata') || lower.includes('remark');
  });

  const ignoreKeys = new Set(
    [
      nidKey,
      nameKey,
      genderKey,
      conductKey,
      absKey,
      noteKey,
      'Lakk.',
      'No',
      'No.',
      '#',
      'Koodii',
      "Ida'ama",
      'Total',
      'Dhibbeentaa (%)',
      'Qabxii',
      'Sadarkaa',
      'Ramaddii',
      'Haala',
      'Haala (Provisional)',
    ].filter(Boolean) as string[]
  );

  const rows: ParsedStudentRow[] = [];
  for (const row of json) {
    const rawName = nameKey ? String(row[nameKey] || '').trim() : String(Object.values(row)[0] || '').trim();
    if (!rawName) continue;
    const rawNid = nidKey ? String(row[nidKey] || '').trim() : '';
    const parsedGender = genderKey ? normalizeGenderToken(String(row[genderKey] || '')) : undefined;
    const rawCond = conductKey ? String(row[conductKey] || '').trim().toUpperCase() : '';
    const parsedCond = (['A', 'B', 'C', 'D'].includes(rawCond) ? rawCond : undefined) as ConductGrade | undefined;
    const parsedAbs = absKey && String(row[absKey] || '').trim() !== '' ? Number(row[absKey]) : undefined;
    const parsedNote = noteKey ? String(row[noteKey] || '').trim() : undefined;

    const parsedScores: number[] = [];
    for (const key of sampleKeys) {
      if (ignoreKeys.has(key)) continue;
      const val = Number(row[key]);
      if (!Number.isNaN(val) && String(row[key]).trim() !== '') {
        parsedScores.push(val);
      }
    }
    rows.push({
      fullName: rawName,
      nationalId: rawNid || undefined,
      gender: parsedGender,
      conductSem1: parsedCond,
      absences: parsedAbs !== undefined && !Number.isNaN(parsedAbs) ? parsedAbs : undefined,
      rosterNote: parsedNote || undefined,
      parsedScores,
    });
  }

  return { rows, hasNationalIdColumn: Boolean(nidKey) };
}

export function exportEducationLevelExcel(
  streamKey: GradeStreamKey,
  subjects: SubjectItem[],
  rows: Array<{
    student: ComputedStudent;
    total: number;
    maxTotal: number;
    averagePct: number;
    grade: string;
    rank: number;
    scores: Record<string, number>;
  }>,
  settings: AppSettings,
  lang: string,
  levelNote?: string
): void {
  const def = DEFAULT_FINFINNEE_CURRICULUM[streamKey];
  const levelLabel = def?.labelOm || streamKey;
  const headerRows = buildProtocolHeaderRows(
    settings,
    `${levelLabel} (${subjects.length} Subjects)`,
    rows.length
  );

  const tableHeader = [
    '#',
    'National ID',
    'Maqaa Barataa',
    'Saala (M/F)',
    ...subjects.map((sub) => `${getSubjectDisplayName(sub, lang)} (/${sub.maxScore})`),
    `Ida'ama (/${rows[0]?.maxTotal ?? subjects.reduce((a, s) => a + s.maxScore, 0)})`,
    'Average (%)',
    'Grade',
    'Rank',
  ];

  const dataRows = rows.map((r, idx) => [
    idx + 1,
    r.student.nationalId,
    r.student.fullName,
    r.student.gender === 'F' ? 'F (Dhalaa)' : 'M (Dhiira)',
    ...subjects.map((sub) => Number(r.scores[sub.id]) || 0),
    r.total,
    `${r.averagePct}%`,
    r.grade,
    `#${r.rank}`,
  ]);

  const maleRows = rows.filter((r) => (r.student.gender || 'M') === 'M');
  const femaleRows = rows.filter((r) => r.student.gender === 'F');
  const mAvg =
    maleRows.length > 0
      ? Math.round((maleRows.reduce((s, r) => s + r.averagePct, 0) / maleRows.length) * 10) / 10
      : 0;
  const fAvg =
    femaleRows.length > 0
      ? Math.round((femaleRows.reduce((s, r) => s + r.averagePct, 0) / femaleRows.length) * 10) / 10
      : 0;

  const footer = [
    [],
    ['SUMMARY BY LEVEL & GENDER (DHIIRA / DHALAA)'],
    ['Baay\'ina Barattootaa', rows.length, 'Dhiira (M)', maleRows.length, `Avg: ${mAvg}%`, 'Dhalaa (F)', femaleRows.length, `Avg: ${fAvg}%`],
    ...(levelNote ? [['Hubachiisa Barbaachisaa', levelNote]] : []),
  ];

  const ws = XLSX.utils.aoa_to_sheet([...headerRows, tableHeader, ...dataRows, ...footer]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (def?.shortLabelOm || streamKey).slice(0, 28));
  const dateStr = (settings.reportDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  XLSX.writeFile(wb, `Mite-Eco-${streamKey}-${dateStr}.xlsx`);
}

