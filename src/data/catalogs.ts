import type { SiteSettings, StoryCategory } from '../types';
import heroCampusImg from '../assets/images/hero_cosmic_campus_1797840977450.jpg';
import aboutLibraryImg from '../assets/images/about_editorial_library_1797840977734.jpg';
import medicalEmblemImg from '../assets/images/story_medical_emblem_1797840978895.jpg';
import engineeringArchImg from '../assets/images/story_engineering_arch_1797840976981.jpg';
import universityQuadImg from '../assets/images/story_university_quad_1797840978943.jpg';

export const COLLEGE_LOGO_URL = '/assets/aistudio/College_4bda475a.png';
export const GSCITC_LOGO_DARK_BG_URL = '/assets/aistudio/Logo-Transparent-Dark-BG2_038fefea.png';
export const GSCITC_LOGO_LIGHT_BG_URL = '/assets/aistudio/Black_20bc073b.png';
export const ABOUT_SECTION_IMAGE_URL = '/assets/aistudio/About_Section.webp';
export const DEVELOPER_PROFILE_IMAGE_URL = '/assets/aistudio/New-Profile.png';

export const ASSETS = {
  heroCampus: heroCampusImg,
  aboutLibrary: aboutLibraryImg,
  medicalEmblem: medicalEmblemImg,
  engineeringArch: engineeringArchImg,
  universityQuad: universityQuadImg,
};

export const CATEGORY_FALLBACK_IMAGE: Record<StoryCategory, string> = {
  Medical: ASSETS.medicalEmblem,
  Engineering: ASSETS.engineeringArch,
  University: ASSETS.universityQuad,
  'Abroad University': ASSETS.universityQuad,
  'Private University': ASSETS.universityQuad,
  Other: ASSETS.aboutLibrary,
};

export const ENGINEERING_UNIVERSITIES = ['BUET', 'CUET', 'RUET', 'KUET'] as const;

export const AGRICULTURE_UNIVERSITY_INSTITUTIONS: readonly string[] = [
  'Bangladesh Agricultural University (BAU)',
  'Gazipur Agricultural University (GAU)',
  'Sher-e-Bangla Agricultural University (SAU)',
  'Sylhet Agricultural University (SAU)',
  'Chattogram Veterinary and Animal Sciences University (CVASU)',
  'Khulna Agricultural University (KAU)',
  'Habiganj Agricultural University (HAU)',
  'Kurigram Agricultural University (KAU)',
];

export const PRIVATE_UNIVERSITY_INSTITUTIONS: readonly string[] = [
  'North South University',
  'University of Science & Technology Chittagong',
  'Independent University, Bangladesh',
  "Central Women's University",
  'International University of Business Agriculture & Technology',
  'International Islamic University Chittagong',
  'Ahsanullah University of Science and Technology',
  'American International University-Bangladesh',
  'East West University',
  'University of Asia Pacific',
  'Gono Bishwabidyalay',
  "The People's University of Bangladesh",
  'Asian University of Bangladesh',
  'Dhaka International University',
  'Manarat International University',
  'BRAC University',
  'Bangladesh University',
  'Leading University',
  'BGC Trust University Bangladesh',
  'Sylhet International University',
  'University of Development Alternative',
  'Premier University',
  'Southeast University',
  'Daffodil International University',
  'Stamford University Bangladesh',
  'State University of Bangladesh (SUB)',
  'City University',
  'Prime University',
  'Northern University Bangladesh',
  'Southern University Bangladesh',
  'Green University of Bangladesh',
  'Pundra University of Science & Technology',
  'World University of Bangladesh',
  'Shanto-Mariam University of Creative Technology',
  'The Millennium University',
  'Eastern University',
  'Metropolitan University',
  'Uttara University',
  'United International University',
  'University of South Asia',
  'Victoria University of Bangladesh',
  'Bangladesh University of Business & Technology (BUBT)',
  'Presidency University',
  'University of Information Technology & Sciences',
  'Primeasia University',
  'Royal University of Dhaka',
  'University of Liberal Arts Bangladesh',
  'Atish Dipankar University of Science & Technology',
  'Bangladesh Islami University',
  'ASA University Bangladesh',
  'East Delta University',
  'European University of Bangladesh',
  'Varendra University',
  'Hamdard University Bangladesh',
  'BGMEA University of Fashion & Technology (BUFT)',
  'North East University Bangladesh',
  'First Capital University of Bangladesh',
  'Ishakha International University, Bangladesh',
  'Z.H Sikder University of Science & Technology',
  'Exim Bank Agricultural University, Bangladesh',
  'North Western University',
  'Khwaja Yunus Ali University',
  'Sonargaon University',
  'Feni University',
  'Britannia University',
  'Port City International University',
  'Bangladesh University of Health Sciences',
  'Chittagong Independent University',
  'Notre Dame University Bangladesh',
  'Times University, Bangladesh',
  'North Bengal International University',
  'Fareast International University',
  'Rajshahi Science & Technology University (RSTU), Natore',
  'Brahmaputra International University',
  "Cox's Bazar International University",
  'R. P. Shaha University',
  'German University Bangladesh',
  'Global University Bangladesh',
  'CCN University of Science & Technology',
  'Bangladesh Army University of Science and Technology (BAUST), Saidpur',
  'Bangladesh Army University of Engineering and Technology (BAUET), Qadirabad',
  'Bangladesh Army International University of Science & Technology (BAIUST), Comilla',
  'University of Scholars',
  'Canadian University of Bangladesh',
  'N.P.I University of Bangladesh',
  'Northern University of Business & Technology, Khulna',
  'Rabindra Maitree University, Kushtia',
  'University of Creative Technology, Chittagong',
  'Central University of Science and Technology',
  'Tagore University of Creative Arts, Uttara, Dhaka, Bangladesh',
  'University of Global Village',
  'Rupayan A.K.M Shamsuzzoha University',
  'Anwer Khan Modern University',
  'ZNRF University of Management Sciences',
  'Ahsania Mission University of Science and Technology',
  'Khulna Khan Bahadur Ahsanullah University',
  'Bandarban University',
  'Shah Makhdum Management University, Rajshahi',
  'Trust University, Barishal',
  'International Standard University',
  'University of Brahmanbaria',
  'University of Skill Enrichment and Technology',
  'Microland University of Science and Technology',
  'R.T.M Al-Kabir Technical University',
  'Dr. Momtaz Begum University of Science and Technology (MUST)',
  'Chattogram BGMEA University of Fashion and Technology',
  'Bangladesh Army University of Science and Technology, Khulna',
  'Teesta University, Rangpur',
  'International Islami University of Science and Technology Bangladesh (IIUSTB)',
  'Lalon University of Science and Arts',
  'Justice Abu Zafar Siddiquie Science and Technology University, Kustia',
  'Grameen University',
  'IBAIS University',
  'The University of Comilla',
  'Queens University',
  'America Bangladesh University',
  'Eco University of Science and Technology (EUST)',
];

