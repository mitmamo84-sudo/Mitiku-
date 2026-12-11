export type BuiltinLang = 'om' | 'en' | 'am';

export interface CustomLanguage {
  code: string;
  name: string;
  labels: Partial<Record<TranslationKey, string>>;
}

export type TranslationKey =
  | 'appName'
  | 'gradebook'
  | 'roster'
  | 'qaccessa'
  | 'transferSheet'
  | 'categoriesExcel'
  | 'certificateCard'
  | 'endCertificate'
  | 'studentStory'
  | 'curriculumFinfinnee'
  | 'registrationStudent'
  | 'sourceMenu'
  | 'securityMenu'
  | 'systemMenu'
  | 'appMenu'
  | 'linkMenu'
  | 'protocolMenu'
  | 'calendarMenu'
  | 'attendanceActivity'
  | 'teachersCounts'
  | 'status'
  | 'chat'
  | 'errorReports'
  | 'credentials'
  | 'labirar'
  | 'useMenu'
  | 'bankTelebirr'
  | 'settings'
  | 'logout'
  | 'exportProvisionalExcel'
  | 'pasteNamesScores'
  | 'addSingleStudent'
  | 'loadSample'
  | 'all'
  | 'offlineMode'
  | 'onlineMode'
  | 'syncNow'
  | 'languageLabel'
  | 'addLanguage'
  | 'printCertificate'
  | 'studentPortal'
  | 'parentPortal'
  | 'myScores'
  | 'myCertificate'
  | 'reportError'
  | 'onlineAttendance'
  | 'statusProfile'
  | 'copyAppLink'
  | 'allHistoryMenu'
  | 'editAllMenu'
  | 'nidMenu'
  | 'recordEventMenu'
  | 'appEnterMenu'
  | 'funnyMenu'
  | 'neteMenu'
  | 'storeUserMenu'
  | 'profileEditMenu'
  | 'sufficientMenu'
  | 'updateMenu'
  | 'aboutMenu';

const OM_DICT: Record<TranslationKey, string> = {
  appName: 'Winner Country',
  gradebook: 'Gabatee Qabxii',
  roster: 'Roster',
  qaccessa: 'Qaccessa',
  transferSheet: 'Transfer Sheet',
  categoriesExcel: 'Addaan Baasuu & Excel',
  certificateCard: 'Kaardii & Certificate',
  endCertificate: 'The end Certificate',
  studentStory: 'Student Story',
  curriculumFinfinnee: 'Sadarkaa Barnootaa (KG–PhD)',
  registrationStudent: 'Registration Student',
  sourceMenu: 'Source',
  securityMenu: 'Security',
  systemMenu: 'System',
  appMenu: 'App',
  linkMenu: 'Link',
  protocolMenu: 'Protocol & Audit',
  calendarMenu: 'Kalendarii & Beeksisa',
  attendanceActivity: 'Hirmaannaa & Sochii',
  teachersCounts: 'Barsiisota & Baay\'ina',
  status: 'Status',
  chat: 'Chatti',
  errorReports: 'Komii / Dogongora',
  credentials: 'Eenyummaa Barataa & Maatii',
  labirar: 'Labirar',
  useMenu: 'Use',
  bankTelebirr: 'Bank Account & Tele Birr',
  settings: 'Setting',
  logout: 'Logout (Ba\'i)',
  exportProvisionalExcel: 'Excel Provisional Buufadhu',
  pasteNamesScores: 'Maqaa & Qabxii Copy-Paste Galchi',
  addSingleStudent: 'Barataa Tokko Dabali',
  loadSample: 'Fakkeenya Barattootaa 10 Galchi',
  all: 'Hunduma',
  offlineMode: 'Offline Hojjechaa Jira',
  onlineMode: 'Online',
  syncNow: 'Walitti Qabsiisi (Sync)',
  languageLabel: 'Afaan / Language',
  addLanguage: '+ Afaan Haaraa Dabali',
  printCertificate: 'Certificate Maxxansi / PDF',
  studentPortal: 'Portaalii Barataa',
  parentPortal: 'Portaalii Maatii',
  myScores: 'Qabxii Koo',
  myCertificate: 'Certificate Koo',
  reportError: 'Dogongora Kennadhu',
  onlineAttendance: 'Hirmaannaa Online',
  statusProfile: 'Status & Eenyummaa',
  copyAppLink: 'Link Winner Country Copy Godhi',
  allHistoryMenu: 'All History',
  editAllMenu: 'Edit All',
  nidMenu: 'NID (National ID)',
  recordEventMenu: 'Record Event',
  appEnterMenu: 'App Enter',
  funnyMenu: 'Funny',
  neteMenu: 'Nete',
  storeUserMenu: 'Store User',
  profileEditMenu: 'Profile Edit',
  sufficientMenu: 'Sufficient',
  updateMenu: 'Update',
  aboutMenu: 'About',
};

