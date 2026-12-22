export interface SurahInfo {
  number: number;
  name: string;
  juz: number;
  ayatCount: number;
}

// Representative Qur'an surah reference for fast setoran entry & Juz mapping
export const SURAH_LIST: SurahInfo[] = [
  { number: 1, name: 'Al-Fatihah', juz: 1, ayatCount: 7 },
  { number: 2, name: 'Al-Baqarah', juz: 1, ayatCount: 286 },
  { number: 3, name: "Ali 'Imran", juz: 3, ayatCount: 200 },
  { number: 4, name: 'An-Nisa', juz: 4, ayatCount: 176 },
  { number: 5, name: "Al-Ma'idah", juz: 6, ayatCount: 120 },
  { number: 6, name: "Al-An'am", juz: 7, ayatCount: 165 },
  { number: 7, name: "Al-A'raf", juz: 8, ayatCount: 206 },
  { number: 8, name: 'Al-Anfal', juz: 9, ayatCount: 75 },
  { number: 9, name: 'At-Taubah', juz: 10, ayatCount: 129 },
  { number: 10, name: 'Yunus', juz: 11, ayatCount: 109 },
  { number: 11, name: 'Hud', juz: 11, ayatCount: 123 },
  { number: 12, name: 'Yusuf', juz: 12, ayatCount: 111 },
  { number: 13, name: "Ar-Ra'd", juz: 13, ayatCount: 43 },
  { number: 14, name: 'Ibrahim', juz: 13, ayatCount: 52 },
  { number: 15, name: 'Al-Hijr', juz: 14, ayatCount: 99 },
  { number: 16, name: 'An-Nahl', juz: 14, ayatCount: 128 },
  { number: 17, name: "Al-Isra'", juz: 15, ayatCount: 111 },
  { number: 18, name: 'Al-Kahf', juz: 15, ayatCount: 110 },
  { number: 19, name: 'Maryam', juz: 16, ayatCount: 98 },
  { number: 20, name: 'Taha', juz: 16, ayatCount: 135 },
  { number: 21, name: 'Al-Anbiya', juz: 17, ayatCount: 112 },
  { number: 22, name: 'Al-Hajj', juz: 17, ayatCount: 78 },
  { number: 23, name: "Al-Mu'minun", juz: 18, ayatCount: 118 },
  { number: 24, name: 'An-Nur', juz: 18, ayatCount: 64 },
  { number: 25, name: 'Al-Furqan', juz: 18, ayatCount: 77 },
  { number: 26, name: "Asy-Syu'ara'", juz: 19, ayatCount: 227 },
  { number: 27, name: 'An-Naml', juz: 19, ayatCount: 93 },
  { number: 28, name: 'Al-Qasas', juz: 20, ayatCount: 88 },
  { number: 29, name: 'Al-Ankabut', juz: 20, ayatCount: 69 },
  { number: 30, name: 'Ar-Rum', juz: 21, ayatCount: 60 },
  { number: 31, name: 'Luqman', juz: 21, ayatCount: 34 },
  { number: 32, name: 'As-Sajdah', juz: 21, ayatCount: 30 },
  { number: 33, name: 'Al-Ahzab', juz: 21, ayatCount: 73 },
  { number: 34, name: 'Saba', juz: 22, ayatCount: 54 },
  { number: 35, name: 'Fatir', juz: 22, ayatCount: 45 },
  { number: 36, name: 'Yasin', juz: 22, ayatCount: 83 },
  { number: 37, name: 'As-Saffat', juz: 23, ayatCount: 182 },
  { number: 38, name: 'Sad', juz: 23, ayatCount: 88 },
  { number: 39, name: 'Az-Zumar', juz: 23, ayatCount: 75 },
  { number: 40, name: 'Ghafir', juz: 24, ayatCount: 85 },
  { number: 41, name: 'Fussilat', juz: 24, ayatCount: 54 },
  { number: 42, name: 'Asy-Syura', juz: 25, ayatCount: 53 },
  { number: 43, name: 'Az-Zukhruf', juz: 25, ayatCount: 89 },
  { number: 44, name: 'Ad-Dukhan', juz: 25, ayatCount: 59 },
  { number: 45, name: 'Al-Jasiyah', juz: 25, ayatCount: 37 },
  { number: 46, name: 'Al-Ahqaf', juz: 26, ayatCount: 35 },
  { number: 47, name: 'Muhammad', juz: 26, ayatCount: 38 },
  { number: 48, name: 'Al-Fath', juz: 26, ayatCount: 29 },
  { number: 49, name: 'Al-Hujurat', juz: 26, ayatCount: 18 },
  { number: 50, name: 'Qaf', juz: 26, ayatCount: 45 },
  { number: 51, name: 'Az-Zariyat', juz: 26, ayatCount: 60 },
  { number: 52, name: 'At-Tur', juz: 27, ayatCount: 49 },
  { number: 53, name: 'An-Najm', juz: 27, ayatCount: 62 },
  { number: 54, name: 'Al-Qamar', juz: 27, ayatCount: 55 },
  { number: 55, name: 'Ar-Rahman', juz: 27, ayatCount: 78 },
  { number: 56, name: "Al-Waqi'ah", juz: 27, ayatCount: 96 },
  { number: 57, name: 'Al-Hadid', juz: 27, ayatCount: 29 },
  { number: 58, name: 'Al-Mujadalah', juz: 28, ayatCount: 22 },
  { number: 59, name: 'Al-Hasyr', juz: 28, ayatCount: 24 },
  { number: 60, name: 'Al-Mumtahanah', juz: 28, ayatCount: 13 },
  { number: 61, name: 'As-Saff', juz: 28, ayatCount: 14 },
  { number: 62, name: "Al-Jumu'ah", juz: 28, ayatCount: 11 },
  { number: 63, name: 'Al-Munafiqun', juz: 28, ayatCount: 11 },
  { number: 64, name: 'At-Taghabun', juz: 28, ayatCount: 18 },
  { number: 65, name: 'At-Talaq', juz: 28, ayatCount: 12 },
  { number: 66, name: 'At-Tahrim', juz: 28, ayatCount: 12 },
  { number: 67, name: 'Al-Mulk', juz: 29, ayatCount: 30 },
  { number: 68, name: 'Al-Qalam', juz: 29, ayatCount: 52 },
  { number: 69, name: 'Al-Haqqah', juz: 29, ayatCount: 52 },
  { number: 70, name: "Al-Ma'arij", juz: 29, ayatCount: 44 },
  { number: 71, name: 'Nuh', juz: 29, ayatCount: 28 },
  { number: 72, name: 'Al-Jinn', juz: 29, ayatCount: 28 },
  { number: 73, name: 'Al-Muzzammil', juz: 29, ayatCount: 20 },
  { number: 74, name: 'Al-Muddassir', juz: 29, ayatCount: 56 },
  { number: 75, name: 'Al-Qiyamah', juz: 29, ayatCount: 40 },
  { number: 76, name: 'Al-Insan', juz: 29, ayatCount: 31 },
  { number: 77, name: 'Al-Mursalat', juz: 29, ayatCount: 50 },
  { number: 78, name: "An-Naba'", juz: 30, ayatCount: 40 },
  { number: 79, name: "An-Nazi'at", juz: 30, ayatCount: 46 },
  { number: 80, name: 'Abasa', juz: 30, ayatCount: 42 },
  { number: 81, name: 'At-Takwir', juz: 30, ayatCount: 29 },
  { number: 82, name: 'Al-Infitar', juz: 30, ayatCount: 19 },
  { number: 83, name: 'Al-Mutaffifin', juz: 30, ayatCount: 36 },
  { number: 84, name: 'Al-Insyiqaq', juz: 30, ayatCount: 25 },
  { number: 85, name: 'Al-Buruj', juz: 30, ayatCount: 22 },
  { number: 86, name: 'At-Tariq', juz: 30, ayatCount: 17 },
  { number: 87, name: "Al-A'la", juz: 30, ayatCount: 19 },
  { number: 88, name: 'Al-Ghasyiyah', juz: 30, ayatCount: 26 },
  { number: 89, name: 'Al-Fajr', juz: 30, ayatCount: 30 },
  { number: 90, name: 'Al-Balad', juz: 30, ayatCount: 20 },
  { number: 91, name: 'Asy-Syams', juz: 30, ayatCount: 15 },
  { number: 92, name: 'Al-Lail', juz: 30, ayatCount: 21 },
  { number: 93, name: 'Ad-Duha', juz: 30, ayatCount: 11 },
  { number: 94, name: 'Asy-Syarh', juz: 30, ayatCount: 8 },
  { number: 95, name: 'At-Tin', juz: 30, ayatCount: 8 },
  { number: 96, name: "Al-'Alaq", juz: 30, ayatCount: 19 },
  { number: 97, name: 'Al-Qadr', juz: 30, ayatCount: 5 },
  { number: 98, name: 'Al-Bayyinah', juz: 30, ayatCount: 8 },
  { number: 99, name: 'Az-Zalzalah', juz: 30, ayatCount: 8 },
  { number: 100, name: "Al-'Adiyat", juz: 30, ayatCount: 11 },
  { number: 101, name: "Al-Qari'ah", juz: 30, ayatCount: 11 },
  { number: 102, name: 'At-Takasur', juz: 30, ayatCount: 8 },
  { number: 103, name: "Al-'Asr", juz: 30, ayatCount: 3 },
  { number: 104, name: 'Al-Humazah', juz: 30, ayatCount: 9 },
  { number: 105, name: 'Al-Fil', juz: 30, ayatCount: 5 },
  { number: 106, name: 'Quraisy', juz: 30, ayatCount: 4 },
  { number: 107, name: "Al-Ma'un", juz: 30, ayatCount: 7 },
  { number: 108, name: 'Al-Kausar', juz: 30, ayatCount: 3 },
  { number: 109, name: 'Al-Kafirun', juz: 30, ayatCount: 6 },
  { number: 110, name: 'An-Nasr', juz: 30, ayatCount: 3 },
  { number: 111, name: 'Al-Lahab', juz: 30, ayatCount: 5 },
  { number: 112, name: 'Al-Ikhlas', juz: 30, ayatCount: 4 },
  { number: 113, name: 'Al-Falaq', juz: 30, ayatCount: 5 },
  { number: 114, name: 'An-Nas', juz: 30, ayatCount: 6 },
];

