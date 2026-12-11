export type GradeStreamKey =
  | 'kg'
  | 'primary_1_4'
  | 'primary_5_6'
  | 'middle_7_8'
  | 'grade9'
  | 'grade10'
  | 'grade11_natural'
  | 'grade11_social'
  | 'grade12_natural'
  | 'grade12_social'
  | 'tvet_certificate'
  | 'diploma'
  | 'degree'
  | 'masters'
  | 'doctorate';

export type EducationCategory =
  | 'pre_primary'
  | 'primary'
  | 'middle'
  | 'high_school'
  | 'tvet_diploma'
  | 'higher_ed';

export interface SubjectItem {
  id: string;
  nameOm: string;
  nameEn: string;
  nameAm: string;
  maxScore: number;
}

export interface StreamDefinition {
  key: GradeStreamKey;
  category: EducationCategory;
  labelOm: string;
  labelEn: string;
  labelAm: string;
  shortLabelOm: string;
  importantNoteOm: string;
  importantNoteEn: string;
  subjects: SubjectItem[];
}

const KG_SUBJECTS: SubjectItem[] = [
  { id: 'sub_kg_lang', nameOm: 'Afaan Dhalootaa fi Dubbisuu', nameEn: 'Mother Tongue & Pre-Reading', nameAm: 'የአፍ መፍቻ ቋንቋ', maxScore: 100 },
  { id: 'sub_kg_en', nameOm: 'Afaan Ingilizii Jalqabaa', nameEn: 'Early English & Phonics', nameAm: 'መሠረታዊ እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_kg_math', nameOm: 'Herrega Jalqabaa (Lakkoofsa)', nameEn: 'Pre-Mathematics & Counting', nameAm: 'መሠረታዊ ሂሳብ', maxScore: 100 },
  { id: 'sub_kg_env', nameOm: 'Beekumsa Naannoo', nameEn: 'Environmental Awareness', nameAm: 'የአካባቢ እውቀት', maxScore: 100 },
  { id: 'sub_kg_art', nameOm: 'Aartii, Halluu fi Fakkii', nameEn: 'Art, Drawing & Creativity', nameAm: 'ስነ ጥበብ እና ስዕል', maxScore: 100 },
  { id: 'sub_kg_play', nameOm: 'Taphaa fi Guddina Qaamaa', nameEn: 'Motor Skills & Physical Play', nameAm: 'ጨዋታ እና የአካል ብቃት', maxScore: 100 },
];

const PRIMARY_1_4_SUBJECTS: SubjectItem[] = [
  { id: 'sub_ao', nameOm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameAm: 'አፋን ኦሮሞ', maxScore: 100 },
  { id: 'sub_am', nameOm: 'Afaan Amaaraa', nameEn: 'Amharic', nameAm: 'አማርኛ', maxScore: 100 },
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega', nameEn: 'Mathematics', nameAm: 'ሂሳብ', maxScore: 100 },
  { id: 'sub_env', nameOm: 'Saayinsii Naannoo', nameEn: 'Environmental Science', nameAm: 'የአካባቢ ሳይንስ', maxScore: 100 },
  { id: 'sub_art', nameOm: 'Aartii fi Muuziqaa', nameEn: 'Performing & Visual Arts', nameAm: 'ስነ ጥበብ', maxScore: 100 },
  { id: 'sub_hpe', nameOm: 'Barnoota Qaamaa (HPE)', nameEn: 'Health & Physical Education', nameAm: 'የሰውነት ማጎልመሻ', maxScore: 100 },
];

