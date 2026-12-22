import React, { useMemo, useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import type { Halaqah, SchoolClass } from '../types/models';
import {
  EmptyState,
  FormField,
  MetricTile,
  Modal,
  PageHeader,
  SectionCard,
  StatusText,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/ui/Primitives';

export function ClassesPage() {
  const { profile } = useAuth();
  const { classes, students, settings, canManageMaster, refreshCollection, showToast } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [form, setForm] = useState({
    name: '',
    level: 'Kelas X',
    academicYear: settings.activeAcademicYear,
    homeroomTeacher: '',
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', level: 'Kelas X', academicYear: settings.activeAcademicYear, homeroomTeacher: '', isActive: true });
    setOpen(true);
  };

  const openEdit = (c: SchoolClass) => {
    setEditing(c);
    setForm({
      name: c.name,
      level: c.level,
      academicYear: c.academicYear,
      homeroomTeacher: c.homeroomTeacher || '',
      isActive: c.isActive,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateDocument('classes', editing.id, form);
        await writeAuditLog(profile, 'UPDATE', 'classes', editing.id, `Memperbarui kelas ${form.name}`);
        showToast('success', 'Data kelas diperbarui.');
      } else {
        const id = await createDocument('classes', { ...form, studentCount: 0 });
        await writeAuditLog(profile, 'CREATE', 'classes', id, `Menambahkan kelas ${form.name}`);
        showToast('success', 'Kelas baru ditambahkan.');
      }
      await refreshCollection('classes');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan kelas.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Kelas"
        subtitle="Kelola daftar rombongan belajar SMK IT Lampung Qur'anic Bilingual School."
        actions={
          canManageMaster && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Tambah Kelas
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {classes.length === 0 ? (
          <EmptyState
            title="Belum ada data kelas"
            description="Tambahkan kelas untuk mengelompokkan santri berdasarkan tingkat pendidikan."
            actionLabel={canManageMaster ? 'Tambah Kelas' : undefined}
            onAction={canManageMaster ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Nama Kelas</th>
                  <th className="py-3 px-4">Tingkat</th>
                  <th className="py-3 px-4">Tahun Ajaran</th>
                  <th className="py-3 px-4">Wali Kelas</th>
                  <th className="py-3 px-4 text-right">Jumlah Santri</th>
                  <th className="py-3 px-4 text-right">Total Hafalan</th>
                  <th className="py-3 px-4">Status</th>
                  {canManageMaster && <th className="py-3 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {classes.map((c) => {
                  const members = students.filter((s) => s.className === c.name);
                  const totalJuz = members.reduce((sum, s) => sum + (s.totalJuz || 0), 0);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 font-medium text-[#0F243D]">{c.name}</td>
                      <td className="py-3 px-4 text-[#526479]">{c.level}</td>
                      <td className="py-3 px-4 font-mono text-[#526479]">{c.academicYear}</td>
                      <td className="py-3 px-4 text-[#0F243D]">{c.homeroomTeacher || '-'}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{members.length}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0E7C7B]">
                        {totalJuz.toFixed(1)} Juz
                      </td>
                      <td className="py-3 px-4"><StatusText status={c.isActive ? 'Aktif' : 'Nonaktif'} /></td>
                      {canManageMaster && (
                        <td className="py-3 px-5 text-right">
                          <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 cursor-pointer">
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

      <Modal open={open} title={editing ? 'Edit Kelas' : 'Tambah Kelas'} onClose={() => setOpen(false)} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Nama Kelas" required>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="X RPL" required />
          </FormField>
          <FormField label="Tingkat" required>
            <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={inputCls}>
              <option value="Kelas X">Kelas X</option>
              <option value="Kelas XI">Kelas XI</option>
              <option value="Kelas XII">Kelas XII</option>
            </select>
          </FormField>
          <FormField label="Tahun Ajaran" required>
            <input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className={inputCls} required />
          </FormField>
          <FormField label="Wali Kelas">
            <input value={form.homeroomTeacher} onChange={(e) => setForm({ ...form, homeroomTeacher: e.target.value })} className={inputCls} />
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

export function HalaqahPage() {
  const { profile } = useAuth();
  const {
    halaqah,
    teachers,
    students,
    memorizationRecords,
    canManageMaster,
    refreshCollection,
    showToast,
  } = useData();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Halaqah | null>(null);
  const [filterTeacher, setFilterTeacher] = useState('');
  const [form, setForm] = useState({
    name: '',
    level: 'Menengah (Juz 28-30)',
    teacherId: '',
    teacherName: '',
    schedule: "Ba'da Subuh & Ba'da Maghrib",
    room: 'Masjid Utama',
    targetSummary: '10 Ayat / hari',
    isActive: true,
  });

  const summary = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'Aktif');
    const needSupport = activeStudents.filter((s) => s.targetStatus === 'Memerlukan pendampingan').length;
    const onTrack = activeStudents.filter(
      (s) => s.targetStatus === 'Mencapai target' || s.targetStatus === 'Melampaui target'
    ).length;
    return {
      totalHalaqah: halaqah.length,
      totalSantri: activeStudents.length,
      onTrack,
      needSupport,
    };
  }, [halaqah, students]);

  const filtered = useMemo(
    () => halaqah.filter((h) => !filterTeacher || h.teacherName === filterTeacher),
    [halaqah, filterTeacher]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      level: 'Menengah (Juz 28-30)',
      teacherId: teachers[0]?.id || '',
      teacherName: teachers[0]?.fullName || '',
      schedule: "Ba'da Subuh & Ba'da Maghrib",
      room: 'Masjid Utama',
      targetSummary: '10 Ayat / hari',
      isActive: true,
    });
    setOpen(true);
  };

  const openEdit = (h: Halaqah) => {
    setEditing(h);
    setForm({
      name: h.name,
      level: h.level || '',
      teacherId: h.teacherId || '',
      teacherName: h.teacherName,
      schedule: h.schedule || '',
      room: h.room || '',
      targetSummary: h.targetSummary || '',
      isActive: h.isActive,
    });
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.teacherName.trim()) {
      showToast('error', 'Nama halaqah dan pembimbing wajib diisi.');
      return;
    }
    try {
      if (editing) {
        await updateDocument('halaqah', editing.id, form);
        await writeAuditLog(profile, 'UPDATE', 'halaqah', editing.id, `Memperbarui halaqah ${form.name}`);
        showToast('success', 'Data halaqah berhasil diperbarui.');
      } else {
        const id = await createDocument('halaqah', { ...form, studentCount: 0 });
        await writeAuditLog(profile, 'CREATE', 'halaqah', id, `Menambahkan halaqah ${form.name}`);
        showToast('success', 'Halaqah baru berhasil ditambahkan.');
      }
      await refreshCollection('halaqah');
      setOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan halaqah.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelompok Halaqah & Monitoring Pembimbing"
        subtitle="Pantau pembagian kelompok, jumlah setoran per pembimbing, persentase capaian target, dan santri yang memerlukan pendampingan."
        actions={
          canManageMaster && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Tambah Halaqah
            </button>
          )
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Total Halaqah" value={summary.totalHalaqah} />
        <MetricTile label="Santri Aktif" value={summary.totalSantri} />
        <MetricTile label="Mencapai / Melampaui Target" value={summary.onTrack} accent="teal" />
        <MetricTile label="Perlu Pendampingan" value={summary.needSupport} accent="amber" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className={`${inputCls} max-w-xs`}>
          <option value="">Semua Pembimbing</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.fullName}>{t.fullName}</option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 bg-white border border-slate-200 rounded-xl">
            <EmptyState
              title="Belum ada kelompok halaqah"
              description="Tambahkan halaqah dan tugaskan ustaz/ustazah pembimbing."
              actionLabel={canManageMaster ? 'Tambah Halaqah' : undefined}
              onAction={canManageMaster ? openCreate : undefined}
            />
          </div>
        ) : (
          filtered.map((h) => {
            const members = students.filter((s) => s.halaqahId === h.id || s.halaqahName === h.name);
            const recs = memorizationRecords.filter((r) => r.halaqahId === h.id || r.halaqahName === h.name);
            const achieved = members.filter(
              (s) => s.targetStatus === 'Mencapai target' || s.targetStatus === 'Melampaui target'
            ).length;
            const pct = members.length > 0 ? Math.round((achieved / members.length) * 100) : 0;
            const totalJuz = members.reduce((sum, s) => sum + (s.totalJuz || 0), 0);

            return (
              <SectionCard
                key={h.id}
                title={h.name}
                subtitle={`${h.level || 'Reguler'} · ${h.room || 'Masjid'}`}
                action={
                  canManageMaster && (
                    <button type="button" onClick={() => openEdit(h)} className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 cursor-pointer">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )
                }
              >
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#526479]">Pembimbing</span>
                    <span className="font-medium text-[#0F243D] text-right">{h.teacherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526479]">Jadwal</span>
                    <span className="text-[#0F243D] text-right">{h.schedule || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#526479]">Target</span>
                    <span className="text-[#0F243D]">{h.targetSummary || '-'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                    <div>
                      <div className="text-base font-semibold font-mono tabular-nums text-[#0F243D]">{members.length}</div>
                      <div className="text-[11px] text-[#64748B]">Santri</div>
                    </div>
                    <div>
                      <div className="text-base font-semibold font-mono tabular-nums text-[#002B54]">{recs.length}</div>
                      <div className="text-[11px] text-[#64748B]">Setoran</div>
                    </div>
                    <div>
                      <div className="text-base font-semibold font-mono tabular-nums text-[#0E7C7B]">{totalJuz.toFixed(1)}</div>
                      <div className="text-[11px] text-[#64748B]">Total Juz</div>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[#526479]">Capaian Target Halaqah</span>
                      <span className="font-mono tabular-nums font-medium text-[#0F243D]">{pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0E7C7B] rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              </SectionCard>
            );
          })
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit Halaqah' : 'Tambah Kelompok Halaqah'} onClose={() => setOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Nama Halaqah" required>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Halaqah Utsman bin Affan" required />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Tingkat / Level">
              <input value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Pembimbing" required>
              <select
                value={form.teacherId || form.teacherName}
                onChange={(e) => {
                  const t = teachers.find((x) => x.id === e.target.value);
                  setForm({ ...form, teacherId: t?.id || '', teacherName: t?.fullName || e.target.value });
                }}
                className={inputCls}
                required
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.fullName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Jadwal Setoran">
              <input value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Ruangan / Lokasi">
              <input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Ringkasan Target">
            <input value={form.targetSummary} onChange={(e) => setForm({ ...form, targetSummary: e.target.value })} className={inputCls} />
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
