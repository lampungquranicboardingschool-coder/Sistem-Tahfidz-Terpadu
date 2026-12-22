import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import type {
  PeriodType,
  Program,
  ProgramType,
  TahfidzTarget,
  TargetStatus,
} from '../types/models';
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

const PROGRAM_TYPES: ProgramType[] = [
  "Tahfidz Al-Qur'an",
  'Murojaah',
  'Tahsin',
  'Hafalan Doa Harian',
  'Hafalan Hadis',
  'Pembelajaran Kitab Tajwid',
];

const TARGET_STATUSES: TargetStatus[] = [
  'Belum dimulai',
  'Sedang berjalan',
  'Mencapai target',
  'Melampaui target',
  'Memerlukan pendampingan',
];

export function ProgramsPage() {
  const { profile } = useAuth();
  const { programs, teachers, students, canManageMaster, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Program | null>(null);
  const [form, setForm] = useState({
    name: '',
    type: "Tahfidz Al-Qur'an" as ProgramType,
    description: '',
    targetText: '',
    period: 'Semester',
    teacherId: '',
    teacherName: '',
    participantCount: students.length,
    indicator: '',
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      type: "Tahfidz Al-Qur'an",
      description: '',
      targetText: '',
      period: 'Semester',
      teacherId: teachers[0]?.id || '',
      teacherName: teachers[0]?.fullName || '',
      participantCount: students.length,
      indicator: '',
      isActive: true,
    });
    setOpen(true);
  };

  const openEdit = (p: Program) => {
    setEditing(p);
    setForm({
      name: p.name,
      type: p.type,
      description: p.description || '',
      targetText: p.targetText || '',
      period: p.period,
      teacherId: p.teacherId || '',
      teacherName: p.teacherName || '',
      participantCount: p.participantCount || 0,
      indicator: p.indicator || '',
      isActive: p.isActive,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateDocument('programs', editing.id, form);
        await writeAuditLog(profile, 'UPDATE', 'programs', editing.id, `Memperbarui program ${form.name}`);
        showToast('success', 'Program tahfidz diperbarui.');
      } else {
        const id = await createDocument('programs', form);
        await writeAuditLog(profile, 'CREATE', 'programs', id, `Menambahkan program ${form.name}`);
        showToast('success', 'Program tahfidz baru ditambahkan.');
      }
      await refreshCollection('programs');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan program.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Program Tahfidz & Pembelajaran Al-Qur'an"
        subtitle="Kelola kurikulum Tahfidz, Murojaah, Tahsin, Hafalan Doa Harian, Hafalan Hadis, dan Kitab Tajwid."
        actions={
          canManageMaster && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Tambah Program
            </button>
          )
        }
      />

      {programs.length === 0 ? (
        <SectionCard>
          <EmptyState
            title="Belum ada program tahfidz"
            description="Tambahkan program pembelajaran Al-Qur'an untuk memandu target halaqah."
            actionLabel={canManageMaster ? 'Tambah Program' : undefined}
            onAction={canManageMaster ? openCreate : undefined}
          />
        </SectionCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {programs.map((p) => (
            <SectionCard
              key={p.id}
              title={p.name}
              subtitle={`${p.type} · Periode ${p.period}`}
              action={
                canManageMaster && (
                  <button type="button" onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 cursor-pointer">
                    <Edit2 className="w-4 h-4" />
                  </button>
                )
              }
            >
              <p className="text-xs text-[#526479] leading-relaxed mb-4">{p.description || '-'}</p>
              <div className="space-y-2 text-xs pt-3 border-t border-slate-100">
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748B]">Target</span>
                  <span className="font-medium text-[#0F243D] text-right">{p.targetText || '-'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748B]">Pembimbing</span>
                  <span className="text-[#0F243D] text-right">{p.teacherName || '-'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748B]">Indikator Keberhasilan</span>
                  <span className="text-[#0E7C7B] text-right">{p.indicator || '-'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748B]">Peserta / Status</span>
                  <span className="font-mono tabular-nums text-[#0F243D]">
                    {p.participantCount || 0} santri · <StatusText status={p.isActive ? 'Aktif' : 'Nonaktif'} />
                  </span>
                </div>
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? 'Edit Program Tahfidz' : 'Tambah Program Tahfidz'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Nama Program" required>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Jenis Program" required>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ProgramType })} className={inputCls}>
                {PROGRAM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>
            <FormField label="Periode" required>
              <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className={inputCls}>
                <option value="Harian">Harian</option>
                <option value="Mingguan">Mingguan</option>
                <option value="Bulanan">Bulanan</option>
                <option value="Semester">Semester</option>
                <option value="Tahunan">Tahunan</option>
              </select>
            </FormField>
            <FormField label="Pembimbing">
              <select
                value={form.teacherId}
                onChange={(e) => {
                  const t = teachers.find((x) => x.id === e.target.value);
                  setForm({ ...form, teacherId: e.target.value, teacherName: t?.fullName || '' });
                }}
                className={inputCls}
              >
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Deskripsi">
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Target Program">
              <input value={form.targetText} onChange={(e) => setForm({ ...form, targetText: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Jumlah Peserta">
              <input type="number" value={form.participantCount} onChange={(e) => setForm({ ...form, participantCount: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Indikator Keberhasilan">
            <input value={form.indicator} onChange={(e) => setForm({ ...form, indicator: e.target.value })} className={inputCls} />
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

export function TargetsPage() {
  const { profile } = useAuth();
  const { targets, students, canWriteOperational, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TahfidzTarget | null>(null);
  const [filterPeriod, setFilterPeriod] = useState('');
  const [form, setForm] = useState({
    studentId: '',
    studentName: '',
    periodType: 'Bulanan' as PeriodType,
    periodLabel: 'Desember 2026',
    targetJuz: 0.5,
    targetPages: 10,
    targetAyat: 100,
    achievedPages: 0,
    achievedAyat: 0,
    status: 'Sedang berjalan' as TargetStatus,
    notes: '',
  });

  const filtered = targets.filter((t) => !filterPeriod || t.periodType === filterPeriod);

  const openCreate = () => {
    setEditing(null);
    setForm({
      studentId: students[0]?.id || '',
      studentName: students[0]?.fullName || '',
      periodType: 'Bulanan',
      periodLabel: 'Desember 2026',
      targetJuz: 0.5,
      targetPages: 10,
      targetAyat: 100,
      achievedPages: 0,
      achievedAyat: 0,
      status: 'Sedang berjalan',
      notes: '',
    });
    setOpen(true);
  };

  const openEdit = (t: TahfidzTarget) => {
    setEditing(t);
    setForm({
      studentId: t.studentId,
      studentName: t.studentName,
      periodType: t.periodType,
      periodLabel: t.periodLabel,
      targetJuz: t.targetJuz || 0,
      targetPages: t.targetPages || 0,
      targetAyat: t.targetAyat || 0,
      achievedPages: t.achievedPages || 0,
      achievedAyat: t.achievedAyat || 0,
      status: t.status,
      notes: t.notes || '',
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    try {
      const payload = {
        ...form,
        studentName: student?.fullName || form.studentName,
        studentOwnerUid: student?.ownerUid || '',
        parentUid: student?.parentUid || '',
        halaqahId: student?.halaqahId || '',
        teacherId: student?.teacherId || '',
        targetJuz: Number(form.targetJuz) || 0,
        targetPages: Number(form.targetPages) || 0,
        targetAyat: Number(form.targetAyat) || 0,
        achievedPages: Number(form.achievedPages) || 0,
        achievedAyat: Number(form.achievedAyat) || 0,
      };
      if (editing) {
        await updateDocument('tahfidz_targets', editing.id, payload);
        await writeAuditLog(profile, 'UPDATE', 'tahfidz_targets', editing.id, `Memperbarui target ${payload.studentName}`);
        showToast('success', 'Target hafalan diperbarui.');
      } else {
        const id = await createDocument('tahfidz_targets', payload);
        await writeAuditLog(profile, 'CREATE', 'tahfidz_targets', id, `Menetapkan target ${payload.studentName}`);
        showToast('success', 'Target hafalan baru disimpan.');
      }
      if (student && canWriteOperational) {
        await updateDocument('students', student.id, { targetStatus: form.status });
        await refreshCollection('students');
      }
      await refreshCollection('tahfidz_targets');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan target.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Target Hafalan Santri"
        subtitle="Atur target hafalan harian, mingguan, bulanan, semester, dan tahunan sesuai kemampuan masing-masing santri."
        actions={
          canWriteOperational && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Tetapkan Target
            </button>
          )
        }
      />

      {/* Interactive Period Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {['', 'Harian', 'Mingguan', 'Bulanan', 'Semester', 'Tahunan'].map((p) => (
          <button
            key={p || 'all'}
            type="button"
            onClick={() => setFilterPeriod(p)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              filterPeriod === p
                ? 'bg-white text-[#0F243D] shadow-sm'
                : 'text-[#526479] hover:text-[#0F243D]'
            }`}
          >
            {p || 'Semua Periode'}
          </button>
        ))}
      </div>

      <SectionCard noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada target hafalan"
            description="Tetapkan target hafalan individual untuk memantau capaian santri."
            actionLabel={canWriteOperational ? 'Tetapkan Target Pertama' : undefined}
            onAction={canWriteOperational ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Santri</th>
                  <th className="py-3 px-4">Periode</th>
                  <th className="py-3 px-4 text-right">Target</th>
                  <th className="py-3 px-4 text-right">Capaian</th>
                  <th className="py-3 px-4 w-44">Progres</th>
                  <th className="py-3 px-4">Indikator</th>
                  {canWriteOperational && <th className="py-3 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((t) => {
                  const pct =
                    t.targetAyat && t.targetAyat > 0
                      ? Math.min(100, Math.round(((t.achievedAyat || 0) / t.targetAyat) * 100))
                      : 0;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <div className="font-medium text-[#0F243D]">{t.studentName}</div>
                        <div className="text-[11px] text-[#64748B] truncate max-w-[200px]">{t.notes || '-'}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#0F243D]">
                        {t.periodType} <span className="text-[#64748B]">· {t.periodLabel}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {t.targetPages || 0} hal · {t.targetAyat || 0} ayat
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-[#0E7C7B]">
                        {t.achievedPages || 0} hal · {t.achievedAyat || 0} ayat
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#002B54] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="font-mono tabular-nums text-[11px] text-[#526479] w-8 text-right">{pct}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4"><StatusText status={t.status} /></td>
                      {canWriteOperational && (
                        <td className="py-3 px-5 text-right">
                          <button type="button" onClick={() => openEdit(t)} className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 cursor-pointer">
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal open={open} title={editing ? 'Edit Target Hafalan' : 'Tetapkan Target Hafalan'} onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Santri" required>
              <select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className={inputCls} required>
                {students.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.className})</option>)}
              </select>
            </FormField>
            <FormField label="Status Indikator" required>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TargetStatus })} className={inputCls}>
                {TARGET_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </FormField>
            <FormField label="Jenis Periode" required>
              <select value={form.periodType} onChange={(e) => setForm({ ...form, periodType: e.target.value as PeriodType })} className={inputCls}>
                <option value="Harian">Harian</option>
                <option value="Mingguan">Mingguan</option>
                <option value="Bulanan">Bulanan</option>
                <option value="Semester">Semester</option>
                <option value="Tahunan">Tahunan</option>
              </select>
            </FormField>
            <FormField label="Label Periode" required>
              <input value={form.periodLabel} onChange={(e) => setForm({ ...form, periodLabel: e.target.value })} className={inputCls} placeholder="Desember 2026" required />
            </FormField>
            <FormField label="Target Juz">
              <input type="number" step="0.1" value={form.targetJuz} onChange={(e) => setForm({ ...form, targetJuz: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Target Halaman">
              <input type="number" value={form.targetPages} onChange={(e) => setForm({ ...form, targetPages: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Target Ayat">
              <input type="number" value={form.targetAyat} onChange={(e) => setForm({ ...form, targetAyat: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Ayat Tercapai">
              <input type="number" value={form.achievedAyat} onChange={(e) => setForm({ ...form, achievedAyat: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Catatan Pembimbing">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan Target</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