export const MEDICAL_INSTITUTIONS: readonly string[] = [
  'Dhaka Medical College (DMC)',
  'Chattogram Medical College (CMC)',
  'Rajshahi Medical College (RMC)',
  'Mymensingh Medical College (MMC)',
  'Sylhet M.A.G. Osmani Medical College (SOMC)',
  'Sher-e-Bangla Medical College (SBMC)',
  'Rangpur Medical College (RpMC)',
  'Sir Salimullah Medical College (SSMC)',
  'Shaheed Suhrawardy Medical College',
  'Cumilla Medical College (CuMC)',
  'Dinajpur Medical College (DjMC)',
  'Faridpur Medical College (FMC)',
  'Khulna Medical College (KMC)',
  'Shaheed Ziaur Rahman Medical College (SZMC)',
  'Chandpur Medical College',
  "Cox's Bazar Medical College",
  'Gopalganj Medical College',
  'Habiganj Medical College',
  'Jamalpur Medical College',
  'Jashore Medical College',
  'Kushtia Medical College',
  'Magura Medical College',
  'Manikganj Medical College',
  'Mugda Medical College',
  'Naogaon Medical College',
  'Narsingdi Medical College',
  'Netrokona Medical College',
  'Nilphamari Medical College',
  'Noakhali Medical College',
  'Pabna Medical College',
  'Patuakhali Medical College',
  'Rangamati Medical College',
  'Sarkari Karmachari Medical College',
  'Satkhira Medical College',
  'Shaheed M. Monsur Ali Medical College',
  'Shaheed Syed Nazrul Islam Medical College',
  'Shaheed Taj Uddin Ahmad Medical College',
  'Sunamganj Medical College',
  'Tangail Medical College',
  'Thakurgaon Medical College',
];

export const ENGINEERING_INSTITUTIONS: readonly string[] = [
  'Bangladesh University of Engineering and Technology (BUET)',
  'Chittagong University of Engineering & Technology (CUET)',
  'Rajshahi University of Engineering & Technology (RUET)',
  'Khulna University of Engineering & Technology (KUET)',
  'Dhaka University of Engineering & Technology (DUET)',
  'Bangladesh University of Textiles (BUTEX)',
  'Pabna Textile Engineering College',
  'Textile Engineering College, Noakhali',
  'Textile Engineering College, Chattogram',
  'Tangail Textile Engineering College',
  'Jhenaidah Textile Engineering College',
  'Barishal Textile Engineering College',
  'Rangpur Textile Engineering College',
  'Gopalganj Textile Engineering College',
  'Jamalpur Textile Engineering College',
  'Sylhet Textile Engineering College',
  'Madaripur Textile Engineering College',
];