const PRIMARY_5_6_SUBJECTS: SubjectItem[] = [
  { id: 'sub_ao', nameOm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameAm: 'አፋን ኦሮሞ', maxScore: 100 },
  { id: 'sub_am', nameOm: 'Afaan Amaaraa', nameEn: 'Amharic', nameAm: 'አማርኛ', maxScore: 100 },
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega', nameEn: 'Mathematics', nameAm: 'ሂሳብ', maxScore: 100 },
  { id: 'sub_gs', nameOm: 'Saayinsii Waliigalaa', nameEn: 'General Science', nameAm: 'አጠቃላይ ሳይንስ', maxScore: 100 },
  { id: 'sub_ss', nameOm: 'Saayinsii Hawaasaa', nameEn: 'Social Studies', nameAm: 'ህብረተሰብ ትምህርት', maxScore: 100 },
  { id: 'sub_moral', nameOm: 'Safuu fi Amala Gaarii', nameEn: 'Moral & Civic Education', nameAm: 'ግብረገብ ትምህርት', maxScore: 100 },
  { id: 'sub_hpe', nameOm: 'Barnoota Qaamaa (HPE)', nameEn: 'Health & Physical Education', nameAm: 'የሰውነት ማጎልመሻ', maxScore: 100 },
];

const MIDDLE_7_8_SUBJECTS: SubjectItem[] = [
  { id: 'sub_ao', nameOm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameAm: 'አፋን ኦሮሞ', maxScore: 100 },
  { id: 'sub_am', nameOm: 'Afaan Amaaraa', nameEn: 'Amharic', nameAm: 'አማርኛ', maxScore: 100 },
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega', nameEn: 'Mathematics', nameAm: 'ሂሳብ', maxScore: 100 },
  { id: 'sub_gs', nameOm: 'Saayinsii Waliigalaa', nameEn: 'General Science', nameAm: 'አጠቃላይ ሳይንስ', maxScore: 100 },
  { id: 'sub_ss', nameOm: 'Saayinsii Hawaasaa', nameEn: 'Social Studies', nameAm: 'ህብረተሰብ ትምህርት', maxScore: 100 },
  { id: 'sub_cit', nameOm: 'Barnoota Lammummaa', nameEn: 'Citizenship Education', nameAm: 'የዜግነት ትምህርት', maxScore: 100 },
  { id: 'sub_cte', nameOm: 'Ogummaa fi Tekinooloojii (CTE/ICT)', nameEn: 'Career & Technical Education (ICT)', nameAm: 'ሙያ እና ቴክኖሎጂ', maxScore: 100 },
  { id: 'sub_hpe', nameOm: 'Barnoota Qaamaa (HPE)', nameEn: 'Health & Physical Education', nameAm: 'የሰውነት ማጎልመሻ', maxScore: 100 },
];

const COMMON_9_10_SUBJECTS: SubjectItem[] = [
  { id: 'sub_ao', nameOm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameAm: 'አፋን ኦሮሞ', maxScore: 100 },
  { id: 'sub_am', nameOm: 'Afaan Amaaraa', nameEn: 'Amharic', nameAm: 'አማርኛ', maxScore: 100 },
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega', nameEn: 'Mathematics', nameAm: 'ሂሳብ', maxScore: 100 },
  { id: 'sub_phy', nameOm: 'Fiiziksii', nameEn: 'Physics', nameAm: 'ፊዚክስ', maxScore: 100 },
  { id: 'sub_chem', nameOm: 'Keemistirii', nameEn: 'Chemistry', nameAm: 'ኬሚስትሪ', maxScore: 100 },
  { id: 'sub_bio', nameOm: 'Baayolojii', nameEn: 'Biology', nameAm: 'ባዮሎጂ', maxScore: 100 },
  { id: 'sub_geo', nameOm: "Ji'oogiraafii", nameEn: 'Geography', nameAm: 'ጂኦግራፊ', maxScore: 100 },
  { id: 'sub_hist', nameOm: 'Seenaa', nameEn: 'History', nameAm: 'ታሪክ', maxScore: 100 },
  { id: 'sub_cit', nameOm: 'Barnoota Lammummaa', nameEn: 'Citizenship Education', nameAm: 'የዜግነት ትምህርት', maxScore: 100 },
  { id: 'sub_econ', nameOm: 'Ikoonoomiksii', nameEn: 'Economics', nameAm: 'ኢኮኖሚክስ', maxScore: 100 },
  { id: 'sub_ict', nameOm: 'Tekinooloojii Odeeffannoo (ICT)', nameEn: 'Information Technology (ICT)', nameAm: 'አይሲቲ (ICT)', maxScore: 100 },
];

