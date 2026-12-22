import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_SCHOOL_SETTINGS } from './dbService';
import { todayISO } from './quranData';

// Explicit user-triggered seed for initial LQBS realistic demo dataset
export async function seedInitialLQBSData(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Anda harus login terlebih dahulu untuk mengisi data contoh.');

  const today = todayISO();
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };

  try {
    // 1. Academic Year
    await setDoc(doc(db, 'academic_years', 'ay_2026_2027_ganjil'), {
      yearLabel: '2026/2027',
      semester: 'Ganjil',
      startDate: '2026-07-15',
      endDate: '2026-12-20',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Classes
    const classes = [
      { id: 'cls_x_rpl', name: 'X RPL', level: 'Kelas X', academicYear: '2026/2027', homeroomTeacher: 'Ust. Fajar Pratama, S.Kom.', studentCount: 3, isActive: true },
      { id: 'cls_xi_rpl', name: 'XI RPL', level: 'Kelas XI', academicYear: '2026/2027', homeroomTeacher: 'Ust. Hasan Basri, S.Pd.', studentCount: 3, isActive: true },
      { id: 'cls_xii_tjkt', name: 'XII TJKT', level: 'Kelas XII', academicYear: '2026/2027', homeroomTeacher: 'Usth. Siti Rahmawati, S.Pd.I.', studentCount: 2, isActive: true },
    ];
    for (const c of classes) {
      const { id, ...rest } = c;
      await setDoc(doc(db, 'classes', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 3. Teachers
    const teachers = [
      { id: 'tch_1', code: 'UST-01', fullName: 'Ust. Muhammad Rizki, Al-Hafizh', gender: 'Laki-laki', phone: '081271001101', email: 'rizki.lqbs@example.com', position: 'Koordinator Tahfidz', halaqahIds: ['hlq_1'], studentCount: 3, isActive: true },
      { id: 'tch_2', code: 'UST-02', fullName: 'Ust. Abdurrahman Hakim, Lc.', gender: 'Laki-laki', phone: '081271001102', email: 'hakim.lqbs@example.com', position: 'Pembimbing Putra', halaqahIds: ['hlq_2'], studentCount: 3, isActive: true },
      { id: 'tch_3', code: 'USTH-01', fullName: 'Usth. Maryam Zahra, Al-Hafizhah', gender: 'Perempuan', phone: '081271001103', email: 'maryam.lqbs@example.com', position: 'Pembimbing Putri', halaqahIds: ['hlq_3'], studentCount: 2, isActive: true },
    ];
    for (const t of teachers) {
      const { id, ...rest } = t;
      await setDoc(doc(db, 'teachers', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 4. Halaqah
    const halaqahs = [
      { id: 'hlq_1', name: 'Halaqah Abu Bakar Ash-Shiddiq', level: 'Lanjutan (Juz 1-10)', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', schedule: 'Ba\'da Subuh & Ba\'da Maghrib', room: 'Masjid Utama Lt. 1', targetSummary: '1 Halaman / hari', studentCount: 3, isActive: true },
      { id: 'hlq_2', name: 'Halaqah Umar bin Khattab', level: 'Menengah (Juz 28-30)', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', schedule: 'Ba\'da Subuh & 16.00 WIB', room: 'Aula Tahfidz Timur', targetSummary: '10 Ayat / hari', studentCount: 3, isActive: true },
      { id: 'hlq_3', name: 'Halaqah Khadijah Al-Kubra', level: 'Putri Terpadu', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', schedule: 'Ba\'da Subuh & Ba\'da Ashar', room: 'Ruang Tahfidz Akhwat', targetSummary: '10 Ayat / hari', studentCount: 2, isActive: true },
    ];
    for (const h of halaqahs) {
      const { id, ...rest } = h;
      await setDoc(doc(db, 'halaqah', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 5. Programs
    const programs = [
      { id: 'prg_1', name: 'Tahfidz Reguler 5 Juz', type: "Tahfidz Al-Qur'an", description: 'Program ziyadah hafalan harian terstruktur untuk santri SMK IT LQBS.', targetText: '5 Juz selama masa studi', period: 'Tahunan', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', participantCount: 8, indicator: 'Setoran rutin minimal 5 hari/pekan', isActive: true },
      { id: 'prg_2', name: 'Murojaah Sabaq & Manzil', type: 'Murojaah', description: 'Penguatan hafalan lama secara bergilir agar tetap mutqin.', targetText: '1 Juz per pekan', period: 'Mingguan', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', participantCount: 8, indicator: 'Kelancaran minimal predikat Baik', isActive: true },
      { id: 'prg_3', name: 'Tahsin Metode Talaqqi', type: 'Tahsin', description: 'Perbaikan makharijul huruf, sifatul huruf, dan hukum tajwid.', targetText: 'Tuntas 8 bab dasar tajwid', period: 'Semester', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', participantCount: 8, indicator: 'Lulus evaluasi praktik bacaan', isActive: true },
      { id: 'prg_4', name: 'Hafalan Kitab Tuhfatul Athfal', type: 'Pembelajaran Kitab Tajwid', description: 'Hafalan dan syarah dasar kitab Tuhfatul Athfal & Al-Jazari.', targetText: 'Khatam matan & ujian lisan', period: 'Semester', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', participantCount: 8, indicator: 'Sertifikat penyelesaian kitab', isActive: true },
    ];
    for (const p of programs) {
      const { id, ...rest } = p;
      await setDoc(doc(db, 'programs', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 6. Students
    const students = [
      { id: 'std_1', nis: '2026001', nisn: '0081234501', fullName: 'Ahmad Zaki Ramadhan', gender: 'Laki-laki', birthPlaceDate: 'Bandar Lampung, 14 Mei 2009', classId: 'cls_xi_rpl', className: 'XI RPL', educationLevel: 'SMK IT', parentName: 'H. Rudi Hartono', parentPhone: '081272001001', entryYear: 2025, status: 'Aktif', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', totalJuz: 4.5, totalPages: 90, totalAyat: 642, totalZiyadahRecords: 38, totalMurojaahRecords: 24, targetStatus: 'Melampaui target' },
      { id: 'std_2', nis: '2026002', nisn: '0081234502', fullName: 'Muhammad Farhan Al-Azhar', gender: 'Laki-laki', birthPlaceDate: 'Metro, 22 Agustus 2009', classId: 'cls_xi_rpl', className: 'XI RPL', educationLevel: 'SMK IT', parentName: 'Bambang Suryanto', parentPhone: '081272001002', entryYear: 2025, status: 'Aktif', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', totalJuz: 3.2, totalPages: 64, totalAyat: 485, totalZiyadahRecords: 29, totalMurojaahRecords: 18, targetStatus: 'Mencapai target' },
      { id: 'std_3', nis: '2026003', nisn: '0091234503', fullName: 'Bilal Abdillah', gender: 'Laki-laki', birthPlaceDate: 'Lampung Selatan, 03 Januari 2010', classId: 'cls_x_rpl', className: 'X RPL', educationLevel: 'SMK IT', parentName: 'Supriyadi', parentPhone: '081272001003', entryYear: 2026, status: 'Aktif', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', totalJuz: 1.8, totalPages: 36, totalAyat: 310, totalZiyadahRecords: 21, totalMurojaahRecords: 12, targetStatus: 'Sedang berjalan' },
      { id: 'std_4', nis: '2026004', nisn: '0091234504', fullName: 'Rafiq Hidayatullah', gender: 'Laki-laki', birthPlaceDate: 'Pringsewu, 19 Maret 2010', classId: 'cls_x_rpl', className: 'X RPL', educationLevel: 'SMK IT', parentName: 'Suherman', parentPhone: '081272001004', entryYear: 2026, status: 'Aktif', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', totalJuz: 1.2, totalPages: 24, totalAyat: 214, totalZiyadahRecords: 16, totalMurojaahRecords: 9, targetStatus: 'Sedang berjalan' },
      { id: 'std_5', nis: '2026005', nisn: '0091234505', fullName: 'Dzaki Maulana Putra', gender: 'Laki-laki', birthPlaceDate: 'Bandar Lampung, 27 Juli 2010', classId: 'cls_x_rpl', className: 'X RPL', educationLevel: 'SMK IT', parentName: 'Hendri Wijaya', parentPhone: '081272001005', entryYear: 2026, status: 'Aktif', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', totalJuz: 0.7, totalPages: 14, totalAyat: 132, totalZiyadahRecords: 11, totalMurojaahRecords: 6, targetStatus: 'Memerlukan pendampingan' },
      { id: 'std_6', nis: '2026006', nisn: '0081234506', fullName: 'Fauzan Azim', gender: 'Laki-laki', birthPlaceDate: 'Pesawaran, 11 November 2009', classId: 'cls_xi_rpl', className: 'XI RPL', educationLevel: 'SMK IT', parentName: 'Darmawan', parentPhone: '081272001006', entryYear: 2025, status: 'Aktif', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', totalJuz: 2.5, totalPages: 50, totalAyat: 390, totalZiyadahRecords: 24, totalMurojaahRecords: 15, targetStatus: 'Mencapai target' },
      { id: 'std_7', nis: '2026007', nisn: '0071234507', fullName: 'Aisyah Nabila Putri', gender: 'Perempuan', birthPlaceDate: 'Bandar Lampung, 09 Februari 2008', classId: 'cls_xii_tjkt', className: 'XII TJKT', educationLevel: 'SMK IT', parentName: 'Drs. Hasanuddin', parentPhone: '081272001007', entryYear: 2024, status: 'Aktif', halaqahId: 'hlq_3', halaqahName: 'Halaqah Khadijah Al-Kubra', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', totalJuz: 6.0, totalPages: 120, totalAyat: 860, totalZiyadahRecords: 52, totalMurojaahRecords: 34, targetStatus: 'Melampaui target' },
      { id: 'std_8', nis: '2026008', nisn: '0071234508', fullName: 'Fatimah Az-Zahra', gender: 'Perempuan', birthPlaceDate: 'Kotabumi, 30 September 2008', classId: 'cls_xii_tjkt', className: 'XII TJKT', educationLevel: 'SMK IT', parentName: 'Ir. M. Taufik', parentPhone: '081272001008', entryYear: 2024, status: 'Aktif', halaqahId: 'hlq_3', halaqahName: 'Halaqah Khadijah Al-Kubra', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', totalJuz: 4.1, totalPages: 82, totalAyat: 590, totalZiyadahRecords: 36, totalMurojaahRecords: 28, targetStatus: 'Mencapai target' },
    ];
    for (const s of students) {
      const { id, ...rest } = s;
      await setDoc(doc(db, 'students', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 7. Targets
    const targets = [
      { id: 'tgt_1', studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', halaqahId: 'hlq_1', teacherId: 'tch_1', periodType: 'Bulanan', periodLabel: 'Desember 2026', targetJuz: 0.5, targetPages: 10, targetAyat: 120, achievedPages: 12, achievedAyat: 145, status: 'Melampaui target', notes: 'Sangat konsisten pada setoran ba\'da subuh.' },
      { id: 'tgt_2', studentId: 'std_2', studentName: 'Muhammad Farhan Al-Azhar', halaqahId: 'hlq_1', teacherId: 'tch_1', periodType: 'Bulanan', periodLabel: 'Desember 2026', targetJuz: 0.5, targetPages: 10, targetAyat: 110, achievedPages: 10, achievedAyat: 112, status: 'Mencapai target', notes: 'Pertahankan kualitas tajwid mad.' },
      { id: 'tgt_3', studentId: 'std_5', studentName: 'Dzaki Maulana Putra', halaqahId: 'hlq_2', teacherId: 'tch_2', periodType: 'Mingguan', periodLabel: 'Pekan 3 Des 2026', targetJuz: 0.1, targetPages: 2, targetAyat: 30, achievedPages: 1, achievedAyat: 14, status: 'Memerlukan pendampingan', notes: 'Perlu tambahan jam murojaah sore.' },
      { id: 'tgt_4', studentId: 'std_7', studentName: 'Aisyah Nabila Putri', halaqahId: 'hlq_3', teacherId: 'tch_3', periodType: 'Semester', periodLabel: 'Ganjil 2026/2027', targetJuz: 2.0, targetPages: 40, targetAyat: 320, achievedPages: 44, achievedAyat: 350, status: 'Melampaui target', notes: 'Siap mengikuti tasmi\' 5 juz.' },
    ];
    for (const tg of targets) {
      const { id, ...rest } = tg;
      await setDoc(doc(db, 'tahfidz_targets', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 8. Memorization Records (Setoran)
    const setoran = [
      { id: 'set_1', date: today, time: '05:45', studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', className: 'XI RPL', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', type: 'Hafalan Baru (Ziyadah)', surah: 'Al-Mulk', juz: 29, page: 562, ayahStart: 1, ayahEnd: 15, ayahCount: 15, category: 'Kelancaran & Tajwid', fluencyScore: 95, tajwidScore: 92, makhrajScore: 94, accuracyScore: 95, adabScore: 96, score: 94, grade: 'Sangat Baik', notes: 'Bacaan lancar, mad wajib muttasil sangat baik.', recordedByUid: uid },
      { id: 'set_2', date: today, time: '06:00', studentId: 'std_2', studentName: 'Muhammad Farhan Al-Azhar', className: 'XI RPL', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', type: 'Hafalan Baru (Ziyadah)', surah: 'An-Naba\'', juz: 30, page: 582, ayahStart: 1, ayahEnd: 20, ayahCount: 20, category: 'Makhraj & Ketepatan', fluencyScore: 88, tajwidScore: 86, makhrajScore: 85, accuracyScore: 89, adabScore: 92, score: 88, grade: 'Baik', notes: 'Sedikit koreksi pada idgham bighunnah ayat 14.', recordedByUid: uid },
      { id: 'set_3', date: today, time: '06:15', studentId: 'std_7', studentName: 'Aisyah Nabila Putri', className: 'XII TJKT', halaqahId: 'hlq_3', halaqahName: 'Halaqah Khadijah Al-Kubra', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', type: 'Hafalan Baru (Ziyadah)', surah: 'Al-Kahf', juz: 15, page: 293, ayahStart: 1, ayahEnd: 10, ayahCount: 10, category: 'Kelancaran', fluencyScore: 96, tajwidScore: 95, makhrajScore: 94, accuracyScore: 97, adabScore: 98, score: 96, grade: 'Sangat Baik', notes: 'Mutqin dan tartil.', recordedByUid: uid },
      { id: 'set_4', date: daysAgo(1), time: '16:15', studentId: 'std_3', studentName: 'Bilal Abdillah', className: 'X RPL', halaqahId: 'hlq_1', halaqahName: 'Halaqah Abu Bakar Ash-Shiddiq', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', type: 'Hafalan Baru (Ziyadah)', surah: 'Al-Mutaffifin', juz: 30, page: 587, ayahStart: 1, ayahEnd: 18, ayahCount: 18, category: 'Kelancaran', fluencyScore: 84, tajwidScore: 82, makhrajScore: 80, accuracyScore: 85, adabScore: 90, score: 84, grade: 'Baik', notes: 'Tingkatkan kejelasan huruf dzal dan zha.', recordedByUid: uid },
      { id: 'set_5', date: daysAgo(1), time: '18:30', studentId: 'std_4', studentName: 'Rafiq Hidayatullah', className: 'X RPL', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', type: 'Murojaah', surah: 'Al-Fajr', juz: 30, page: 593, ayahStart: 1, ayahEnd: 30, ayahCount: 30, category: 'Ketepatan Hafalan', fluencyScore: 82, tajwidScore: 80, makhrajScore: 82, accuracyScore: 84, adabScore: 90, score: 84, grade: 'Baik', notes: 'Murojaah rutin, tidak menambah hitungan hafalan baru.', recordedByUid: uid },
      { id: 'set_6', date: daysAgo(2), time: '05:50', studentId: 'std_5', studentName: 'Dzaki Maulana Putra', className: 'X RPL', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', type: 'Hafalan Baru (Ziyadah)', surah: 'Ad-Duha', juz: 30, page: 596, ayahStart: 1, ayahEnd: 11, ayahCount: 11, category: 'Tajwid', fluencyScore: 72, tajwidScore: 70, makhrajScore: 73, accuracyScore: 74, adabScore: 88, score: 75, grade: 'Cukup', notes: 'Perlu pengulangan mandiri sebelum setoran berikutnya.', recordedByUid: uid },
      { id: 'set_7', date: daysAgo(3), time: '06:05', studentId: 'std_6', studentName: 'Fauzan Azim', className: 'XI RPL', halaqahId: 'hlq_2', halaqahName: 'Halaqah Umar bin Khattab', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', type: 'Hafalan Baru (Ziyadah)', surah: 'As-Sajdah', juz: 21, page: 415, ayahStart: 1, ayahEnd: 11, ayahCount: 11, category: 'Kelancaran', fluencyScore: 86, tajwidScore: 88, makhrajScore: 85, accuracyScore: 87, adabScore: 92, score: 88, grade: 'Baik', notes: 'Sangat baik, dilanjutkan ayat 12-20.', recordedByUid: uid },
      { id: 'set_8', date: daysAgo(4), time: '16:20', studentId: 'std_8', studentName: 'Fatimah Az-Zahra', className: 'XII TJKT', halaqahId: 'hlq_3', halaqahName: 'Halaqah Khadijah Al-Kubra', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', type: "Tasmi'", surah: 'Juz 29', juz: 29, page: 562, ayahStart: 1, ayahEnd: 20, ayahCount: 20, category: 'Ketepatan Hafalan', fluencyScore: 91, tajwidScore: 90, makhrajScore: 92, accuracyScore: 90, adabScore: 95, score: 92, grade: 'Sangat Baik', notes: 'Persiapan ujian kenaikan juz.', recordedByUid: uid },
    ];
    for (const s of setoran) {
      const { id, ...rest } = s;
      await setDoc(doc(db, 'memorization_records', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 9. Murojaah Records
    const murojaahs = [
      { id: 'mrj_1', date: today, studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', halaqahId: 'hlq_1', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', surah: 'Juz 30', juz: 30, ayahRange: 'An-Naba - An-Nas', pageCount: 20, fluency: 'Sangat Lancar', mistakeNotes: '1 koreksi ringan pada harakat.', evaluation: 'Siap menjadi imam shalat.', status: 'Lancar', recordedByUid: uid },
      { id: 'mrj_2', date: daysAgo(1), studentId: 'std_7', studentName: 'Aisyah Nabila Putri', halaqahId: 'hlq_3', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', surah: 'Juz 28', juz: 28, ayahRange: 'Al-Mujadalah - At-Tahrim', pageCount: 20, fluency: 'Sangat Lancar', mistakeNotes: 'Tidak ada kesalahan fatal.', evaluation: 'Pertahankan murajaah harian.', status: 'Lancar', recordedByUid: uid },
      { id: 'mrj_3', date: daysAgo(2), studentId: 'std_5', studentName: 'Dzaki Maulana Putra', halaqahId: 'hlq_2', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', surah: 'Al-Lail', juz: 30, ayahRange: '1-21', pageCount: 1, fluency: 'Terbata', mistakeNotes: 'Tertukar ayat 15 dan 18.', evaluation: 'Perlu bimbingan ulang pekan ini.', status: 'Perlu pengulangan', recordedByUid: uid },
    ];
    for (const m of murojaahs) {
      const { id, ...rest } = m;
      await setDoc(doc(db, 'murojaah_records', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 10. Tahsin Records
    const tahsins = [
      { id: 'ths_1', date: daysAgo(3), studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', halaqahId: 'hlq_1', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', topic: 'Makharijul Huruf', score: 93, grade: 'Sangat Baik', status: 'Lulus evaluasi', notes: 'Huruf halqiyah dan lisaniyah tepat.', recordedByUid: uid },
      { id: 'ths_2', date: daysAgo(2), studentId: 'std_3', studentName: 'Bilal Abdillah', halaqahId: 'hlq_1', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', topic: 'Hukum Nun Sukun dan Tanwin', score: 86, grade: 'Baik', status: 'Selesai', notes: 'Sudah memahami ikhfa haqiqi dengan baik.', recordedByUid: uid },
      { id: 'ths_3', date: daysAgo(1), studentId: 'std_5', studentName: 'Dzaki Maulana Putra', halaqahId: 'hlq_2', teacherId: 'tch_2', teacherName: 'Ust. Abdurrahman Hakim, Lc.', topic: 'Mad', score: 74, grade: 'Cukup', status: 'Sedang dipelajari', notes: 'Latih konsistensi panjang mad jaiz munfashil.', recordedByUid: uid },
    ];
    for (const th of tahsins) {
      const { id, ...rest } = th;
      await setDoc(doc(db, 'tahsin_records', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 11. Kitab Records
    const kitabs = [
      { id: 'ktb_1', date: daysAgo(10), studentId: 'std_7', studentName: 'Aisyah Nabila Putri', halaqahId: 'hlq_3', teacherId: 'tch_3', teacherName: 'Usth. Maryam Zahra, Al-Hafizhah', kitabName: 'Kitab Tuhfatul Athfal', chapter: 'Khatimah & Evaluasi Akhir', status: 'Lulus evaluasi', evaluation: 'Mumtaz (95)', completionDate: daysAgo(10), notes: 'Lulus hafalan matan 61 bait.', recordedByUid: uid },
      { id: 'ktb_2', date: daysAgo(4), studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', halaqahId: 'hlq_1', teacherId: 'tch_1', teacherName: 'Ust. Muhammad Rizki, Al-Hafizh', kitabName: 'Kitab Al-Jazari', chapter: 'Bab Makharijul Huruf', status: 'Selesai', evaluation: 'Jayyid Jiddan (90)', completionDate: '', notes: 'Lanjut Bab Sifatul Huruf.', recordedByUid: uid },
    ];
    for (const kb of kitabs) {
      const { id, ...rest } = kb;
      await setDoc(doc(db, 'kitab_records', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 12. Exams
    const exams = [
      { id: 'exm_1', date: daysAgo(7), studentId: 'std_7', studentName: 'Aisyah Nabila Putri', className: 'XII TJKT', halaqahId: 'hlq_3', examType: 'Ujian Kenaikan Juz 5-6', material: 'Juz 25 - Juz 30', target: 'Minimal 85', examinerId: 'tch_1', examinerName: 'Ust. Muhammad Rizki, Al-Hafizh', fluencyScore: 95, tajwidScore: 94, makhrajScore: 93, accuracyScore: 96, finalScore: 95, status: 'Lulus', certificateNumber: 'LQBS/THZ/2026/001', notes: 'Sangat membanggakan, direkomendasikan untuk wisuda tahfidz.', recordedByUid: uid },
      { id: 'exm_2', date: daysAgo(5), studentId: 'std_1', studentName: 'Ahmad Zaki Ramadhan', className: 'XI RPL', halaqahId: 'hlq_1', examType: 'Ujian Kenaikan Juz 4', material: 'Juz 27 - Juz 30', target: 'Minimal 80', examinerId: 'tch_2', examinerName: 'Ust. Abdurrahman Hakim, Lc.', fluencyScore: 91, tajwidScore: 90, makhrajScore: 89, accuracyScore: 92, finalScore: 91, status: 'Lulus', certificateNumber: 'LQBS/THZ/2026/002', notes: 'Lulus dengan predikat Sangat Baik.', recordedByUid: uid },
      { id: 'exm_3', date: today, studentId: 'std_2', studentName: 'Muhammad Farhan Al-Azhar', className: 'XI RPL', halaqahId: 'hlq_1', examType: 'Ujian Kenaikan Juz 3', material: 'Juz 28 - Juz 30', target: 'Minimal 80', examinerId: 'tch_2', examinerName: 'Ust. Abdurrahman Hakim, Lc.', fluencyScore: 0, tajwidScore: 0, makhrajScore: 0, accuracyScore: 0, finalScore: 0, status: 'Dijadwalkan', certificateNumber: '', notes: 'Dilaksanakan pukul 13.30 WIB di Masjid Utama.', recordedByUid: uid },
    ];
    for (const ex of exams) {
      const { id, ...rest } = ex;
      await setDoc(doc(db, 'exams', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 13. Tasmi
    const tasmis = [
      { id: 'tsm_1', date: daysAgo(6), studentId: 'std_7', studentName: 'Aisyah Nabila Putri', halaqahId: 'hlq_3', material: 'Tasmi\' 3 Juz Sekali Duduk (Juz 28-30)', juzCount: 3, examinerId: 'tch_3', examinerName: 'Usth. Maryam Zahra, Al-Hafizhah', mistakeCount: 2, score: 94, status: 'Lulus', evaluationNotes: 'Bacaan stabil, hanya 2 koreksi harakat kecil.', documentationNote: 'Didokumentasikan saat halaqah akhwat Jumat pagi.', recordedByUid: uid },
      { id: 'tsm_2', date: daysAgo(2), studentId: 'std_8', studentName: 'Fatimah Az-Zahra', halaqahId: 'hlq_3', material: 'Tasmi\' 1 Juz (Juz 29)', juzCount: 1, examinerId: 'tch_3', examinerName: 'Usth. Maryam Zahra, Al-Hafizhah', mistakeCount: 3, score: 90, status: 'Lulus', evaluationNotes: 'Lancar dan tartil.', documentationNote: 'Disimak langsung oleh teman satu halaqah.', recordedByUid: uid },
    ];
    for (const ts of tasmis) {
      const { id, ...rest } = ts;
      await setDoc(doc(db, 'tasmi_records', id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }

    // 14. Notifications
    const notifs = [
      { id: 'ntf_1', recipientRole: 'semua', title: 'Jadwal Ujian Kenaikan Juz Semester Ganjil', message: 'Ujian kenaikan tahfidz bagi santri yang telah memenuhi target dilaksanakan pekan ini di Masjid Utama.', type: 'ujian', relatedPath: 'ujian', isRead: false, createdByUid: uid },
      { id: 'ntf_2', recipientRole: 'ustadz', title: 'Pengingat Pencatatan Setoran Harian', message: 'Mohon seluruh pembimbing halaqah melengkapi pencatatan ziyadah dan murojaah hari ini sebelum pukul 20.00 WIB.', type: 'setoran', relatedPath: 'setoran', isRead: false, createdByUid: uid },
      { id: 'ntf_3', recipientRole: 'semua', title: 'Pembaruan Target Hafalan Desember 2026', message: 'Target bulanan santri telah diperbarui. Silakan cek santri yang memerlukan pendampingan khusus.', type: 'target', relatedPath: 'target', isRead: false, createdByUid: uid },
    ];
    for (const n of notifs) {
      const { id, ...rest } = n;
      await setDoc(doc(db, 'notifications', id), { ...rest, createdAt: serverTimestamp() });
    }

    // 15. School Settings (mark seeded: true)
    await setDoc(doc(db, 'school_settings', 'main'), {
      ...DEFAULT_SCHOOL_SETTINGS,
      seeded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_lqbs_data');
  }
}