export const UNIVERSITY_INSTITUTIONS: readonly string[] = [
  'University of Dhaka',
  'University of Rajshahi',
  'Bangladesh University of Engineering & Technology',
  'University of Chittagong',
  'Jahangirnagar University',
  'Islamic University, Bangladesh',
  'Shahjalal University of Science & Technology',
  'Khulna University',
  'National University',
  'Bangladesh Open University',
  'Bangladesh Medical University',
  'Hajee Mohammad Danesh Science & Technology University',
  'Mawlana Bhashani Science & Technology University',
  'Patuakhali Science And Technology University',
  'Chittagong University of Engineering & Technology (CUET)',
  'Rajshahi University of Engineering & Technology (RUET)',
  'Khulna University of Engineering & Technology (KUET)',
  'Dhaka University of Engineering & Technology (DUET)',
  'Noakhali Science & Technology University',
  'Jagannath University',
  'Comilla University',
  'Jatiya Kabi Kazi Nazrul Islam University',
  'Jessore University of Science & Technology',
  'Pabna University of Science and Technology',
  'Begum Rokeya University, Rangpur',
  'Bangladesh University of Professionals',
  'Gopalganj Science & Technology University',
  'Bangladesh University of Textiles',
  'University of Barishal',
  'Rangamati Science and Technology University',
  'Bangladesh Maritime University',
  'Islamic Arabic University',
  'Chittagong Medical University',
  'Rajshahi Medical University',
  'Rabindra University, Bangladesh',
  'University of Frontier Technology, Bangladesh',
  'Netrokona University',
  'Jamalpur Science & Technology University',
  'Sylhet Medical University, Sylhet',
  'Aviation And Aerospace University, Bangladesh',
  'Chandpur Science and Technology University',
  'Kishoreganj University',
  'Khulna Medical University, Khulna',
  'Sunamganj Science and Technology University',
  'Pirojpur Science & Technology University',
  'Naogaon University',
  'Meherpur University',
  'University of Bogura',
  'Dhaka Central University',
  'Thakurgaon University',
  'Lakshmipur Science & Technology University',
  'Narayanganj Science and Technology University',
  ...AGRICULTURE_UNIVERSITY_INSTITUTIONS,
  'Shariatpur Agricultural University',
];

export const ALL_INSTITUTIONS: string[] = Array.from(
  new Set([
    ...MEDICAL_INSTITUTIONS,
    ...ENGINEERING_INSTITUTIONS,
    ...UNIVERSITY_INSTITUTIONS,
  ])
);

export function getInstitutionsByCategory(
  category: StoryCategory | 'all',
  institutionsByCategory?: Partial<Record<StoryCategory, string[]>>
): string[] {
  const defaults: Record<StoryCategory, readonly string[]> = {
    Medical: MEDICAL_INSTITUTIONS,
    University: UNIVERSITY_INSTITUTIONS,
    'Abroad University': [],
    'Private University': PRIVATE_UNIVERSITY_INSTITUTIONS,
    Engineering: ENGINEERING_INSTITUTIONS,
    Other: ALL_INSTITUTIONS,
  };
  if (category === 'all') {
    return Array.from(
      new Set([
        ...ALL_INSTITUTIONS,
        ...PRIVATE_UNIVERSITY_INSTITUTIONS,
        ...Object.values(institutionsByCategory ?? {}).flat(),
      ])
    );
  }
  return Array.from(
    new Set([...defaults[category], ...(institutionsByCategory?.[category] ?? [])])
  );
}

export const FIXED_COLLEGE = 'Government Science College';
export const DEFAULT_YEAR = 2026;

export const DEFAULT_SETTINGS: SiteSettings = {
  featuredYear: DEFAULT_YEAR,
  featuredLimitPerGroup: 10,
  years: [2026, 2025, 2024, 2023, 2022],
  institutions: ALL_INSTITUTIONS,
  institutionsByCategory: {},
  units: [
    'MBBS',
    'BDS',
    'A Unit (Science)',
    'B Unit (Arts & Humanities)',
    'C Unit (Business Studies)',
    'D Unit (Social Science)',
    'Engineering',
    'Architecture',
    'Ka Unit',
    'Kha Unit',
    'Ga Unit',
    'GST Science',
  ],
  colleges: [FIXED_COLLEGE],
  siteDomain: '',
};

export function getDhakaDateString(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date); // YYYY-MM-DD
}

export function getLastNDhakaDates(days: number): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86400000);
    result.push(getDhakaDateString(d));
  }
  return result;
}

