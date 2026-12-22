import React, { useState } from 'react';
import { Plus, Download, Eye, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import { exportRaporPDF } from '../lib/exportUtils';
import { LQBS_LOGO_URL } from '../lib/firebase';
import { formatDateID, todayISO } from '../lib/quranData';
import type { TahfidzReport } from '../types/models';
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

export default function RaporPage() {
  const { profile } = useAuth();
  const {
    reports,
    students,
    memorizationRecords,
    murojaahRecords,
    exams,
    kitabRecords,
    settings,
    canWriteOperational,
    canManageMaster,
    refreshCollection,
    showToast,
  } = useData();

  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<TahfidzReport | null>(null);
  const [form, setForm] = useState({
    studentId: '',
    periodType: 'Semester' as 'Bulanan' | 'Semester',
    periodLabel: `Semester ${settings.activeSemester} ${settings.activeAcademicYear}`,
    teacherNotes: 'Ananda menunjukkan adab dan kedisiplinan yang baik selama mengikuti program tahfidz.',
    recommendation: 'Pertahankan konsistensi murojaah harian dan tingkatkan target hafalan baru pekan depan.',
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student) return;

    const recs = memorizationRecords.filter((r) => r.studentId === student.id);
    const ziyadah = recs.filter((r) => r.type === 'Hafalan Baru (Ziyadah)');
    const murojaahCount = murojaahRecords.filter((m) => m.studentId === student.id).length + recs.filter((r) => r.type === 'Murojaah').length;

    const tajwidAvg =
      recs.length > 0
        ? Math.round(recs.reduce((s, r) => s + (r.tajwidScore ?? r.score), 0) / recs.length)
        : 85;
    const makhrajAvg =
      recs.length > 0
        ? Math.round(recs.reduce((s, r) => s + (r.makhrajScore ?? r.score), 0) / recs.length)
        : 85;

    const latestExam = exams.find((ex) => ex.studentId === student.id);
    const completedKitabs = kitabRecords.filter((k) => k.studentId === student.id);

    try {
      const id = await createDocument(
        'tahfidz_reports',
        {
          periodType: form.periodType,
          periodLabel: form.periodLabel,
          academicYear: settings.activeAcademicYear,
          studentId: student.id,
          studentName: student.fullName,
          studentOwnerUid: student.ownerUid || '',
          parentUid: student.parentUid || '',
          className: student.className,
          halaqahName: student.halaqahName,
          teacherName: student.teacherName,
          ziyadahCount: ziyadah.length,
          murojaahCount,
          totalJuz: student.totalJuz || 0,
          totalPages: student.totalPages || 0,
          totalAyat: student.totalAyat || 0,
          targetStatus: student.targetStatus || 'Sedang berjalan',
          tajwidAvg,
          makhrajAvg,
          examSummary: latestExam ? `${latestExam.examType}: ${latestExam.status} (${latestExam.finalScore || 0})` : 'Belum mengikuti ujian',
          kitabSummary: completedKitabs.length > 0 ? completedKitabs.map((k) => `${k.kitabName} (${k.status})`).slice(0, 2).join(', ') : 'Sedang berjalan',
          teacherNotes: form.teacherNotes,
          recommendation: form.recommendation,
          status: 'Draf',
          verifiedBy: '',
          issuedDate: todayISO(),
        },
        undefined,
        true
      );
      await writeAuditLog(profile, 'CREATE', 'tahfidz_reports', id, `Membuat rapor ${form.periodLabel} untuk ${student.fullName}`);
      await refreshCollection('tahfidz_reports');
      showToast('success', `Rapor tahfidz ${student.fullName} berhasil dibuat otomatis.`);
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal membuat rapor.');
    }
  };

  const handlePublish = async (r: TahfidzReport) => {
    try {
      await updateDocument('tahfidz_reports', r.id, {
        status: 'Diterbitkan',
        verifiedBy: profile?.displayName || settings.coordinatorName || 'Koordinator Tahfidz',
        issuedDate: todayISO(),
      });
      await writeAuditLog(profile, 'PUBLISH', 'tahfidz_reports', r.id, `Menerbitkan rapor ${r.studentName}`);
      await refreshCollection('tahfidz_reports');
      showToast('success', `Rapor ${r.studentName} telah diterbitkan.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menerbitkan rapor.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapor Tahfidz Santri"
        subtitle="Susun rapor bulanan atau semester secara otomatis dari database lengkap dengan tanda tangan pembimbing, koordinator, dan kepala sekolah."
        actions={
          canWriteOperational && (
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, studentId: students[0]?.id || '' });
                setOpen(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" /> Buat Rapor Otomatis
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {reports.length === 0 ? (
          <EmptyState
            title="Belum ada rapor tahfidz diterbitkan"
            description="Klik Buat Rapor Otomatis untuk merangkum capaian ziyadah, murojaah, tajwid, makhraj, ujian, dan kitab santri."
            actionLabel={canWriteOperational ? 'Buat Rapor Otomatis' : undefined}
            onAction={canWriteOperational ? () => { setForm({ ...form, studentId: students[0]?.id || '' }); setOpen(true); } : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Periode</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4 text-right">Hafalan Baru</th>
                  <th className="py-3 px-4 text-right">Tajwid / Makhraj</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="font-medium text-[#0F243D]">{r.periodType}</div>
                      <div className="text-[11px] text-[#64748B]">{r.periodLabel}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{r.studentName}</div>
                      <div className="text-[11px] text-[#64748B]">{r.className || '-'} · {r.halaqahName || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {r.totalJuz ?? 0} Juz · {r.totalAyat ?? 0} ayat
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {r.tajwidAvg ?? 0} / {r.makhrajAvg ?? 0}
                    </td>
                    <td className="py-3 px-4"><StatusText status={r.status} /></td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreview(r)}
                          className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#002B54] cursor-pointer"
                          title="Lihat Pratinjau Rapor"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canManageMaster && r.status !== 'Diterbitkan' && (
                          <button
                            type="button"
                            onClick={() => handlePublish(r)}
                            className="p-1.5 rounded-lg text-[#0E7C7B] hover:bg-teal-50 cursor-pointer"
                            title="Verifikasi & Terbitkan Rapor"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => exportRaporPDF(r, settings)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#002B54] text-white hover:bg-[#0F3D6B] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Generate Rapor Modal */}
      <Modal open={open} title="Buat Rapor Tahfidz Otomatis" onClose={() => setOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleGenerate} className="space-y-4">
          <FormField label="Pilih Santri" required>
            <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className={inputCls} required>
              {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.className})</option>)}
            </select>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Jenis Periode">
              <select value={form.periodType} onChange={(e) => setForm({ ...form, periodType: e.target.value as 'Bulanan' | 'Semester' })} className={inputCls}>
                <option value="Bulanan">Bulanan</option>
                <option value="Semester">Semester</option>
              </select>
            </FormField>
            <FormField label="Label Periode" required>
              <input value={form.periodLabel} onChange={(e) => setForm({ ...form, periodLabel: e.target.value })} className={inputCls} required />
            </FormField>
          </div>
          <FormField label="Catatan Pembimbing">
            <textarea rows={3} value={form.teacherNotes} onChange={(e) => setForm({ ...form, teacherNotes: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Rekomendasi Pengembangan Hafalan">
            <textarea rows={2} value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Susun Rapor</button>
          </div>
        </form>
      </Modal>

      {/* Preview Rapor Modal */}
      <Modal
        open={Boolean(preview)}
        title="Pratinjau Rapor Tahfidz LQBS"
        onClose={() => setPreview(null)}
        maxWidth="max-w-3xl"
      >
        {preview && (
          <div className="space-y-6">
            <div className="border-2 border-[#002B54] p-1 rounded-sm">
              <div className="border border-[#C88E1A] p-6 space-y-5 bg-white">
                <div className="flex items-center justify-between border-b-2 border-[#C88E1A] pb-4 gap-4">
                  <img src={LQBS_LOGO_URL} alt="Logo LQBS" className="w-16 h-16 object-contain" referrerPolicy="no-referrer" />
                  <div className="text-center flex-1">
                    <div className="font-serif text-xl font-bold text-[#002B54] tracking-wide">
                      RAPOR PERKEMBANGAN TAHFIDZ
                    </div>
                    <div className="text-xs font-semibold text-[#0E7C7B] mt-0.5">{settings.schoolName}</div>
                    <div className="text-[11px] text-[#526479]">{settings.institutionName} · {preview.periodType} {preview.periodLabel}</div>
                  </div>
                  <div className="w-16 hidden sm:block" />
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  <div>Nama Santri: <strong>{preview.studentName}</strong></div>
                  <div>Tahun Ajaran: <strong className="font-mono">{preview.academicYear}</strong></div>
                  <div>Kelas / Halaqah: <strong>{preview.className} · {preview.halaqahName}</strong></div>
                  <div>Tanggal Terbit: <strong>{formatDateID(preview.issuedDate)}</strong></div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center border-y border-slate-200 py-3">
                  <div>
                    <div className="text-lg font-semibold font-mono text-[#002B54]">{preview.totalJuz ?? 0} Juz</div>
                    <div className="text-[11px] text-[#64748B]">Hafalan Baru</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono text-[#0E7C7B]">{preview.ziyadahCount ?? 0}</div>
                    <div className="text-[11px] text-[#64748B]">Setoran Baru</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono text-[#C88E1A]">{preview.murojaahCount ?? 0}</div>
                    <div className="text-[11px] text-[#64748B]">Murojaah</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold font-mono text-[#0F243D]">{preview.tajwidAvg ?? 0}</div>
                    <div className="text-[11px] text-[#64748B]">Nilai Tajwid</div>
                  </div>
                </div>

                <div className="text-xs space-y-2 text-[#0F243D]">
                  <p><strong>Ujian Tahfidz:</strong> {preview.examSummary || '-'}</p>
                  <p><strong>Pembelajaran Kitab:</strong> {preview.kitabSummary || '-'}</p>
                  <p><strong>Catatan Pembimbing:</strong> {preview.teacherNotes}</p>
                  <p><strong>Rekomendasi:</strong> {preview.recommendation}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 text-center text-[11px] text-[#526479]">
                  <div>
                    <div>Pembimbing Halaqah</div>
                    <div className="mt-10 font-semibold text-[#0F243D]">{preview.teacherName}</div>
                  </div>
                  <div>
                    <div>Koordinator Tahfidz</div>
                    <div className="mt-10 font-semibold text-[#0F243D]">{settings.coordinatorName}</div>
                  </div>
                  <div>
                    <div>Kepala Sekolah</div>
                    <div className="mt-10 font-semibold text-[#0F243D]">{settings.principalName}</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setPreview(null)} className={btnSecondaryCls}>Tutup</button>
              <button type="button" onClick={() => exportRaporPDF(preview, settings)} className={btnPrimaryCls}>
                <Download className="w-4 h-4" /> Unduh PDF Resmi
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
