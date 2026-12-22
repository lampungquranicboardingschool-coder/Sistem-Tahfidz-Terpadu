export type UserRole =
  | 'super_admin'
  | 'kepala_sekolah'
  | 'koordinator'
  | 'ustadz'
  | 'santri'
  | 'wali';

export type NavPageId =
  | 'dashboard'
  | 'monitoring'
  | 'setoran'
  | 'murojaah'
  | 'tahsin'
  | 'kitab'
  | 'tasmi'
  | 'ujian'
  | 'rapor'
  | 'laporan'
  | 'notifikasi'
  | 'santri'
  | 'ustadz'
  | 'kelas'
  | 'halaqah'
  | 'program'
  | 'target'
  | 'pengguna'
  | 'pengaturan';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  kepala_sekolah: 'Kepala Sekolah / Pimpinan',
  koordinator: 'Koordinator Tahfidz',
  ustadz: 'Ustaz / Ustazah Pembimbing',
  santri: 'Santri',
  wali: 'Orang Tua / Wali Santri',
};

export interface AppUser {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  role: UserRole;
  studentId?: string;
  teacherId?: string;
  linkedStudentIds?: string[];
  halaqahIds?: string[];
  phone?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TargetStatus =
  | 'Belum dimulai'
  | 'Sedang berjalan'
  | 'Mencapai target'
  | 'Melampaui target'
  | 'Memerlukan pendampingan';

export type StudentStatus = 'Aktif' | 'Nonaktif' | 'Lulus' | 'Cuti';

export interface Student {
  id: string;
  nis: string;
  nisn?: string;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  birthPlaceDate?: string;
  classId?: string;
  className: string;
  educationLevel?: string;
  parentName?: string;
  parentPhone?: string;
  entryYear?: number;
  status: StudentStatus;
  photoUrl?: string;
  halaqahId?: string;
  halaqahName: string;
  teacherId?: string;
  teacherName: string;
  ownerUid?: string;
  parentUid?: string;
  totalJuz?: number;
  totalPages?: number;
  totalAyat?: number;
  totalZiyadahRecords?: number;
  totalMurojaahRecords?: number;
  targetStatus?: TargetStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Teacher {
  id: string;
  code: string;
  fullName: string;
  gender: 'Laki-laki' | 'Perempuan';
  phone?: string;
  email?: string;
  position: string;
  halaqahIds?: string[];
  studentCount?: number;
  isActive: boolean;
  userUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  academicYear: string;
  homeroomTeacher?: string;
  studentCount?: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Halaqah {
  id: string;
  name: string;
  level?: string;
  teacherId?: string;
  teacherName: string;
  schedule?: string;
  room?: string;
  targetSummary?: string;
  studentCount?: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProgramType =
  | "Tahfidz Al-Qur'an"
  | 'Murojaah'
  | 'Tahsin'
  | 'Hafalan Doa Harian'
  | 'Hafalan Hadis'
  | 'Pembelajaran Kitab Tajwid';

export interface Program {
  id: string;
  name: string;
  type: ProgramType;
  description?: string;
  targetText?: string;
  period: string;
  teacherId?: string;
  teacherName?: string;
  participantCount?: number;
  indicator?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PeriodType = 'Harian' | 'Mingguan' | 'Bulanan' | 'Semester' | 'Tahunan';

export interface TahfidzTarget {
  id: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  halaqahId?: string;
  teacherId?: string;
  periodType: PeriodType;
  periodLabel: string;
  targetJuz?: number;
  targetPages?: number;
  targetAyat?: number;
  achievedPages?: number;
  achievedAyat?: number;
  status: TargetStatus;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SetoranType =
  | 'Hafalan Baru (Ziyadah)'
  | 'Murojaah'
  | "Tasmi'"
  | 'Pengulangan Hafalan';

export type GradeScale = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Perbaikan';

export interface MemorizationRecord {
  id: string;
  date: string;
  time?: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  className?: string;
  halaqahId?: string;
  halaqahName?: string;
  teacherId?: string;
  teacherName?: string;
  type: SetoranType;
  surah: string;
  juz: number;
  page?: number;
  ayahStart?: number;
  ayahEnd?: number;
  ayahCount: number;
  category?: string;
  fluencyScore?: number;
  tajwidScore?: number;
  makhrajScore?: number;
  accuracyScore?: number;
  adabScore?: number;
  score: number;
  grade: GradeScale;
  notes?: string;
  correctionReason?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MurojaahStatus =
  | 'Lancar'
  | 'Cukup lancar'
  | 'Perlu pengulangan'
  | 'Belum mencapai standar';

export interface MurojaahRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  halaqahId?: string;
  teacherId?: string;
  teacherName?: string;
  surah: string;
  juz: number;
  ayahRange?: string;
  pageCount: number;
  fluency?: string;
  mistakeNotes?: string;
  evaluation?: string;
  status: MurojaahStatus;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LearningStatus =
  | 'Belum mulai'
  | 'Sedang dipelajari'
  | 'Selesai'
  | 'Lulus evaluasi';

export interface TahsinRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  halaqahId?: string;
  teacherId?: string;
  teacherName?: string;
  topic: string;
  score: number;
  grade?: GradeScale;
  status: LearningStatus;
  notes?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type KitabName = 'Kitab Al-Jazari' | 'Kitab Tuhfatul Athfal';

export interface KitabRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  halaqahId?: string;
  teacherId?: string;
  teacherName?: string;
  kitabName: KitabName;
  chapter: string;
  status: LearningStatus;
  evaluation?: string;
  completionDate?: string;
  notes?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ExamStatus =
  | 'Dijadwalkan'
  | 'Lulus'
  | 'Belum lulus'
  | 'Mengulang ujian'
  | 'Dijadwalkan ulang';

export interface Exam {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  className?: string;
  halaqahId?: string;
  examType: string;
  material: string;
  target?: string;
  examinerId?: string;
  examinerName: string;
  fluencyScore?: number;
  tajwidScore?: number;
  makhrajScore?: number;
  accuracyScore?: number;
  finalScore?: number;
  status: ExamStatus;
  certificateNumber?: string;
  notes?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TasmiStatus = 'Dijadwalkan' | 'Lulus' | 'Belum lulus' | 'Perlu pengulangan';

export interface TasmiRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  halaqahId?: string;
  material: string;
  juzCount?: number;
  examinerId?: string;
  examinerName: string;
  mistakeCount?: number;
  score?: number;
  status: TasmiStatus;
  evaluationNotes?: string;
  documentationNote?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReportStatus = 'Draf' | 'Terverifikasi' | 'Diterbitkan';

export interface TahfidzReport {
  id: string;
  periodType: 'Bulanan' | 'Semester';
  periodLabel: string;
  academicYear: string;
  studentId: string;
  studentName: string;
  studentOwnerUid?: string;
  parentUid?: string;
  className?: string;
  halaqahName?: string;
  teacherName?: string;
  ziyadahCount?: number;
  murojaahCount?: number;
  totalJuz?: number;
  totalPages?: number;
  totalAyat?: number;
  targetStatus?: string;
  tajwidAvg?: number;
  makhrajAvg?: number;
  examSummary?: string;
  kitabSummary?: string;
  teacherNotes?: string;
  recommendation?: string;
  status: ReportStatus;
  verifiedBy?: string;
  issuedDate?: string;
  recordedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientRole?: string;
  recipientUid?: string;
  title: string;
  message: string;
  type: 'setoran' | 'murojaah' | 'ujian' | 'tasmi' | 'target' | 'rapor' | 'info';
  relatedPath?: string;
  isRead: boolean;
  createdByUid: string;
  createdAt?: unknown;
}

export interface AcademicYear {
  id: string;
  yearLabel: string;
  semester: 'Ganjil' | 'Genap';
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolSettings {
  id: string;
  schoolName: string;
  institutionName: string;
  unitName?: string;
  address?: string;
  phone?: string;
  email?: string;
  principalName?: string;
  principalNip?: string;
  coordinatorName?: string;
  whatsappTemplate?: string;
  activeAcademicYear: string;
  activeSemester: string;
  defaultDailyAyatTarget?: number;
  logoUrl?: string;
  seeded?: boolean;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  collectionName: string;
  documentId: string;
  summary: string;
  reason?: string;
  createdAt?: unknown;
}