export function isDhakaUniversity(institution: string): boolean {
  const normalized = institution.toLowerCase();
  return (
    normalized.includes('university of dhaka') ||
    normalized.includes('dhaka university') ||
    /\bdu\b/.test(normalized)
  );
}

export function matchEngineeringUniversity(institution: string): string | null {
  const upper = institution.toUpperCase();
  if (upper.includes('BUET')) return 'BUET';
  if (upper.includes('CUET')) return 'CUET';
  if (upper.includes('RUET')) return 'RUET';
  if (upper.includes('KUET')) return 'KUET';
  return null;
}

export function formatNumber(value: number, lang: 'en' | 'bn'): string {
  return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US').format(value);
}

export function formatYear(year: number, lang: 'en' | 'bn'): string {
  if (lang === 'en') return String(year);
  return String(year).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

const INSTITUTION_SHORT_MAP: Record<string, string> = {
  'dhaka medical college': 'DMC',
  'chattogram medical college': 'CMC',
  'rajshahi medical college': 'RMC',
  'mymensingh medical college': 'MMC',
  'sylhet m.a.g. osmani medical college': 'SOMC',
  'sher-e-bangla medical college': 'SBMC',
  'rangpur medical college': 'RpMC',
  'sir salimullah medical college': 'SSMC',
  'shaheed suhrawardy medical college': 'ShSMC',
  'cumilla medical college': 'CuMC',
  'dinajpur medical college': 'DjMC',
  'faridpur medical college': 'FMC',
  'khulna medical college': 'KMC',
  'shaheed ziaur rahman medical college': 'SZMC',
  'mugda medical college': 'MuMC',
  'shaheed taj uddin ahmad medical college': 'STAMC',
  'shaheed syed nazrul islam medical college': 'SSNIMC',
  'shaheed m. monsur ali medical college': 'SMMAMC',
  'bangladesh university of engineering and technology': 'BUET',
  'bangladesh university of engineering & technology': 'BUET',
  'chittagong university of engineering & technology': 'CUET',
  'rajshahi university of engineering & technology': 'RUET',
  'khulna university of engineering & technology': 'KUET',
  'dhaka university of engineering & technology': 'DUET',
  'bangladesh university of textiles': 'BUTEX',
  'university of dhaka': 'DU',
  'dhaka university': 'DU',
  'university of rajshahi': 'RU',
  'university of chittagong': 'CU',
  'jahangirnagar university': 'JU',
  'islamic university, bangladesh': 'IU',
  'shahjalal university of science & technology': 'SUST',
  'khulna university': 'KU',
  'national university': 'NU',
  'bangladesh agricultural university': 'BAU',
  'bangladesh university of professionals': 'BUP',
  'jagannath university': 'JnU',
  'comilla university': 'CoU',
  'noakhali science & technology university': 'NSTU',
  'jessore university of science & technology': 'JUST',
  'pabna university of science and technology': 'PUST',
  'begum rokeya university, rangpur': 'BRUR',
  'university of barishal': 'BU',
  'sher-e-bangla agricultural university': 'SAU',
  'mawlana bhashani science & technology university': 'MBSTU',
  'hajee mohammad danesh science & technology university': 'HSTU',
  'patuakhali science and technology university': 'PSTU',
  'sylhet agricultural university': 'SylAU',
  'chittagong veterinary and animal sciences university': 'CVASU',
  'bangladesh maritime university': 'BMU',
};

/**
 * Returns a clean, compact short name for cards and posters (e.g. "DMC", "BUET", "DU").
 */
export function getInstitutionShortName(institution: string): string {
  const raw = institution.trim();
  if (!raw) return '';
  if (raw.length <= 8) return raw;

  const isDental = /\bdental\b/i.test(raw);
  const appendDental = (short: string) =>
    isDental && !/\bdental\b/i.test(short) ? `${short} Dental` : short;

  // Prefer explicit parenthetical acronym like "(DMC)" or "(BUET)"
  const parenMatch = raw.match(/\(([A-Za-z]{2,8})\)/);
  if (parenMatch) return appendDental(parenMatch[1]);

  const lower = raw.toLowerCase().replace(/\s*\([^)]*\)\s*/g, '').trim();
  if (INSTITUTION_SHORT_MAP[lower]) return appendDental(INSTITUTION_SHORT_MAP[lower]);

  // Partial key checks for common prefixes
  for (const [key, abbr] of Object.entries(INSTITUTION_SHORT_MAP)) {
    if (lower.startsWith(key)) return appendDental(abbr);
  }

  // Fallback: shorten trailing "Medical College" -> "MC" if reasonably short
  if (lower.endsWith(' medical college')) {
    const city = raw.replace(/\s*medical college.*$/i, '').trim();
    if (city.length <= 12) return appendDental(`${city} MC`);
  }

  return raw.length > 18 ? `${raw.slice(0, 17)}…` : raw;
}
