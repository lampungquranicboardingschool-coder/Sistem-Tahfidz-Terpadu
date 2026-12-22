import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Exam, SchoolSettings, Student, TahfidzReport } from '../types/models';
import { formatDateID } from './quranData';

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportTableToPDF(
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string,
  settings?: SchoolSettings | null
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const schoolName = settings?.schoolName || "SMK IT Lampung Qur'anic Bilingual School";
  const institution = settings?.institutionName || "Lampung Qur'anic Boarding School";

  // Top navy & gold header band
  doc.setFillColor(0, 43, 84);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setFillColor(200, 142, 26);
  doc.rect(0, 22, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(schoolName.toUpperCase(), 14, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${institution}  •  Sistem Informasi Tahfidz LQBS`, 14, 16.5);

  doc.setTextColor(15, 36, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 14, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(82, 100, 121);
  doc.text(subtitle, 14, 40);

  autoTable(doc, {
    startY: 46,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [0, 43, 84],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [15, 36, 61],
    },
    alternateRowStyles: {
      fillColor: [246, 248, 251],
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
  doc.setFontSize(8.5);
  doc.setTextColor(82, 100, 121);
  doc.text(
    `Dicetak pada ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}  •  ${schoolName}`,
    14,
    Math.min(finalY + 12, 198)
  );

  doc.save(`${filename}.pdf`);
}

export function exportRaporPDF(report: TahfidzReport, settings?: SchoolSettings | null): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const schoolName = settings?.schoolName || "SMK IT Lampung Qur'anic Bilingual School";
  const institution = settings?.institutionName || "Lampung Qur'anic Boarding School";
  const principal = settings?.principalName || 'Ust. Dr. H. Ahmad Fauzi, M.Pd.';
  const coordinator = settings?.coordinatorName || 'Ust. Muhammad Rizki, Al-Hafizh';

  // Ornamental Islamic border frame
  doc.setDrawColor(0, 43, 84);
  doc.setLineWidth(0.8);
  doc.rect(8, 8, 194, 281);
  doc.setDrawColor(200, 142, 26);
  doc.setLineWidth(0.4);
  doc.rect(10.5, 10.5, 189, 276);

  // Header
  doc.setFillColor(0, 43, 84);
  doc.rect(11, 11, 188, 30, 'F');
  doc.setFillColor(200, 142, 26);
  doc.rect(11, 41, 188, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('RAPOR PERKEMBANGAN TAHFIDZ SANTRI', 105, 22, { align: 'center' });
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'normal');
  doc.text(schoolName, 105, 29.5, { align: 'center' });
  doc.setFontSize(8.5);
  doc.text(`${institution}  •  ${settings?.address || 'Bandar Lampung'}`, 105, 36, { align: 'center' });

  // Student identity box
  doc.setTextColor(15, 36, 61);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('A. IDENTITAS SANTRI', 18, 53);

  autoTable(doc, {
    startY: 56,
    margin: { left: 18, right: 18 },
    theme: 'plain',
    styles: { fontSize: 9.5, cellPadding: 2, textColor: [15, 36, 61] },
    body: [
      ['Nama Lengkap', `: ${report.studentName}`, 'Periode Rapor', `: ${report.periodType} — ${report.periodLabel}`],
      ['Kelas', `: ${report.className || '-'}`, 'Tahun Ajaran', `: ${report.academicYear}`],
      ['Kelompok Halaqah', `: ${report.halaqahName || '-'}`, 'Status Rapor', `: ${report.status}`],
      ['Ustaz / Ustazah Pembimbing', `: ${report.teacherName || '-'}`, 'Tanggal Terbit', `: ${formatDateID(report.issuedDate)}`],
    ],
  });

  // Summary metrics
  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 86;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('B. CAPAIAN HAFALAN & EVALUASI', 18, y1 + 8);

  autoTable(doc, {
    startY: y1 + 11,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [0, 43, 84], textColor: [255, 255, 255], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 3, textColor: [15, 36, 61] },
    head: [['Komponen Penilaian', 'Capaian / Nilai', 'Keterangan']],
    body: [
      ['Total Hafalan Baru (Ziyadah)', `${report.totalJuz ?? 0} Juz / ${report.totalPages ?? 0} Hal. / ${report.totalAyat ?? 0} Ayat`, 'Tidak menghitung pengulangan murojaah'],
      ['Frekuensi Setoran Hafalan Baru', `${report.ziyadahCount ?? 0} Kali Setoran`, 'Tercatat pada modul setoran'],
      ['Frekuensi Murojaah', `${report.murojaahCount ?? 0} Kali Murojaah`, 'Penguatan hafalan lama'],
      ['Status Target Hafalan', report.targetStatus || 'Sedang berjalan', 'Berdasarkan target pembimbing'],
      ['Rata-rata Tajwid', `${report.tajwidAvg ?? 0}`, (report.tajwidAvg ?? 0) >= 85 ? 'Sangat Baik' : 'Baik'],
      ['Rata-rata Makhraj', `${report.makhrajAvg ?? 0}`, (report.makhrajAvg ?? 0) >= 85 ? 'Sangat Baik' : 'Baik'],
      ['Hasil Ujian Tahfidz', report.examSummary || '-', 'Evaluasi kenaikan juz'],
      ['Pembelajaran Kitab Tajwid', report.kitabSummary || '-', 'Al-Jazari / Tuhfatul Athfal'],
    ],
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 175;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('C. CATATAN PEMBIMBING', 18, y2 + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const notesLines = doc.splitTextToSize(report.teacherNotes || 'Ananda menunjukkan kesungguhan yang baik dalam menjaga adab dan hafalan Al-Qur\'an.', 174);
  doc.text(notesLines, 18, y2 + 15);

  const y3 = y2 + 16 + notesLines.length * 4.5 + 4;
  doc.setFont('helvetica', 'bold');
  doc.text('D. REKOMENDASI PENGEMBANGAN HAFALAN', 18, y3);
  doc.setFont('helvetica', 'normal');
  const recLines = doc.splitTextToSize(report.recommendation || 'Pertahankan rutinitas murojaah harian dan tingkatkan konsistensi setoran pagi.', 174);
  doc.text(recLines, 18, y3 + 6);

  // Signatures
  const sigY = 232;
  doc.setFontSize(9);
  doc.text('Ustaz / Ustazah Pembimbing', 44, sigY, { align: 'center' });
  doc.text('Koordinator Tahfidz', 105, sigY, { align: 'center' });
  doc.text('Kepala Sekolah / Pimpinan', 166, sigY, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(`( ${report.teacherName || '________________'} )`, 44, sigY + 24, { align: 'center' });
  doc.text(`( ${coordinator} )`, 105, sigY + 24, { align: 'center' });
  doc.text(`( ${principal} )`, 166, sigY + 24, { align: 'center' });

  doc.save(`Rapor_Tahfidz_${report.studentName.replace(/\s+/g, '_')}_${report.periodLabel.replace(/\s+/g, '_')}.pdf`);
}

export function exportExamCertificatePDF(exam: Exam, settings?: SchoolSettings | null): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const schoolName = settings?.schoolName || "SMK IT Lampung Qur'anic Bilingual School";
  const institution = settings?.institutionName || "Lampung Qur'anic Boarding School";
  const principal = settings?.principalName || 'Ust. Dr. H. Ahmad Fauzi, M.Pd.';
  const coordinator = settings?.coordinatorName || 'Ust. Muhammad Rizki, Al-Hafizh';

  // Ceremonial navy & gold frame
  doc.setDrawColor(0, 43, 84);
  doc.setLineWidth(2.2);
  doc.rect(10, 10, 277, 190);
  doc.setDrawColor(200, 142, 26);
  doc.setLineWidth(0.9);
  doc.rect(14, 14, 269, 182);
  doc.setDrawColor(14, 124, 123);
  doc.setLineWidth(0.3);
  doc.rect(17, 17, 263, 176);

  doc.setTextColor(0, 43, 84);
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.text(institution.toUpperCase(), 148.5, 36, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(14, 124, 123);
  doc.text(schoolName, 148.5, 43, { align: 'center' });

  doc.setTextColor(200, 142, 26);
  doc.setFontSize(30);
  doc.text('SERTIFIKAT KELULUSAN TAHFIDZ', 148.5, 65, { align: 'center' });

  doc.setTextColor(82, 100, 121);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Nomor: ${exam.certificateNumber || `LQBS/THZ/${new Date().getFullYear()}/${exam.id.slice(-4).toUpperCase()}`}`, 148.5, 73, { align: 'center' });

  doc.setTextColor(15, 36, 61);
  doc.setFontSize(11.5);
  doc.text('Diberikan dengan penuh rasa syukur dan bangga kepada:', 148.5, 88, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(0, 43, 84);
  doc.text(exam.studentName, 148.5, 104, { align: 'center' });

  doc.setDrawColor(200, 142, 26);
  doc.setLineWidth(0.6);
  doc.line(78, 108, 219, 108);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 36, 61);
  doc.text(
    `Kelas ${exam.className || '-'}  •  Telah dinyatakan ${exam.status.toUpperCase()} dalam ${exam.examType}`,
    148.5,
    119,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'bold');
  doc.text(`Materi Ujian: ${exam.material}   |   Nilai Akhir: ${exam.finalScore ?? 0}`, 148.5, 128, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(82, 100, 121);
  doc.text(
    `Kelancaran: ${exam.fluencyScore ?? 0}  •  Tajwid: ${exam.tajwidScore ?? 0}  •  Makhraj: ${exam.makhrajScore ?? 0}  •  Ketepatan Hafalan: ${exam.accuracyScore ?? 0}`,
    148.5,
    136,
    { align: 'center' }
  );
  doc.text(`Tanggal Ujian: ${formatDateID(exam.date)}`, 148.5, 143, { align: 'center' });

  // Signatures
  doc.setTextColor(15, 36, 61);
  doc.setFontSize(10);
  doc.text('Penguji', 68, 162, { align: 'center' });
  doc.text('Koordinator Tahfidz', 148.5, 162, { align: 'center' });
  doc.text('Kepala Sekolah / Pimpinan', 229, 162, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(exam.examinerName, 68, 180, { align: 'center' });
  doc.text(coordinator, 148.5, 180, { align: 'center' });
  doc.text(principal, 229, 180, { align: 'center' });

  doc.save(`Sertifikat_Tahfidz_${exam.studentName.replace(/\s+/g, '_')}.pdf`);
}

export async function parseStudentsExcel(file: File): Promise<Partial<Student>[]> {
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
  return json
    .map((row) => {
      const nis = String(row.NIS || row.nis || '').trim();
      const fullName = String(row['Nama Lengkap'] || row.Nama || row.fullName || '').trim();
      if (!nis || !fullName) return null;
      const genderRaw = String(row['Jenis Kelamin'] || row.gender || 'Laki-laki').trim();
      return {
        nis,
        nisn: String(row.NISN || row.nisn || '').trim(),
        fullName,
        gender: (genderRaw.toLowerCase().startsWith('p') ? 'Perempuan' : 'Laki-laki') as
          | 'Laki-laki'
          | 'Perempuan',
        birthPlaceDate: String(row['Tempat Tanggal Lahir'] || row.birthPlaceDate || '').trim(),
        className: String(row.Kelas || row.className || 'X RPL').trim(),
        educationLevel: String(row['Tingkat Pendidikan'] || row.educationLevel || 'SMK IT').trim(),
        parentName: String(row['Nama Orang Tua'] || row.parentName || '').trim(),
        parentPhone: String(row['No HP Orang Tua'] || row.parentPhone || '').trim(),
        entryYear: Number(row['Tahun Masuk'] || row.entryYear || new Date().getFullYear()),
        halaqahName: String(row.Halaqah || row.halaqahName || 'Belum Ditentukan').trim(),
        teacherName: String(row.Pembimbing || row.teacherName || 'Belum Ditentukan').trim(),
        status: 'Aktif' as const,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}