const NATURAL_11_12_SUBJECTS: SubjectItem[] = [
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_mt', nameOm: 'Afaan Dhalootaa (Oromoo / Amaaraa)', nameEn: 'Mother Tongue (Afaan Oromoo / Amharic)', nameAm: 'የአፍ መፍቻ ቋንቋ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega (Natural)', nameEn: 'Mathematics (Natural Science)', nameAm: 'ሂሳብ (ተፈጥሮ ሳይንስ)', maxScore: 100 },
  { id: 'sub_phy', nameOm: 'Fiiziksii', nameEn: 'Physics', nameAm: 'ፊዚክስ', maxScore: 100 },
  { id: 'sub_chem', nameOm: 'Keemistirii', nameEn: 'Chemistry', nameAm: 'ኬሚስትሪ', maxScore: 100 },
  { id: 'sub_bio', nameOm: 'Baayolojii', nameEn: 'Biology', nameAm: 'ባዮሎጂ', maxScore: 100 },
  { id: 'sub_ict', nameOm: 'Tekinooloojii Odeeffannoo (ICT)', nameEn: 'Information Technology (ICT)', nameAm: 'አይሲቲ (ICT)', maxScore: 100 },
];

const SOCIAL_11_12_SUBJECTS: SubjectItem[] = [
  { id: 'sub_en', nameOm: 'Afaan Ingilizii', nameEn: 'English', nameAm: 'እንግሊዝኛ', maxScore: 100 },
  { id: 'sub_mt', nameOm: 'Afaan Dhalootaa (Oromoo / Amaaraa)', nameEn: 'Mother Tongue (Afaan Oromoo / Amharic)', nameAm: 'የአፍ መፍቻ ቋንቋ', maxScore: 100 },
  { id: 'sub_math', nameOm: 'Herrega (Social)', nameEn: 'Mathematics (Social Science)', nameAm: 'ሂሳብ (ማህበራዊ ሳይንስ)', maxScore: 100 },
  { id: 'sub_geo', nameOm: "Ji'oogiraafii", nameEn: 'Geography', nameAm: 'ጂኦግራፊ', maxScore: 100 },
  { id: 'sub_hist', nameOm: 'Seenaa', nameEn: 'History', nameAm: 'ታሪክ', maxScore: 100 },
  { id: 'sub_econ', nameOm: 'Ikoonoomiksii', nameEn: 'Economics', nameAm: 'ኢኮኖሚክስ', maxScore: 100 },
  { id: 'sub_cit', nameOm: 'Barnoota Lammummaa', nameEn: 'Citizenship Education', nameAm: 'የዜግነት ትምህርት', maxScore: 100 },
];

const TVET_CERTIFICATE_SUBJECTS: SubjectItem[] = [
  { id: 'sub_tv_core1', nameOm: 'Ogummaa Ijoo (Core Module I)', nameEn: 'Core Occupational Module I', nameAm: 'ዋና ሙያዊ ሞጁል 1', maxScore: 100 },
  { id: 'sub_tv_core2', nameOm: 'Shaakala Hojii (Practical Workshop)', nameEn: 'Practical Workshop & Lab', nameAm: 'ተግባራዊ የስራ ልምምድ', maxScore: 100 },
  { id: 'sub_tv_math', nameOm: 'Herrega Teknikaa', nameEn: 'Applied Technical Mathematics', nameAm: 'ተግባራዊ የቴክኒክ ሂሳብ', maxScore: 100 },
  { id: 'sub_tv_ict', nameOm: 'Tekinooloojii Kompiitaraa (ICT)', nameEn: 'Computer & Digital Skills', nameAm: 'የኮምፒውተር ክህሎት', maxScore: 100 },
  { id: 'sub_tv_ent', nameOm: 'Hojii Uummachuu (Entrepreneurship)', nameEn: 'Entrepreneurship & Kaizen', nameAm: 'ስራ ፈጠራ (Kaizen)', maxScore: 100 },
  { id: 'sub_tv_en', nameOm: 'Afaan Ingilizii Ogummaa', nameEn: 'Technical English Communication', nameAm: 'የሙያ እንግሊዝኛ', maxScore: 100 },
];

