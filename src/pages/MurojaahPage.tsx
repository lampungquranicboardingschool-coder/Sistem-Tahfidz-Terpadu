import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, writeAuditLog } from '../lib/dbService';
import { formatShortDateID, todayISO } from '../lib/quranData';
import type { MurojaahStatus } from '../types/models';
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

const MUROJAAH_STATUSES: MurojaahStatus[] = [
  'Lancar',
  'Cukup lancar',
  'Perlu pengulangan',
  'Belum mencapai standar',
];

export default function MurojaahPage() {
  const { profile } = useAuth();
  const { murojaahRecords, students, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [filterStudent, setFilterStudent] = useState('');
  const [form, setForm] = useState({
    date: todayISO(),
    studentId: '',
    surah: 'Juz 30',
    juz: 30,
    ayahRange: 'An-Naba - An-Nas',
    pageCount: 5,
    fluency: 'Lancar',
    mistakeNotes: '',
    evaluation: '',
    status: 'Lancar' as MurojaahStatus,
  });

  const filtered = useMemo(
    () =>
      murojaahRecords
        .filter((m) => !filterStudent || m.studentId === filterStudent)
        .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [murojaahRecords, filterStudent]
  );

  // Chart: Consistency of murojaah pages by student
  const consistencyData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((m) => {
      const name = m.studentName.split(' ').slice(0, 2).join(' ');
      map.set(name, Number(((map.get(name) || 0) + (m.pageCount || 0)).toFixed(1)));
    });
    return Array.from(map.entries()).map(([name, pages]) => ({ name, pages }));
  }, [filtered]);

  const openCreate = () => {
    setForm({
      date: todayISO(),
      studentId: students[0]?.id || '',
      surah: 'Juz 30',
      juz: 30,
      ayahRange: '1-40',
      pageCount: 5,
      fluency: 'Lancar',
      mistakeNotes: '',
      evaluation: '',
      status: 'Lancar',
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student) {
      showToast('error', 'Pilih santri terlebih dahulu.');
      return;
    }
    try {
      const id = await createDocument(
        'murojaah_records',
        {
          date: form.date,
          studentId: student.id,
          studentName: student.fullName,
          studentOwnerUid: student.ownerUid || '',
          parentUid: student.parentUid || '',
          halaqahId: student.halaqahId || '',
          teacherId: student.teacherId || '',
          teacherName: student.teacherName,
          surah: form.surah,
          juz: Number(form.juz),
          ayahRange: form.ayahRange,
          pageCount: Number(form.pageCount),
          fluency: form.fluency,
          mistakeNotes: form.mistakeNotes,
          evaluation: form.evaluation,
          status: form.status,
        },
        undefined,
        true
      );
      await writeAuditLog(profile, 'CREATE', 'murojaah_records', id, `Mencatat murojaah ${student.fullName}: ${form.surah}`);
      await refreshCollection('murojaah_records');
      showToast('success', 'Catatan murojaah berhasil disimpan.');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan murojaah.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pencatatan Murojaah"
        subtitle="Pantau penguatan hafalan lama santri beserta grafik konsistensi jumlah halaman murojaah."
        actions={
          canWriteOperational && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Catat Murojaah
            </button>
          )
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard
          title="Grafik Konsistensi Murojaah"
          subtitle="Total halaman murojaah tercatat per santri"
          className="lg:col-span-5"
        >
          <div className="h-[240px]">
            {consistencyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#526479]">
                Belum ada data murojaah untuk ditampilkan.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={consistencyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                  <Bar dataKey="pages" name="Halaman" fill="#0E7C7B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Riwayat Murojaah"
          className="lg:col-span-7"
          noPadding
          action={
            <select
              value={filterStudent}
              onChange={(e) => setFilterStudent(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-[#0F243D]"
            >
              <option value="">Semua Santri</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
            </select>
          }
        >
          {filtered.length === 0 ? (
            <EmptyState
              title="Belum ada catatan murojaah"
              description="Tambahkan catatan murojaah untuk memantau kekuatan hafalan santri."
              actionLabel={canWriteOperational ? 'Catat Murojaah' : undefined}
              onAction={canWriteOperational ? openCreate : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-3">Santri</th>
                    <th className="py-3 px-3">Materi</th>
                    <th className="py-3 px-3 text-right">Halaman</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-[#526479]">
                        {formatShortDateID(m.date)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#0F243D]">{m.studentName}</div>
                        <div className="text-[11px] text-[#64748B] truncate max-w-[180px]">{m.mistakeNotes || m.evaluation || '-'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#0F243D]">{m.surah} · Juz {m.juz}</div>
                        <div className="text-[11px] text-[#64748B]">{m.ayahRange || '-'}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0F243D]">
                        {m.pageCount}
                      </td>
                      <td className="py-3 px-4"><StatusText status={m.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      </div>

      <Modal open={open} title="Catat Murojaah Santri" onClose={() => setOpen(false)} maxWidth="max-w-lg">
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
            <FormField label="Surah / Juz yang Dimurojaah" required>
              <input value={form.surah} onChange={(e) => setForm({ ...form, surah: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Juz" required>
              <input type="number" min={1} max={30} value={form.juz} onChange={(e) => setForm({ ...form, juz: Number(e.target.value) })} className={inputCls} required />
            </FormField>
            <FormField label="Rentang Ayat / Surah">
              <input value={form.ayahRange} onChange={(e) => setForm({ ...form, ayahRange: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Jumlah Halaman" required>
              <input type="number" step="0.5" min="0.5" value={form.pageCount} onChange={(e) => setForm({ ...form, pageCount: Number(e.target.value) })} className={inputCls} required />
            </FormField>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Kelancaran">
              <input value={form.fluency} onChange={(e) => setForm({ ...form, fluency: e.target.value })} className={inputCls} placeholder="Sangat Lancar / Lancar / Terbata" />
            </FormField>
            <FormField label="Status Evaluasi" required>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MurojaahStatus })} className={inputCls}>
                {MUROJAAH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Catatan Kesalahan">
            <textarea rows={2} value={form.mistakeNotes} onChange={(e) => setForm({ ...form, mistakeNotes: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Hasil Evaluasi Pembimbing">
            <input value={form.evaluation} onChange={(e) => setForm({ ...form, evaluation: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Murojaah</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