export const TAHSIN_TOPICS: string[] = [
  'Makharijul Huruf',
  'Sifatul Huruf',
  'Hukum Nun Sukun dan Tanwin',
  'Hukum Mim Sukun',
  'Mad',
  'Qalqalah',
  'Waqaf dan Ibtida',
  'Penerapan Tajwid dalam Bacaan',
];

export const KITAB_CHAPTERS: Record<'Kitab Al-Jazari' | 'Kitab Tuhfatul Athfal', string[]> = {
  'Kitab Tuhfatul Athfal': [
    'Muqaddimah',
    'Ahkamun Nunis Sakinah wat Tanwin',
    'Ahkamun Nun wal Mimil Musyaddadatain',
    'Ahkamul Mimis Sakinah',
    'Hukmu Lam Al wa Lamil Fiil',
    'Al-Mitslain, Al-Mutaqaribain, wal Mutajanisain',
    'Aqsamul Mad & Ahkamul Mad',
    'Aqsamul Mad Al-Lazim',
    'Khatimah & Evaluasi Akhir',
  ],
  'Kitab Al-Jazari': [
    'Muqaddimah',
    'Bab Makharijul Huruf',
    'Bab Sifatul Huruf',
    'Bab At-Tajwid',
    'Bab At-Tafkhim wat Tarqiq',
    'Bab Ar-Raat & Al-Lamat',
    'Bab Ad-Dhad waz Zha',
    'Bab An-Nun wal Mim Al-Musyaddadatain',
    'Bab Al-Mad wal Qasr',
    'Bab Ma’rifatil Wuquf wal Ibtida',
    'Bab Al-Maqthu’ wal Maushul',
    'Khatimah & Ujian Sanad',
  ],
};

export function scoreToGrade(score: number): 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Perbaikan' {
  if (score >= 90) return 'Sangat Baik';
  if (score >= 80) return 'Baik';
  if (score >= 70) return 'Cukup';
  return 'Perlu Perbaikan';
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentTimeHM(): string {
  return new Date().toTimeString().slice(0, 5);
}

export function formatDateID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDateID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function buildWhatsAppLink(phone: string | undefined, message: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