const EN_DICT: Record<TranslationKey, string> = {
  appName: 'Winner Country',
  gradebook: 'Score Gradebook',
  roster: 'Roster',
  qaccessa: 'Qaccessa',
  transferSheet: 'Transfer Sheet',
  categoriesExcel: 'Categorize & Excel',
  certificateCard: 'Report Card & Certificate',
  endCertificate: 'The end Certificate',
  studentStory: 'Student Story',
  curriculumFinfinnee: 'Education Levels (KG–PhD)',
  registrationStudent: 'Registration Student',
  sourceMenu: 'Source',
  securityMenu: 'Security',
  systemMenu: 'System',
  appMenu: 'App',
  linkMenu: 'Link',
  protocolMenu: 'Protocol & Audit',
  calendarMenu: 'Calendar & Circulars',
  attendanceActivity: 'Attendance & Activity',
  teachersCounts: 'Teachers & Counts',
  status: 'Status & Analytics',
  chat: 'Chat & Notices',
  errorReports: 'Error Reports',
  credentials: 'Student & Parent Logins',
  labirar: 'Labirar',
  useMenu: 'Use',
  bankTelebirr: 'Bank Account & Tele Birr',
  settings: 'Settings',
  logout: 'Logout',
  exportProvisionalExcel: 'Download Provisional Excel',
  pasteNamesScores: 'Copy-Paste Names & Scores',
  addSingleStudent: 'Add Student',
  loadSample: 'Load 10 Sample Students',
  all: 'All',
  offlineMode: 'Working Offline (Saved Locally)',
  onlineMode: 'Online',
  syncNow: 'Sync Offline Changes',
  languageLabel: 'Language',
  addLanguage: '+ Add Language',
  printCertificate: 'Print / PDF Certificate',
  studentPortal: 'Student Portal',
  parentPortal: 'Parent Portal',
  myScores: 'My Scores',
  myCertificate: 'My Certificate',
  reportError: 'Report Score Error',
  onlineAttendance: 'Online Attendance',
  statusProfile: 'Status & Profile',
  copyAppLink: 'Copy Winner Country Link',
  allHistoryMenu: 'All History',
  editAllMenu: 'Edit All',
  nidMenu: 'NID (National ID)',
  recordEventMenu: 'Record Event',
  appEnterMenu: 'App Enter',
  funnyMenu: 'Funny',
  neteMenu: 'Nete',
  storeUserMenu: 'Store User',
  profileEditMenu: 'Profile Edit',
  sufficientMenu: 'Sufficient (Quality & Audit)',
  updateMenu: 'Update',
  aboutMenu: 'About',
};

const AM_DICT: Record<TranslationKey, string> = {
  appName: 'Winner Country',
  gradebook: 'የውጤት ሰንጠረዥ',
  roster: 'Roster (ሮስተር)',
  qaccessa: 'Qaccessa (ማለፊያ ትንተና)',
  transferSheet: 'Transfer Sheet (ማጠቃለያ)',
  categoriesExcel: 'መለያ እና Excel',
  certificateCard: 'ሰርተፍኬት እና ካርድ',
  endCertificate: 'The end Certificate',
  studentStory: 'Student Story (ታሪክ)',
  curriculumFinfinnee: 'የትምህርት ደረጃዎች (KG–PhD)',
  registrationStudent: 'Registration Student (የተማሪ ምዝገባ)',
  sourceMenu: 'Source (የፕሮግራም ምንጭ)',
  securityMenu: 'Security (ደህንነት)',
  systemMenu: 'System (ሲስተም)',
  appMenu: 'App (መተግበሪያ)',
  linkMenu: 'Link (ሊንክ)',
  protocolMenu: 'Protocol (ፕሮቶኮል እና ኦዲት)',
  calendarMenu: 'ካላንደር እና ማስታወቂያ',
  attendanceActivity: 'ክትትል እና እንቅስቃሴ',
  teachersCounts: 'መምህራን እና ብዛት',
  status: 'ሁኔታ (Status)',
  chat: 'ውይይት (Chat)',
  errorReports: 'የውጤት ስህተት ሪፖርት',
  credentials: 'የተማሪ እና የወላጅ መግቢያ',
  labirar: 'Labirar (ቤተ-መጽሐፍት)',
  useMenu: 'Use (የተጠቃሚ ፈቃድ)',
  bankTelebirr: 'ባንክ እና Tele Birr',
  settings: 'ቅንብር (Settings)',
  logout: 'ውጣ (Logout)',
  exportProvisionalExcel: 'ጊዜያዊ Excel አውርድ',
  pasteNamesScores: 'ስም እና ውጤት Copy-Paste አስገባ',
  addSingleStudent: 'አንድ ተማሪ ጨምር',
  loadSample: '10 የናሙና ተማሪዎች አስገባ',
  all: 'ሁሉም',
  offlineMode: 'ከመስመር ውጭ (Offline) በመስራት ላይ',
  onlineMode: 'መስመር ላይ (Online)',
  syncNow: 'ውሂብ አዋህድ (Sync)',
  languageLabel: 'ቋንቋ (Language)',
  addLanguage: '+ ቋንቋ ጨምር',
  printCertificate: 'ሰርተፍኬት አትም / PDF',
  studentPortal: 'የተማሪ ገጽ',
  parentPortal: 'የወላጅ ገጽ',
  myScores: 'ውጤቴ',
  myCertificate: 'ሰርተፍኬቴ',
  reportError: 'ስህተት አሳውቅ',
  onlineAttendance: 'የኦንላይን ክትትል',
  statusProfile: 'ሁኔታ እና መገለጫ',
  copyAppLink: 'የWinner Country ሊንክ ቅዳ',
  allHistoryMenu: 'All History (ሙሉ ታሪክ)',
  editAllMenu: 'Edit All (ሁሉን አስተካክል)',
  nidMenu: 'NID (ብሔራዊ መታወቂያ)',
  recordEventMenu: 'Record Event (ክስተቶች)',
  appEnterMenu: 'App Enter (የመግቢያ ማንቂያ)',
  funnyMenu: 'Funny (መዝናኛ እና AI)',
  neteMenu: 'Nete (ማስታወሻ)',
  storeUserMenu: 'Store User (ተጠቃሚ መዝገብ)',
  profileEditMenu: 'Profile Edit (መገለጫ አስተካክል)',
  sufficientMenu: 'Sufficient (ብቃት እና ፀረ-ሙስና)',
  updateMenu: 'Update (አፕ አዘምን)',
  aboutMenu: 'About (ስለ መተግበሪያው)',
};

