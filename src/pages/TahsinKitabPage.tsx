import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, writeAuditLog } from '../lib/dbService';
import {
  KITAB_CHAPTERS,
  TAHSIN_TOPICS,
  formatShortDateID,
  scoreToGrade,
  todayISO,
} from '../lib/quranData';
import type { KitabName, LearningStatus } from '../types/models';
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

const LEARNING_STATUSES: LearningStatus[] = [
  'Belum mulai',
  'Sedang dipelajari',
  'Selesai',
  'Lulus evaluasi',
];

export function TahsinPage() {
  const { profile } = useAuth();
  const { tahsinRecords, students, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: todayISO(),
    studentId: '',
    topic: TAHSIN_TOPICS[0],
    score: 86,
    status: 'Selesai' as LearningStatus,
    notes: '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student) return;
    try {
      const id = await createDocument(
        'tahsin_records',
        {
          date: form.date,
          studentId: student.id,
          studentName: student.fullName,
          studentOwnerUid: student.ownerUid || '',
          parentUid: student.parentUid || '',
          halaqahId: student.halaqahId || '',
          teacherId: student.teacherId || '',
          teacherName: student.teacherName,
          topic: form.topic,
          score: Number(form.score),
          grade: scoreToGrade(Number(form.score)),
          status: form.status,
          notes: form.notes,
        },
        undefined,
        true
      );
      await writeAuditLog(profile, 'CREATE', 'tahsin_records', id, `Penilaian tahsin ${student.fullName}: ${form.topic}`);
      await refreshCollection('tahsin_records');
      showToast('success', 'Penilaian tahsin berhasil disimpan.');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan penilaian tahsin.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Program Tahsin Al-Qur'an"
        subtitle="Evaluasi penguasaan 8 materi pokok tahsin: makharijul huruf, sifatul huruf, hukum nun/mim sukun, mad, qalqalah, waqaf ibtida, dan praktik tajwid."
        actions={
          canWriteOperational && (
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, studentId: students[0]?.id || '', date: todayISO() });
                setOpen(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" /> Catat Penilaian Tahsin
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {tahsinRecords.length === 0 ? (
          <EmptyState
            title="Belum ada penilaian tahsin"
            description="Catat progres penguasaan tajwid dan makhraj masing-masing santri."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Materi Tahsin</th>
                  <th className="py-3 px-4 text-right">Nilai</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5">Catatan Pembimbing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {tahsinRecords.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap text-[#526479]">
                      {formatShortDateID(t.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F243D]">{t.studentName}</td>
                    <td className="py-3 px-4 text-[#0F243D]">{t.topic}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0F243D]">
                      {t.score}
                    </td>
                    <td className="py-3 px-4"><StatusText status={t.status} /></td>
                    <td className="py-3 px-5 text-[#526479]">{t.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={open} title="Catat Penilaian Tahsin" onClose={() => setOpen(false)} maxWidth="max-w-lg">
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
          <FormField label="Materi Tahsin" required>
            <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={inputCls}>
              {TAHSIN_TOPICS.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
            </select>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Nilai (0-100)" required>
              <input type="number" min={0} max={100} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} className={inputCls} required />
            </FormField>
            <FormField label="Status Penyelesaian" required>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })} className={inputCls}>
                {LEARNING_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Catatan Pembimbing">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function KitabPage() {
  const { profile } = useAuth();
  const { kitabRecords, students, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [filterKitab, setFilterKitab] = useState('');
  const [form, setForm] = useState({
    date: todayISO(),
    studentId: '',
    kitabName: 'Kitab Tuhfatul Athfal' as KitabName,
    chapter: KITAB_CHAPTERS['Kitab Tuhfatul Athfal'][0],
    status: 'Sedang dipelajari' as LearningStatus,
    evaluation: '',
    completionDate: '',
    notes: '',
  });

  const filtered = kitabRecords.filter((k) => !filterKitab || k.kitabName === filterKitab);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student) return;
    try {
      const id = await createDocument(
        'kitab_records',
        {
          date: form.date,
          studentId: student.id,
          studentName: student.fullName,
          studentOwnerUid: student.ownerUid || '',
          parentUid: student.parentUid || '',
          halaqahId: student.halaqahId || '',
          teacherId: student.teacherId || '',
          teacherName: student.teacherName,
          kitabName: form.kitabName,
          chapter: form.chapter,
          status: form.status,
          evaluation: form.evaluation,
          completionDate: form.completionDate,
          notes: form.notes,
        },
        undefined,
        true
      );
      await writeAuditLog(profile, 'CREATE', 'kitab_records', id, `Pembelajaran ${form.kitabName} - ${student.fullName}`);
      await refreshCollection('kitab_records');
      showToast('success', 'Catatan pembelajaran kitab berhasil disimpan.');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan data kitab.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pembelajaran Kitab Tajwid"
        subtitle="Pantau penyelesaian bab dan tanggal kelulusan Kitab Al-Jazari serta Kitab Tuhfatul Athfal."
        actions={
          canWriteOperational && (
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, studentId: students[0]?.id || '', date: todayISO() });
                setOpen(true);
              }}
              className={btnPrimaryCls}
            >
              <Plus className="w-4 h-4" /> Catat Progres Kitab
            </button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {['', 'Kitab Tuhfatul Athfal', 'Kitab Al-Jazari'].map((k) => (
          <button
            key={k || 'all'}
            type="button"
            onClick={() => setFilterKitab(k)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              filterKitab === k ? 'bg-white text-[#0F243D] shadow-sm' : 'text-[#526479] hover:text-[#0F243D]'
            }`}
          >
            {k || 'Semua Kitab'}
          </button>
        ))}
      </div>

      <SectionCard noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada catatan kitab tajwid"
            description="Catat pembelajaran Kitab Al-Jazari dan Tuhfatul Athfal serta kelulusannya."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Kitab & Bab / Materi</th>
                  <th className="py-3 px-4">Evaluasi</th>
                  <th className="py-3 px-4">Tgl Lulus</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap text-[#526479]">
                      {formatShortDateID(k.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F243D]">{k.studentName}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{k.kitabName}</div>
                      <div className="text-[11px] text-[#64748B]">{k.chapter}</div>
                    </td>
                    <td className="py-3 px-4 text-[#0F243D]">{k.evaluation || '-'}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#0E7C7B]">
                      {k.completionDate ? formatShortDateID(k.completionDate) : '-'}
                    </td>
                    <td className="py-3 px-5"><StatusText status={k.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={open} title="Catat Progres Kitab Tajwid" onClose={() => setOpen(false)} maxWidth="max-w-lg">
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
            <FormField label="Nama Kitab" required>
              <select
                value={form.kitabName}
                onChange={(e) => {
                  const kn = e.target.value as KitabName;
                  setForm({ ...form, kitabName: kn, chapter: KITAB_CHAPTERS[kn][0] });
                }}
                className={inputCls}
              >
                <option value="Kitab Tuhfatul Athfal">Kitab Tuhfatul Athfal</option>
                <option value="Kitab Al-Jazari">Kitab Al-Jazari</option>
              </select>
            </FormField>
            <FormField label="Status" required>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })} className={inputCls}>
                {LEARNING_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Materi / Bab" required>
            <select value={form.chapter} onChange={(e) => setForm({ ...form, chapter: e.target.value })} className={inputCls}>
              {KITAB_CHAPTERS[form.kitabName].map((ch) => <option key={ch} value={ch}>{ch}</option>)}
            </select>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Hasil Evaluasi">
              <input value={form.evaluation} onChange={(e) => setForm({ ...form, evaluation: e.target.value })} className={inputCls} placeholder="Contoh: Mumtaz (92)" />
            </FormField>
            <FormField label="Tanggal Kelulusan Kitab">
              <input type="date" value={form.completionDate} onChange={(e) => setForm({ ...form, completionDate: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Catatan Pembimbing">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
