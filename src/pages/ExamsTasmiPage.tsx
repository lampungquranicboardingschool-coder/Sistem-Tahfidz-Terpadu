import React, { useState } from 'react';
import { Plus, Award, FileText, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import { exportExamCertificatePDF, exportTableToPDF } from '../lib/exportUtils';
import { formatShortDateID, todayISO } from '../lib/quranData';
import type { Exam, ExamStatus, TasmiStatus } from '../types/models';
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

const EXAM_STATUSES: ExamStatus[] = [
  'Dijadwalkan',
  'Lulus',
  'Belum lulus',
  'Mengulang ujian',
  'Dijadwalkan ulang',
];

const TASMI_STATUSES: TasmiStatus[] = ['Dijadwalkan', 'Lulus', 'Belum lulus', 'Perlu pengulangan'];

export function ExamsPage() {
  const { profile } = useAuth();
  const { exams, students, teachers, settings, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [form, setForm] = useState({
    date: todayISO(),
    studentId: '',
    examType: 'Ujian Kenaikan Juz',
    material: 'Juz 30',
    target: 'Minimal 80',
    examinerName: '',
    fluencyScore: 0,
    tajwidScore: 0,
    makhrajScore: 0,
    accuracyScore: 0,
    status: 'Dijadwalkan' as ExamStatus,
    certificateNumber: '',
    notes: '',
  });

  const computedFinal = Math.round(
    (Number(form.fluencyScore) + Number(form.tajwidScore) + Number(form.makhrajScore) + Number(form.accuracyScore)) / 4
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      date: todayISO(),
      studentId: students[0]?.id || '',
      examType: 'Ujian Kenaikan Juz',
      material: 'Juz 30',
      target: 'Minimal 80',
      examinerName: teachers[0]?.fullName || '',
      fluencyScore: 0,
      tajwidScore: 0,
      makhrajScore: 0,
      accuracyScore: 0,
      status: 'Dijadwalkan',
      certificateNumber: `LQBS/THZ/${new Date().getFullYear()}/${String(exams.length + 1).padStart(3, '0')}`,
      notes: '',
    });
    setOpen(true);
  };

  const openEdit = (ex: Exam) => {
    setEditing(ex);
    setForm({
      date: ex.date,
      studentId: ex.studentId,
      examType: ex.examType,
      material: ex.material,
      target: ex.target || '',
      examinerName: ex.examinerName,
      fluencyScore: ex.fluencyScore || 0,
      tajwidScore: ex.tajwidScore || 0,
      makhrajScore: ex.makhrajScore || 0,
      accuracyScore: ex.accuracyScore || 0,
      status: ex.status,
      certificateNumber: ex.certificateNumber || '',
      notes: ex.notes || '',
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    try {
      const payload = {
        date: form.date,
        examType: form.examType,
        material: form.material,
        target: form.target,
        examinerName: form.examinerName || 'Tim Penguji LQBS',
        fluencyScore: Number(form.fluencyScore),
        tajwidScore: Number(form.tajwidScore),
        makhrajScore: Number(form.makhrajScore),
        accuracyScore: Number(form.accuracyScore),
        finalScore: computedFinal,
        status: form.status,
        certificateNumber: form.certificateNumber,
        notes: form.notes,
      };
      if (editing) {
        await updateDocument('exams', editing.id, payload);
        await writeAuditLog(profile, 'UPDATE', 'exams', editing.id, `Memperbarui ujian ${editing.studentName} (${form.status})`);
        showToast('success', 'Hasil ujian tahfidz berhasil diperbarui.');
      } else if (student) {
        const id = await createDocument(
          'exams',
          {
            ...payload,
            studentId: student.id,
            studentName: student.fullName,
            studentOwnerUid: student.ownerUid || '',
            parentUid: student.parentUid || '',
            className: student.className,
            halaqahId: student.halaqahId || '',
          },
          undefined,
          true
        );
        await writeAuditLog(profile, 'CREATE', 'exams', id, `Menjadwalkan ujian ${student.fullName}: ${form.material}`);
        showToast('success', 'Jadwal / hasil ujian tahfidz disimpan.');
      }
      await refreshCollection('exams');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan ujian.');
    }
  };

  const printBeritaAcara = () => {
    exportTableToPDF(
      'Berita Acara Ujian Kenaikan Tahfidz',
      `SMK IT LQBS · Total ${exams.length} peserta ujian tercatat`,
      ['Tanggal', 'Santri', 'Kelas', 'Jenis Ujian', 'Materi', 'Penguji', 'Nilai', 'Status', 'No. Sertifikat'],
      exams.map((e) => [
        e.date,
        e.studentName,
        e.className || '-',
        e.examType,
        e.material,
        e.examinerName,
        e.finalScore || 0,
        e.status,
        e.certificateNumber || '-',
      ]),
      'Berita_Acara_Ujian_LQBS',
      settings
    );
    showToast('success', 'PDF Berita Acara ujian berhasil diunduh.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ujian Kenaikan Tahfidz"
        subtitle="Penjadwalan ujian, penilaian 4 aspek, cetak berita acara, dan penerbitan sertifikat kelulusan tahfidz."
        actions={
          <>
            <button type="button" onClick={printBeritaAcara} className={btnSecondaryCls}>
              <FileText className="w-4 h-4" /> Berita Acara PDF
            </button>
            {canWriteOperational && (
              <button type="button" onClick={openCreate} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" /> Jadwalkan Ujian
              </button>
            )}
          </>
        }
      />

      <SectionCard noPadding>
        {exams.length === 0 ? (
          <EmptyState
            title="Belum ada jadwal ujian"
            description="Buat jadwal ujian kenaikan tahfidz dan cetak sertifikat bagi santri yang lulus."
            actionLabel={canWriteOperational ? 'Jadwalkan Ujian' : undefined}
            onAction={canWriteOperational ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Jenis & Materi Ujian</th>
                  <th className="py-3 px-4">Penguji</th>
                  <th className="py-3 px-4 text-right">Nilai Akhir</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap text-[#526479]">
                      {formatShortDateID(ex.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{ex.studentName}</div>
                      <div className="text-[11px] text-[#64748B]">{ex.className || '-'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#0F243D] font-medium">{ex.examType}</div>
                      <div className="text-[11px] text-[#64748B]">{ex.material}</div>
                    </td>
                    <td className="py-3 px-4 text-[#526479]">{ex.examinerName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F243D]">
                      {ex.finalScore || 0}
                    </td>
                    <td className="py-3 px-4"><StatusText status={ex.status} /></td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        {ex.status === 'Lulus' && (
                          <button
                            type="button"
                            onClick={() => exportExamCertificatePDF(ex, settings)}
                            title="Cetak Sertifikat Kelulusan PDF"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#9A6A0A] bg-[#FDF8EC] hover:bg-[#F6ECD4] cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5" /> Sertifikat
                          </button>
                        )}
                        {canWriteOperational && (
                          <button
                            type="button"
                            onClick={() => openEdit(ex)}
                            title="Input / Edit Nilai Ujian"
                            className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={open} title={editing ? 'Edit / Input Nilai Ujian' : 'Jadwalkan Ujian Tahfidz'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Tanggal Ujian" required>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Santri" required>
              <select value={form.studentId} disabled={Boolean(editing)} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className={inputCls} required>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Jenis Ujian" required>
              <input value={form.examType} onChange={(e) => setForm({ ...form, examType: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Materi (Juz / Surah)" required>
              <input value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Penguji" required>
              <select value={form.examinerName} onChange={(e) => setForm({ ...form, examinerName: e.target.value })} className={inputCls}>
                {teachers.map((t) => <option key={t.id} value={t.fullName}>{t.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Status Kelulusan" required>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ExamStatus })} className={inputCls}>
                {EXAM_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormField label="Kelancaran">
              <input type="number" min={0} max={100} value={form.fluencyScore} onChange={(e) => setForm({ ...form, fluencyScore: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Tajwid">
              <input type="number" min={0} max={100} value={form.tajwidScore} onChange={(e) => setForm({ ...form, tajwidScore: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Makhraj">
              <input type="number" min={0} max={100} value={form.makhrajScore} onChange={(e) => setForm({ ...form, makhrajScore: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Ketepatan">
              <input type="number" min={0} max={100} value={form.accuracyScore} onChange={(e) => setForm({ ...form, accuracyScore: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs flex justify-between">
            <span>Nilai Akhir Otomatis</span>
            <strong className="font-mono tabular-nums text-[#002B54]">{computedFinal}</strong>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Nomor Sertifikat">
              <input value={form.certificateNumber} onChange={(e) => setForm({ ...form, certificateNumber: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Catatan Penguji">
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Ujian</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function TasmiPage() {
  const { profile } = useAuth();
  const { tasmiRecords, students, teachers, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: todayISO(),
    studentId: '',
    material: "Tasmi' 1 Juz (Juz 30)",
    juzCount: 1,
    examinerName: '',
    mistakeCount: 0,
    score: 90,
    status: 'Dijadwalkan' as TasmiStatus,
    evaluationNotes: '',
    documentationNote: '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student) return;
    try {
      const id = await createDocument(
        'tasmi_records',
        {
          date: form.date,
          studentId: student.id,
          studentName: student.fullName,
          studentOwnerUid: student.ownerUid || '',
          parentUid: student.parentUid || '',
          halaqahId: student.halaqahId || '',
          material: form.material,
          juzCount: Number(form.juzCount),
          examinerName: form.examinerName || teachers[0]?.fullName || 'Tim Penguji LQBS',
          mistakeCount: Number(form.mistakeCount),
          score: Number(form.score),
          status: form.status,
          evaluationNotes: form.evaluationNotes,
          documentationNote: form.documentationNote,
        },
        undefined,
        true
      );
      await writeAuditLog(profile, 'CREATE', 'tasmi_records', id, `Tasmi' ${student.fullName}: ${form.material}`);
      await refreshCollection('tasmi_records');
      showToast('success', "Catatan tasmi' berhasil disimpan.");
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : "Gagal menyimpan tasmi'.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasmi' & Ujian Hafalan"
        subtitle="Penjadwalan tasmi' sekali duduk, pencatatan jumlah kesalahan, nilai evaluasi, dan catatan dokumentasi."
        actions={
          canWriteOperational && (
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, studentId: students[0]?.id || '', examinerName: teachers[0]?.fullName || '' });
                setOpen(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" /> Jadwalkan Tasmi&apos;
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {tasmiRecords.length === 0 ? (
          <EmptyState title="Belum ada riwayat tasmi'" description="Jadwalkan kegiatan tasmi' untuk melatih kelancaran hafalan santri." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Materi</th>
                  <th className="py-3 px-4">Penguji</th>
                  <th className="py-3 px-4 text-right">Kesalahan</th>
                  <th className="py-3 px-4 text-right">Nilai</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {tasmiRecords.map((ts) => (
                  <tr key={ts.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap text-[#526479]">{formatShortDateID(ts.date)}</td>
                    <td className="py-3 px-4 font-medium text-[#0F243D]">{ts.studentName}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#0F243D]">{ts.material}</div>
                      <div className="text-[11px] text-[#64748B]">{ts.documentationNote || ts.evaluationNotes || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-[#526479]">{ts.examinerName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{ts.mistakeCount ?? 0}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F243D]">{ts.score ?? 0}</td>
                    <td className="py-3 px-5"><StatusText status={ts.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={open} title="Jadwalkan / Catat Tasmi'" onClose={() => setOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Tanggal" required>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Santri" required>
              <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className={inputCls} required>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Materi Tasmi' (Juz / Surah)" required>
            <input value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className={inputCls} required />
          </FormField>
          <div className="grid sm:grid-cols-3 gap-3">
            <FormField label="Jumlah Juz">
              <input type="number" step="0.5" value={form.juzCount} onChange={(e) => setForm({ ...form, juzCount: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Jumlah Kesalahan">
              <input type="number" min={0} value={form.mistakeCount} onChange={(e) => setForm({ ...form, mistakeCount: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Nilai">
              <input type="number" min={0} max={100} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Penguji">
              <select value={form.examinerName} onChange={(e) => setForm({ ...form, examinerName: e.target.value })} className={inputCls}>
                {teachers.map((t) => <option key={t.id} value={t.fullName}>{t.fullName}</option>)}
              </select>
            </FormField>
            <FormField label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TasmiStatus })} className={inputCls}>
                {TASMI_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Catatan Evaluasi">
            <textarea rows={2} value={form.evaluationNotes} onChange={(e) => setForm({ ...form, evaluationNotes: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Catatan Dokumentasi Kegiatan">
            <input value={form.documentationNote} onChange={(e) => setForm({ ...form, documentationNote: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Tasmi&apos;</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