const DIPLOMA_SUBJECTS: SubjectItem[] = [
  { id: 'sub_dp_maj1', nameOm: 'Barnoota Muummichaa I (Major I)', nameEn: 'Major Specialization I', nameAm: 'ዋና ትምህርት 1', maxScore: 100 },
  { id: 'sub_dp_maj2', nameOm: 'Barnoota Muummichaa II (Major II)', nameEn: 'Major Specialization II', nameAm: 'ዋና ትምህርት 2', maxScore: 100 },
  { id: 'sub_dp_prac', nameOm: 'Shaakala Dirree (Field Practicum)', nameEn: 'Industrial / Field Practicum', nameAm: 'የመስክ ልምምድ', maxScore: 100 },
  { id: 'sub_dp_stat', nameOm: 'Istaatistiksii fi Herrega', nameEn: 'Applied Statistics & Quantitative', nameAm: 'ስታቲስቲክስ እና ሂሳብ', maxScore: 100 },
  { id: 'sub_dp_eth', nameOm: 'Naamusa Ogummaa (Professional Ethics)', nameEn: 'Professional Ethics & Civic Law', nameAm: 'የሙያ ስነ-ምግባር', maxScore: 100 },
  { id: 'sub_dp_ict', nameOm: 'Sirna Odeeffannoo (ICT)', nameEn: 'Information Systems & ICT', nameAm: 'የመረጃ ቴክኖሎጂ', maxScore: 100 },
  { id: 'sub_dp_comm', nameOm: 'Quunnamtii fi Gabaasa (Technical Writing)', nameEn: 'Academic & Technical Communication', nameAm: 'የጽሁፍ እና ግንኙነት ክህሎት', maxScore: 100 },
];

const DEGREE_SUBJECTS: SubjectItem[] = [
  { id: 'sub_dg_maj1', nameOm: 'Koorsii Muummichaa I (Core Major I)', nameEn: 'Core Major Course I', nameAm: 'ዋና የዲግሪ ኮርስ 1', maxScore: 100 },
  { id: 'sub_dg_maj2', nameOm: 'Koorsii Muummichaa II (Core Major II)', nameEn: 'Core Major Course II', nameAm: 'ዋና የዲግሪ ኮርስ 2', maxScore: 100 },
  { id: 'sub_dg_maj3', nameOm: 'Koorsii Muummichaa III (Applied Major)', nameEn: 'Applied Major Course III', nameAm: 'ዋና የዲግሪ ኮርስ 3', maxScore: 100 },
  { id: 'sub_dg_res', nameOm: 'Mala Qorannoo (Research Methodology)', nameEn: 'Research Methodology', nameAm: 'የምርምር ዘዴ', maxScore: 100 },
  { id: 'sub_dg_cap', nameOm: 'Pirojektii Xumuraa (Senior Essay / Capstone)', nameEn: 'Senior Essay / Capstone Project', nameAm: 'የመመረቂያ ፕሮጀክት', maxScore: 100 },
  { id: 'sub_dg_quant', nameOm: 'Mala Lakkoofsaa fi Istaatistiksii', nameEn: 'Quantitative Analysis & Logic', nameAm: 'ቁጥራዊ ትንተና', maxScore: 100 },
  { id: 'sub_dg_ent', nameOm: 'Hoggansa fi Hojii Uummachuu', nameEn: 'Leadership & Entrepreneurship', nameAm: 'አመራር እና ስራ ፈጠራ', maxScore: 100 },
];

