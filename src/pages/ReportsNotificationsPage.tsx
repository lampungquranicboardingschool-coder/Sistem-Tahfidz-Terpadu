import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer, Plus, CheckCheck, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createNotificationDoc, updateDocument } from '../lib/dbService';
import { exportTableToPDF, exportToExcel } from '../lib/exportUtils';
import { buildWhatsAppLink, formatShortDateID } from '../lib/quranData';
import type { NavPageId, NotificationItem } from '../types/models';
import {
  EmptyState,
  FormField,
  Modal,
  PageHeader,
  SectionCard,
  StatusText,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/ui/Primitives';

const REPORT_TYPES = [
  { id: 'setoran_harian', label: 'Laporan Setoran Harian / Periode' },
  { id: 'per_santri', label: 'Laporan Hafalan per Santri' },
  { id: 'per_kelas', label: 'Laporan Hafalan per Kelas' },
  { id: 'per_halaqah', label: 'Laporan Hafalan per Halaqah' },
  { id: 'pembimbing', label: 'Laporan Kinerja Pembimbing' },
  { id: 'murojaah', label: 'Laporan Murojaah' },
  { id: 'tahsin', label: 'Laporan Tahsin' },
  { id: 'ujian', label: 'Laporan Ujian Tahfidz' },
  { id: 'kitab', label: 'Laporan Penyelesaian Kitab' },
];

export function ReportsPage() {
  const {
    students,
    memorizationRecords,
    murojaahRecords,
    tahsinRecords,
    exams,
    kitabRecords,
    halaqah,
    teachers,
    settings,
    showToast,
  } = useData();

  const [reportType, setReportType] = useState('setoran_harian');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { columns, rows, excelRows, title } = useMemo(() => {
    const inRange = (d?: string) => {
      if (!d) return true;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    };

    switch (reportType) {
      case 'per_santri': {
        const list = students.map((s) => [s.nis, s.fullName, s.className, s.halaqahName, s.totalJuz || 0, s.totalPages || 0, s.totalAyat || 0, s.targetStatus || '-']);
        return {
          title: 'Laporan Hafalan per Santri',
          columns: ['NIS', 'Nama Santri', 'Kelas', 'Halaqah', 'Juz', 'Halaman', 'Ayat Baru', 'Status Target'],
          rows: list,
          excelRows: list.map((r) => ({ NIS: r[0], Nama: r[1], Kelas: r[2], Halaqah: r[3], Juz: r[4], Halaman: r[5], Ayat: r[6], Target: r[7] })),
        };
      }
      case 'per_kelas': {
        const map = new Map<string, { santri: number; juz: number; ayat: number }>();
        students.forEach((s) => {
          const cur = map.get(s.className) || { santri: 0, juz: 0, ayat: 0 };
          cur.santri += 1;
          cur.juz += s.totalJuz || 0;
          cur.ayat += s.totalAyat || 0;
          map.set(s.className, cur);
        });
        const list = Array.from(map.entries()).map(([k, v]) => [k, v.santri, Number(v.juz.toFixed(1)), v.ayat]);
        return {
          title: 'Laporan Hafalan per Kelas',
          columns: ['Kelas', 'Jumlah Santri', 'Total Juz Baru', 'Total Ayat Baru'],
          rows: list,
          excelRows: list.map((r) => ({ Kelas: r[0], 'Jumlah Santri': r[1], 'Total Juz': r[2], 'Total Ayat': r[3] })),
        };
      }
      case 'per_halaqah': {
        const list = halaqah.map((h) => {
          const members = students.filter((s) => s.halaqahId === h.id || s.halaqahName === h.name);
          const totalJuz = members.reduce((sum, s) => sum + (s.totalJuz || 0), 0);
          return [h.name, h.teacherName, members.length, Number(totalJuz.toFixed(1)), h.targetSummary || '-'];
        });
        return {
          title: 'Laporan Hafalan per Halaqah',
          columns: ['Halaqah', 'Pembimbing', 'Santri', 'Total Juz', 'Target'],
          rows: list,
          excelRows: list.map((r) => ({ Halaqah: r[0], Pembimbing: r[1], Santri: r[2], 'Total Juz': r[3], Target: r[4] })),
        };
      }
      case 'pembimbing': {
        const list = teachers.map((t) => {
          const recCount = memorizationRecords.filter((r) => r.teacherId === t.id || r.teacherName === t.fullName).length;
          const stdCount = students.filter((s) => s.teacherId === t.id || s.teacherName === t.fullName).length;
          return [t.code, t.fullName, t.position, stdCount, recCount];
        });
        return {
          title: 'Laporan Kinerja Pembimbing',
          columns: ['ID', 'Nama Pembimbing', 'Jabatan', 'Santri Binaan', 'Total Setoran Dicatat'],
          rows: list,
          excelRows: list.map((r) => ({ ID: r[0], Pembimbing: r[1], Jabatan: r[2], Santri: r[3], Setoran: r[4] })),
        };
      }
      case 'murojaah': {
        const list = murojaahRecords.filter((m) => inRange(m.date)).map((m) => [m.date, m.studentName, m.surah, `Juz ${m.juz}`, m.pageCount, m.status]);
        return {
          title: 'Laporan Kegiatan Murojaah',
          columns: ['Tanggal', 'Santri', 'Materi', 'Juz', 'Halaman', 'Status'],
          rows: list,
          excelRows: list.map((r) => ({ Tanggal: r[0], Santri: r[1], Materi: r[2], Juz: r[3], Halaman: r[4], Status: r[5] })),
        };
      }
      case 'tahsin': {
        const list = tahsinRecords.filter((t) => inRange(t.date)).map((t) => [t.date, t.studentName, t.topic, t.score, t.status]);
        return {
          title: 'Laporan Penilaian Tahsin',
          columns: ['Tanggal', 'Santri', 'Materi', 'Nilai', 'Status'],
          rows: list,
          excelRows: list.map((r) => ({ Tanggal: r[0], Santri: r[1], Materi: r[2], Nilai: r[3], Status: r[4] })),
        };
      }
      case 'ujian': {
        const list = exams.filter((e) => inRange(e.date)).map((e) => [e.date, e.studentName, e.examType, e.material, e.finalScore || 0, e.status]);
        return {
          title: 'Laporan Ujian Kenaikan Tahfidz',
          columns: ['Tanggal', 'Santri', 'Jenis Ujian', 'Materi', 'Nilai Akhir', 'Status'],
          rows: list,
          excelRows: list.map((r) => ({ Tanggal: r[0], Santri: r[1], Jenis: r[2], Materi: r[3], Nilai: r[4], Status: r[5] })),
        };
      }
      case 'kitab': {
        const list = kitabRecords.filter((k) => inRange(k.date)).map((k) => [k.date, k.studentName, k.kitabName, k.chapter, k.completionDate || '-', k.status]);
        return {
          title: 'Laporan Penyelesaian Kitab Tajwid',
          columns: ['Tanggal', 'Santri', 'Kitab', 'Bab / Materi', 'Tgl Lulus', 'Status'],
          rows: list,
          excelRows: list.map((r) => ({ Tanggal: r[0], Santri: r[1], Kitab: r[2], Bab: r[3], 'Tgl Lulus': r[4], Status: r[5] })),
        };
      }
      default: {
        const list = memorizationRecords
          .filter((r) => inRange(r.date))
          .map((r) => [r.date, r.studentName, r.type, `${r.surah} (Juz ${r.juz})`, r.ayahCount, r.score, r.grade]);
        return {
          title: 'Laporan Setoran Hafalan',
          columns: ['Tanggal', 'Santri', 'Jenis Setoran', 'Surah', 'Ayat', 'Nilai', 'Predikat'],
          rows: list,
          excelRows: list.map((r) => ({ Tanggal: r[0], Santri: r[1], Jenis: r[2], Surah: r[3], Ayat: r[4], Nilai: r[5], Predikat: r[6] })),
        };
      }
    }
  }, [reportType, dateFrom, dateTo, students, memorizationRecords, murojaahRecords, tahsinRecords, exams, kitabRecords, halaqah, teachers]);

  const handlePDF = () => {
    exportTableToPDF(title, `Periode: ${dateFrom || 'Awal'} s.d. ${dateTo || 'Terbaru'} · ${rows.length} baris`, columns, rows, reportType, settings);
    showToast('success', 'Laporan PDF berhasil diunduh.');
  };

  const handleExcel = () => {
    exportToExcel(`LQBS_${reportType}`, title, excelRows);
    showToast('success', 'Laporan Excel berhasil diunduh.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan & Rekapitulasi"
        subtitle="Filter dan unduh seluruh laporan tahfidz dalam format PDF resmi atau spreadsheet Excel."
        actions={
          <>
            <button type="button" onClick={() => window.print()} className={btnSecondaryCls}>
              <Printer className="w-4 h-4" /> Cetak
            </button>
            <button type="button" onClick={handleExcel} className={btnSecondaryCls}>
              <FileSpreadsheet className="w-4 h-4" /> Ekspor Excel
            </button>
            <button type="button" onClick={handlePDF} className={btnPrimaryCls}>
              <Download className="w-4 h-4" /> Ekspor PDF
            </button>
          </>
        }
      />

      <SectionCard className="!p-4 no-print">
        <div className="grid sm:grid-cols-3 gap-3">
          <select value={reportType} onChange={(e) => setReportType(e.target.value)} className={inputCls}>
            {REPORT_TYPES.map((rt) => <option key={rt.id} value={rt.id}>{rt.label}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={inputCls} />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={inputCls} />
        </div>
      </SectionCard>

      <SectionCard title={title} subtitle={`${rows.length} baris data sesuai filter`} noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                {columns.map((col) => <th key={col} className="py-3 px-4 whitespace-nowrap">{col}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr><td colSpan={columns.length} className="py-10 text-center text-[#526479]">Tidak ada data pada filter yang dipilih.</td></tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {row.map((cell, cidx) => (
                      <td key={cidx} className="py-3 px-4 whitespace-nowrap tabular-nums text-[#0F243D]">
                        {String(cell)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export function NotificationsPage({ onNavigate }: { onNavigate: (p: NavPageId) => void }) {
  const { profile } = useAuth();
  const { notifications, students, settings, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'setoran' as NotificationItem['type'],
    recipientRole: 'semua',
    relatedPath: 'dashboard',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createNotificationDoc({
        ...form,
        isRead: false,
      });
      await refreshCollection('notifications');
      showToast('success', 'Notifikasi berhasil dikirim.');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengirim notifikasi.');
    }
  };

  const markRead = async (n: NotificationItem) => {
    try {
      await updateDocument('notifications', n.id, { isRead: true });
      await refreshCollection('notifications');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menandai notifikasi.');
    }
  };

  const isStaff = profile?.role !== 'santri' && profile?.role !== 'wali';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifikasi & Pengiriman WhatsApp Wali"
        subtitle="Kelola pengingat jadwal setoran, murojaah, ujian, tasmi', serta pengiriman ringkasan perkembangan ke orang tua/wali."
        actions={
          canWriteOperational && (
            <button type="button" onClick={() => setOpen(true)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Buat Notifikasi
            </button>
          )
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard title="Notifikasi Internal" className="lg:col-span-7" noPadding>
          {notifications.length === 0 ? (
            <EmptyState title="Tidak ada notifikasi" description="Pengingat setoran, ujian, dan rapor akan tampil di sini." />
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${!n.isRead ? 'bg-[#FDF8EC]/40' : ''}`}>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F243D]">{n.title}</div>
                    <p className="text-xs text-[#526479] mt-1 leading-relaxed">{n.message}</p>
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Kategori: {n.type} · Penerima: {n.recipientRole || 'semua'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {n.relatedPath && (
                      <button
                        type="button"
                        onClick={() => onNavigate(n.relatedPath as NavPageId)}
                        className="text-xs font-medium text-[#002B54] hover:underline cursor-pointer"
                      >
                        Buka
                      </button>
                    )}
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(n)}
                        title="Tandai sudah dibaca"
                        className="p-1.5 rounded-lg text-[#0E7C7B] hover:bg-teal-50 cursor-pointer"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {isStaff && (
          <SectionCard
            title="Laporan WhatsApp Orang Tua / Wali"
            subtitle="Pesan menggunakan template resmi sekolah yang dapat disesuaikan di Pengaturan"
            className="lg:col-span-5"
            noPadding
          >
            <div className="divide-y divide-slate-100 text-xs max-h-[460px] overflow-y-auto">
              {students.filter((s) => s.parentPhone).length === 0 ? (
                <div className="p-6 text-center text-[#526479]">Belum ada nomor HP orang tua tercatat.</div>
              ) : (
                students
                  .filter((s) => s.parentPhone)
                  .map((s) => {
                    const msg = (settings.whatsappTemplate || '')
                      .replace('{nama_santri}', s.fullName)
                      .replace('{kelas}', s.className)
                      .replace('{total_juz}', String(s.totalJuz || 0))
                      .replace('{total_ayat}', String(s.totalAyat || 0))
                      .replace('{halaqah}', s.halaqahName)
                      .replace('{pembimbing}', s.teacherName)
                      .replace('{status_target}', s.targetStatus || 'Sedang berjalan');
                    return (
                      <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-[#0F243D] truncate">{s.fullName}</div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            Wali: {s.parentName || '-'} · {s.parentPhone}
                          </div>
                        </div>
                        <a
                          href={buildWhatsAppLink(s.parentPhone, msg)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-[#0E7C7B] bg-teal-50 hover:bg-teal-100 shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Kirim WA
                        </a>
                      </div>
                    );
                  })
              )}
            </div>
          </SectionCard>
        )}
      </div>

      <Modal open={open} title="Buat Notifikasi Internal" onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label="Judul" required>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} required />
          </FormField>
          <FormField label="Pesan" required>
            <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputCls} required />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Jenis">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as NotificationItem['type'] })} className={inputCls}>
                <option value="setoran">Pengingat Setoran</option>
                <option value="murojaah">Pengingat Murojaah</option>
                <option value="ujian">Jadwal Ujian</option>
                <option value="tasmi">Jadwal Tasmi&apos;</option>
                <option value="target">Target Hafalan</option>
                <option value="rapor">Rapor Terbit</option>
              </select>
            </FormField>
            <FormField label="Penerima">
              <select value={form.recipientRole} onChange={(e) => setForm({ ...form, recipientRole: e.target.value })} className={inputCls}>
                <option value="semua">Semua Pengguna</option>
                <option value="ustadz">Pembimbing</option>
                <option value="santri">Santri</option>
                <option value="wali">Orang Tua / Wali</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Kirim</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