export function translate(
  langCode: string,
  key: TranslationKey,
  customLanguages: CustomLanguage[] = []
): string {
  if (langCode === 'om') return OM_DICT[key];
  if (langCode === 'en') return EN_DICT[key];
  if (langCode === 'am') return AM_DICT[key];
  const found = customLanguages.find((c) => c.code === langCode);
  if (found && found.labels[key]) {
    return found.labels[key]!;
  }
  return EN_DICT[key];
}

export const TRANSLATION_KEYS_FOR_EDITOR: { key: TranslationKey; hint: string }[] = [
  { key: 'gradebook', hint: 'Score Gradebook' },
  { key: 'roster', hint: 'Roster' },
  { key: 'qaccessa', hint: 'Qaccessa (Qachessa)' },
  { key: 'transferSheet', hint: 'Transfer Sheet' },
  { key: 'categoriesExcel', hint: 'Categorize & Excel' },
  { key: 'endCertificate', hint: 'The end Certificate' },
  { key: 'studentStory', hint: 'Student Story' },
  { key: 'curriculumFinfinnee', hint: 'Sadarkaa Barnootaa (KG-PhD)' },
  { key: 'registrationStudent', hint: 'Registration Student' },
  { key: 'sourceMenu', hint: 'Source' },
  { key: 'securityMenu', hint: 'Security' },
  { key: 'systemMenu', hint: 'System' },
  { key: 'appMenu', hint: 'App' },
  { key: 'linkMenu', hint: 'Link' },
  { key: 'protocolMenu', hint: 'Protocol & Audit' },
  { key: 'calendarMenu', hint: 'Calendar & Circulars' },
  { key: 'attendanceActivity', hint: 'Attendance & Activity' },
  { key: 'teachersCounts', hint: 'Teachers & Counts' },
  { key: 'status', hint: 'Status' },
  { key: 'chat', hint: 'Chat' },
  { key: 'errorReports', hint: 'Error Reports' },
  { key: 'labirar', hint: 'Labirar (Library)' },
  { key: 'useMenu', hint: 'Use (Roles)' },
  { key: 'bankTelebirr', hint: 'Bank Account & Tele Birr' },
  { key: 'allHistoryMenu', hint: 'All History' },
  { key: 'editAllMenu', hint: 'Edit All' },
  { key: 'nidMenu', hint: 'NID' },
  { key: 'recordEventMenu', hint: 'Record Event' },
  { key: 'appEnterMenu', hint: 'App Enter' },
  { key: 'funnyMenu', hint: 'Funny' },
  { key: 'neteMenu', hint: 'Nete' },
  { key: 'storeUserMenu', hint: 'Store User' },
  { key: 'profileEditMenu', hint: 'Profile Edit' },
  { key: 'sufficientMenu', hint: 'Sufficient (Competency & Anti-Corruption)' },
  { key: 'updateMenu', hint: 'Update' },
  { key: 'aboutMenu', hint: 'About' },
  { key: 'settings', hint: 'Settings' },
  { key: 'logout', hint: 'Logout' },
];