const MASTERS_SUBJECTS: SubjectItem[] = [
  { id: 'sub_ms_spec1', nameOm: 'Saayinsii Ol\'aanaa I (Advanced Core I)', nameEn: 'Advanced Core Seminar I', nameAm: 'ከፍተኛ የማስተርስ ኮርስ 1', maxScore: 100 },
  { id: 'sub_ms_spec2', nameOm: 'Saayinsii Ol\'aanaa II (Advanced Core II)', nameEn: 'Advanced Core Seminar II', nameAm: 'ከፍተኛ የማስተርስ ኮርስ 2', maxScore: 100 },
  { id: 'sub_ms_res', nameOm: 'Dizaayinii Qorannoo Ol\'aanaa', nameEn: 'Advanced Research Design & Biostatistics', nameAm: 'ከፍተኛ የምርምር ንድፍ', maxScore: 100 },
  { id: 'sub_ms_mod', nameOm: 'Xiinxala Daataa fi Moodeelingii', nameEn: 'Statistical Modeling & Policy Analysis', nameAm: 'የዳታ ትንተና እና ሞዴሊንግ', maxScore: 100 },
  { id: 'sub_ms_sem', nameOm: 'Seeminaara Qorannoo (Graduate Seminar)', nameEn: 'Graduate Research Seminar', nameAm: 'የምርምር ሴሚናር', maxScore: 100 },
  { id: 'sub_ms_ths', nameOm: 'Teesisii Maastarsii (Master\'s Thesis)', nameEn: 'Master\'s Thesis Defense', nameAm: 'የማስተርስ መመረቂያ ጽሁፍ', maxScore: 100 },
];

const DOCTORATE_SUBJECTS: SubjectItem[] = [
  { id: 'sub_phd_epist', nameOm: 'Filosofii Qorannoo fi Epistemology', nameEn: 'Philosophy of Science & Epistemology', nameAm: 'የሳይንስ ፍልስፍና', maxScore: 100 },
  { id: 'sub_phd_meth', nameOm: 'Mala Qorannoo PhD (Mixed Methods)', nameEn: 'Doctoral Quantitative & Qualitative Methods', nameAm: 'የዶክትሬት ምርምር ዘዴዎች', maxScore: 100 },
  { id: 'sub_phd_sem', nameOm: 'Seeminaara Doktarummaa (Doctoral Seminar)', nameEn: 'Comprehensive Doctoral Field Seminar', nameAm: 'የዶክትሬት ሴሚናር', maxScore: 100 },
  { id: 'sub_phd_pub', nameOm: 'Barreeffama Saayinsii fi Maxxansa (Publication)', nameEn: 'Peer-Reviewed Journal Publication', nameAm: 'የምርምር ህትመት', maxScore: 100 },
  { id: 'sub_phd_col', nameOm: 'Qormaata Dorgommii (Comprehensive Exam)', nameEn: 'Doctoral Comprehensive Examination', nameAm: 'የዶክትሬት አጠቃላይ ፈተና', maxScore: 100 },
  { id: 'sub_phd_dis', nameOm: 'Dissertation PhD fi Falmii Xumuraa', nameEn: 'Doctoral Dissertation & Viva Defense', nameAm: 'የፒኤችዲ (PhD) መመረቂያ ዲዘርቴሽን', maxScore: 100 },
];

export const DEFAULT_FINFINNEE_CURRICULUM: Record<GradeStreamKey, StreamDefinition> = {
  kg: {
    key: 'kg',
    category: 'pre_primary',
    labelOm: 'KG (Keejii 1–3 · Pre-Primary)',
    labelEn: 'KG (Kindergarten 1–3)',
    labelAm: 'ኪጂ (KG 1–3 · መዋዕለ ህጻናት)',
    shortLabelOm: 'KG (Keejii)',
    importantNoteOm: 'Hubachiisa KG: Madaalliin guddina daa\'immanii dubbisuu jalqabuu, lakkoofsa, fi shaakala aartii/qaamaa irratti xiyyeeffata. Gosoota barnootaa 6n kanatti dabaluu ykn hir\'isuun ni danda\'ama.',
    importantNoteEn: 'KG Note: Assessment emphasizes early literacy, numeracy, motor skills, and creative play across all configured subjects.',
    subjects: KG_SUBJECTS.map((s) => ({ ...s })),
  },
  primary_1_4: {
    key: 'primary_1_4',
    category: 'primary',
    labelOm: 'Sadarkaa Jalqabaa · Kutaa 1–4',
    labelEn: 'Primary First Cycle · Grade 1–4',
    labelAm: 'የመጀመሪያ ደረጃ · 1ኛ–4ኛ ክፍል',
    shortLabelOm: 'Kutaa 1–4',
    importantNoteOm: 'Hubachiisa Kutaa 1–4: Qabxiin walitti fufaa (60%) fi xumuraa (40%) gosoota barnootaa jiran irratti hundaa\'ee Average fi Rank ofumaan hojjeta.',
    importantNoteEn: 'Grade 1–4 Note: Average, Grade, and Rank compute automatically from the exact active subjects in this level.',
    subjects: PRIMARY_1_4_SUBJECTS.map((s) => ({ ...s })),
  },
  primary_5_6: {
    key: 'primary_5_6',
    category: 'primary',
    labelOm: 'Sadarkaa Jalqabaa · Kutaa 5–6',
    labelEn: 'Primary Second Cycle · Grade 5–6',
    labelAm: 'የመጀመሪያ ደረጃ · 5ኛ–6ኛ ክፍል',
    shortLabelOm: 'Kutaa 5–6',
    importantNoteOm: 'Hubachiisa Kutaa 5–6: Barattoonni Saayinsii Waliigalaa fi Saayinsii Hawaasaa cimsanii baratu; gosoota barnootaa irratti dabaluu/hir\'isuu dandeessa.',
    importantNoteEn: 'Grade 5–6 Note: Introduces General Science and Social Studies; subjects can be added or removed anytime.',
    subjects: PRIMARY_5_6_SUBJECTS.map((s) => ({ ...s })),
  },
  middle_7_8: {
    key: 'middle_7_8',
    category: 'middle',
    labelOm: 'Sadarkaa Giddugaleessaa · Kutaa 7–8',
    labelEn: 'Middle School · Grade 7–8',
    labelAm: 'መካከለኛ ደረጃ · 7ኛ–8ኛ ክፍል',
    shortLabelOm: 'Kutaa 7–8',
    importantNoteOm: 'Hubachiisa Kutaa 7–8: Qophii qormaata naannoo Kutaa 8ffaa (Ministry). Average, Grade fi Rank gosoota barnootaa jiran hundaan shallagama.',
    importantNoteEn: 'Grade 7–8 Note: Regional Grade 8 exam preparation. Average, Grade, and Rank auto-calculate across all active subjects.',
    subjects: MIDDLE_7_8_SUBJECTS.map((s) => ({ ...s })),
  },
  grade9: {
    key: 'grade9',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 9ffaa',
    labelEn: 'High School · Grade 9',
    labelAm: 'ሁለተኛ ደረጃ · 9ኛ ክፍል',
    shortLabelOm: 'Kutaa 9ffaa',
    importantNoteOm: 'Hubachiisa Kutaa 9ffaa: Gosoonni barnootaa waliigalaa saayinsii uumamaa fi hawaasaa hundi ni kennamu; baay\'ina barbaadde irraa hir\'isuu ykn itti dabaluu dandeessa.',
    importantNoteEn: 'Grade 9 Note: Covers general secondary sciences and humanities. Add or remove subjects as taught in your school.',
    subjects: COMMON_9_10_SUBJECTS.map((s) => ({ ...s })),
  },
  grade10: {
    key: 'grade10',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 10ffaa',
    labelEn: 'High School · Grade 10',
    labelAm: 'ሁለተኛ ደረጃ · 10ኛ ክፍል',
    shortLabelOm: 'Kutaa 10ffaa',
    importantNoteOm: 'Hubachiisa Kutaa 10ffaa: Qabxii darbiinsaa gara Kutaa 11ffaa (Natural/Social) murteessa; gosoota barnootaa hundaaf Average fi Rank sirriitti baasa.',
    importantNoteEn: 'Grade 10 Note: Determines stream selection for Grade 11 Natural/Social Science.',
    subjects: COMMON_9_10_SUBJECTS.map((s) => ({ ...s })),
  },
  grade11_natural: {
    key: 'grade11_natural',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 11ffaa (Natural Science)',
    labelEn: 'High School · Grade 11 (Natural Science)',
    labelAm: 'ሁለተኛ ደረጃ · 11ኛ ክፍል (ተፈጥሮ ሳይንስ)',
    shortLabelOm: 'Kutaa 11 (Natural)',
    importantNoteOm: 'Hubachiisa Kutaa 11ffaa (Natural): Akka fakkeenyaatti gosoota barnootaa 7 qaba (yoo dabala ta\'e + Dabali, yoo hir\'ata ta\'e Hir\'isi). Average, Rank fi Grade gosoota jiraniin (fkn 7n) ofumaan hojjeta!',
    importantNoteEn: 'Grade 11 Natural Note: Configured with 7 core Natural Science subjects by default (add or remove anytime). Total, Average, Grade, and Rank compute strictly from the active subjects.',
    subjects: NATURAL_11_12_SUBJECTS.map((s) => ({ ...s })),
  },
  grade11_social: {
    key: 'grade11_social',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 11ffaa (Social Science)',
    labelEn: 'High School · Grade 11 (Social Science)',
    labelAm: 'ሁለተኛ ደረጃ · 11ኛ ክፍል (ማህበራዊ ሳይንስ)',
    shortLabelOm: 'Kutaa 11 (Social)',
    importantNoteOm: 'Hubachiisa Kutaa 11ffaa (Social): Gosoota barnootaa Saayinsii Hawaasaa 7n irratti hundaa\'ee Average, Rank fi Grade hojjeta; dabaluu fi hir\'isuun banaadha.',
    importantNoteEn: 'Grade 11 Social Note: Configured with 7 Social Science subjects by default; supports adding or removing subjects anytime.',
    subjects: SOCIAL_11_12_SUBJECTS.map((s) => ({ ...s })),
  },
  grade12_natural: {
    key: 'grade12_natural',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 12ffaa (Natural Science)',
    labelEn: 'High School · Grade 12 (Natural Science)',
    labelAm: 'ሁለተኛ ደረጃ · 12ኛ ክፍል (ተፈጥሮ ሳይንስ)',
    shortLabelOm: 'Kutaa 12 (Natural)',
    importantNoteOm: 'Hubachiisa Kutaa 12ffaa (Natural): Qabxii xumuraa qophii Yuunivarsiitii fi Certificate xumuraa gosoota barnootaa Natural 7n (ykn kan edit ta\'an) irratti shallagama.',
    importantNoteEn: 'Grade 12 Natural Note: University entrance prep & Final End Certificate computed across all active Natural subjects.',
    subjects: NATURAL_11_12_SUBJECTS.map((s) => ({ ...s })),
  },
  grade12_social: {
    key: 'grade12_social',
    category: 'high_school',
    labelOm: 'Sadarkaa Ol\'aanaa · Kutaa 12ffaa (Social Science)',
    labelEn: 'High School · Grade 12 (Social Science)',
    labelAm: 'ሁለተኛ ደረጃ · 12ኛ ክፍል (ማህበራዊ ሳይንስ)',
    shortLabelOm: 'Kutaa 12 (Social)',
    importantNoteOm: 'Hubachiisa Kutaa 12ffaa (Social): Qabxii darbiinsaa fi The end Certificate gosoota barnootaa Social Science jiraniin ofumaan hojjetama.',
    importantNoteEn: 'Grade 12 Social Note: Computes Average, Grade, Rank, and End Certificate across active Social Science subjects.',
    subjects: SOCIAL_11_12_SUBJECTS.map((s) => ({ ...s })),
  },
  tvet_certificate: {
    key: 'tvet_certificate',
    category: 'tvet_diploma',
    labelOm: 'Certificate / TVET (Leenjii Ogummaa I–IV)',
    labelEn: 'TVET / Technical Certificate (Level I–IV)',
    labelAm: 'ቴክኒክ እና ሙያ ሰርተፍኬት (Level I–IV)',
    shortLabelOm: 'TVET / Certificate',
    importantNoteOm: 'Hubachiisa TVET / Certificate: Madaalliin ogummaa hojii harkaa (Practical) fi tiyoorii madaaluun gahumsa (Competency) fi Rank baasa.',
    importantNoteEn: 'TVET Note: Focuses on practical competency modules, applied math, ICT, and entrepreneurship.',
    subjects: TVET_CERTIFICATE_SUBJECTS.map((s) => ({ ...s })),
  },
  diploma: {
    key: 'diploma',
    category: 'tvet_diploma',
    labelOm: 'Diploma (Kolleejjii · Level IV–V)',
    labelEn: 'College Diploma (Level IV–V)',
    labelAm: 'ዲፕሎማ (ኮሌጅ · Level IV–V)',
    shortLabelOm: 'Diploma',
    importantNoteOm: 'Hubachiisa Diploma: Koorsiiwwan muummichaa fi shaakala dirree irratti hundaa\'ee Average, Grade fi Rank barattoota kolleejjii hojjeta.',
    importantNoteEn: 'Diploma Note: Tracks major specializations, field practicum, statistics, and ICT scores.',
    subjects: DIPLOMA_SUBJECTS.map((s) => ({ ...s })),
  },
  degree: {
    key: 'degree',
    category: 'higher_ed',
    labelOm: 'Bachelor\'s Degree (Digirii Jalqabaa · BSc / BA)',
    labelEn: 'Bachelor\'s Degree (BSc / BA)',
    labelAm: 'የመጀመሪያ ዲግሪ (BSc / BA)',
    shortLabelOm: 'Degree (BSc/BA)',
    importantNoteOm: 'Hubachiisa Degree (BSc/BA): Koorsiiwwan muummichaa, mala qorannoo fi pirojektii xumuraa (Senior Essay) dabalatee qabxii fi sadarkaa shallaga.',
    importantNoteEn: 'Bachelor\'s Degree Note: Includes core majors, research methodology, and senior capstone evaluation.',
    subjects: DEGREE_SUBJECTS.map((s) => ({ ...s })),
  },
  masters: {
    key: 'masters',
    category: 'higher_ed',
    labelOm: 'Master\'s Degree (Maastarsii · MSc / MA)',
    labelEn: 'Master\'s Degree (MSc / MA)',
    labelAm: 'ሁለተኛ ዲግሪ / ማስተርስ (MSc / MA)',
    shortLabelOm: 'Master\'s (MSc/MA)',
    importantNoteOm: 'Hubachiisa Master\'s: Qorannoo ol\'aanaa, seeminaara fi Master\'s Thesis defence qabxii isaaniitiin Grade fi Rank baasa.',
    importantNoteEn: 'Master\'s Note: Evaluates graduate seminars, advanced research design, modeling, and thesis defense.',
    subjects: MASTERS_SUBJECTS.map((s) => ({ ...s })),
  },
  doctorate: {
    key: 'doctorate',
    category: 'higher_ed',
    labelOm: 'Doctorate Degree (Doktarummaa · PhD)',
    labelEn: 'Doctorate Degree (PhD)',
    labelAm: 'ዶክትሬት ዲግሪ (PhD)',
    shortLabelOm: 'Doctorate (PhD)',
    importantNoteOm: 'Hubachiisa Doctorate (PhD): Sadarkaa barnootaa ol\'aanaa — qorannoo PhD, maxxansa saayinsii (Publication), qormaata dorgommii fi Dissertation viva defence to\'ata.',
    importantNoteEn: 'Doctorate (PhD) Note: Tracks epistemology, doctoral research methods, peer-reviewed publications, comprehensive exam, and dissertation defense.',
    subjects: DOCTORATE_SUBJECTS.map((s) => ({ ...s })),
  },
};

export function getSubjectDisplayName(sub: SubjectItem, lang: string): string {
  if (lang === 'en') return sub.nameEn || sub.nameOm;
  if (lang === 'am') return sub.nameAm || sub.nameEn || sub.nameOm;
  return sub.nameOm || sub.nameEn;
}
