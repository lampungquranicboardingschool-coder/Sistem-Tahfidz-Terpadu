import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Upload,
  Download,
  Edit2,
  UserX,
  Eye,
  MessageCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import { exportToExcel, parseStudentsExcel } from '../lib/exportUtils';
import { buildWhatsAppLink } from '../lib/quranData';
import type { NavPageId, Student, StudentStatus, TargetStatus } from '../types/models';
import {
  ConfirmModal,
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

const emptyStudentForm = {
  nis: '',
  nisn: '',
  fullName: '',
  gender: 'Laki-laki' as 'Laki-laki' | 'Perempuan',
  birthPlaceDate: '',
  classId: '',
  className: 'X RPL',
  educationLevel: 'SMK IT',
  parentName: '',
  parentPhone: '',
  entryYear: new Date().getFullYear(),
  status: 'Aktif' as StudentStatus,
  photoUrl: '',
  halaqahId: '',
  halaqahName: '',
  teacherId: '',
  teacherName: '',
  ownerUid: '',
  parentUid: '',
  targetStatus: 'Sedang berjalan' as TargetStatus,
};

export default function StudentsPage({
  onSelectStudentMonitor,
}: {
  onSelectStudentMonitor: (studentId: string, page: NavPageId) => void;
}) {
  const { profile } = useAuth();
  const {
    students,
    classes,
    halaqah,
    teachers,
    settings,
    canManageMaster,
    refreshCollection,
    showToast,
  } = useData();

  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterHalaqah, setFilterHalaqah] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyStudentForm);
  const [saving, setSaving] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<Student | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        if (q && !s.fullName.toLowerCase().includes(q) && !s.nis.toLowerCase().includes(q)) return false;
        if (filterClass && s.className !== filterClass) return false;
        if (filterHalaqah && s.halaqahName !== filterHalaqah) return false;
        if (filterStatus && s.status !== filterStatus) return false;
        return true;
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [students, search, filterClass, filterHalaqah, filterStatus]);

  const classOptions = useMemo(() => {
    const set = new Set<string>([...classes.map((c) => c.name), ...students.map((s) => s.className)]);
    return Array.from(set).filter(Boolean).sort();
  }, [classes, students]);

  const halaqahOptions = useMemo(() => {
    const set = new Set<string>([...halaqah.map((h) => h.name), ...students.map((s) => s.halaqahName)]);
    return Array.from(set).filter(Boolean).sort();
  }, [halaqah, students]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyStudentForm,
      classId: classes[0]?.id || '',
      className: classes[0]?.name || 'X RPL',
      halaqahId: halaqah[0]?.id || '',
      halaqahName: halaqah[0]?.name || 'Belum Ditentukan',
      teacherId: halaqah[0]?.teacherId || teachers[0]?.id || '',
      teacherName: halaqah[0]?.teacherName || teachers[0]?.fullName || 'Belum Ditentukan',
    });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      nis: s.nis,
      nisn: s.nisn || '',
      fullName: s.fullName,
      gender: s.gender,
      birthPlaceDate: s.birthPlaceDate || '',
      classId: s.classId || '',
      className: s.className,
      educationLevel: s.educationLevel || 'SMK IT',
      parentName: s.parentName || '',
      parentPhone: s.parentPhone || '',
      entryYear: s.entryYear || new Date().getFullYear(),
      status: s.status,
      photoUrl: s.photoUrl || '',
      halaqahId: s.halaqahId || '',
      halaqahName: s.halaqahName,
      teacherId: s.teacherId || '',
      teacherName: s.teacherName,
      ownerUid: s.ownerUid || '',
      parentUid: s.parentUid || '',
      targetStatus: s.targetStatus || 'Sedang berjalan',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nis.trim() || !form.fullName.trim()) {
      showToast('error', 'NIS dan Nama Lengkap wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        entryYear: Number(form.entryYear) || new Date().getFullYear(),
        halaqahName: form.halaqahName || 'Belum Ditentukan',
        teacherName: form.teacherName || 'Belum Ditentukan',
      };
      if (editing) {
        await updateDocument('students', editing.id, payload);
        await writeAuditLog(profile, 'UPDATE', 'students', editing.id, `Memperbarui data santri ${form.fullName}`);
        showToast('success', `Data santri ${form.fullName} berhasil diperbarui.`);
      } else {
        const newId = await createDocument('students', {
          ...payload,
          totalJuz: 0,
          totalPages: 0,
          totalAyat: 0,
          totalZiyadahRecords: 0,
          totalMurojaahRecords: 0,
        });
        await writeAuditLog(profile, 'CREATE', 'students', newId, `Menambahkan santri baru ${form.fullName}`);
        showToast('success', `Santri ${form.fullName} berhasil ditambahkan.`);
      }
      await refreshCollection('students');
      setModalOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan data santri.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await updateDocument('students', deactivateTarget.id, { status: 'Nonaktif' });
      await writeAuditLog(
        profile,
        'DEACTIVATE',
        'students',
        deactivateTarget.id,
        `Menonaktifkan santri ${deactivateTarget.fullName}`
      );
      await refreshCollection('students');
      showToast('success', `${deactivateTarget.fullName} dinonaktifkan.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menonaktifkan santri.');
    } finally {
      setDeactivateTarget(null);
    }
  };

  const handleExport = () => {
    exportToExcel(
      'Data_Santri_LQBS',
      'Data Santri',
      filtered.map((s) => ({
        NIS: s.nis,
        NISN: s.nisn || '',
        'Nama Lengkap': s.fullName,
        'Jenis Kelamin': s.gender,
        'Tempat Tanggal Lahir': s.birthPlaceDate || '',
        Kelas: s.className,
        'Tingkat Pendidikan': s.educationLevel || 'SMK IT',
        Halaqah: s.halaqahName,
        Pembimbing: s.teacherName,
        'Nama Orang Tua': s.parentName || '',
        'No HP Orang Tua': s.parentPhone || '',
        'Tahun Masuk': s.entryYear || '',
        'Total Juz': s.totalJuz || 0,
        'Total Ayat': s.totalAyat || 0,
        'Status Target': s.targetStatus || '',
        Status: s.status,
      }))
    );
    showToast('success', 'File Excel data santri berhasil diunduh.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseStudentsExcel(file);
      if (parsed.length === 0) {
        showToast('error', 'Tidak ada baris valid ditemukan (pastikan ada kolom NIS dan Nama Lengkap).');
        return;
      }
      let count = 0;
      for (const row of parsed.slice(0, 50)) {
        await createDocument('students', {
          ...row,
          totalJuz: 0,
          totalPages: 0,
          totalAyat: 0,
          totalZiyadahRecords: 0,
          totalMurojaahRecords: 0,
          targetStatus: 'Sedang berjalan',
        });
        count += 1;
      }
      await refreshCollection('students');
      showToast('success', `${count} data santri berhasil diimpor dari Excel.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal membaca file Excel.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const makeWaMessage = (s: Student) =>
    (settings.whatsappTemplate || '')
      .replace('{nama_santri}', s.fullName)
      .replace('{kelas}', s.className)
      .replace('{total_juz}', String(s.totalJuz || 0))
      .replace('{total_ayat}', String(s.totalAyat || 0))
      .replace('{halaqah}', s.halaqahName)
      .replace('{pembimbing}', s.teacherName)
      .replace('{status_target}', s.targetStatus || 'Sedang berjalan');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Data Santri"
        subtitle="Kelola identitas, kelas, kelompok halaqah, pembimbing, serta kontak orang tua/wali santri SMK IT LQBS."
        actions={
          <>
            {canManageMaster && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleImportFile}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={btnSecondaryCls}
                >
                  <Upload className="w-4 h-4" />
                  Impor Excel
                </button>
              </>
            )}
            <button type="button" onClick={handleExport} className={btnSecondaryCls}>
              <Download className="w-4 h-4" />
              Ekspor Excel
            </button>
            {canManageMaster && (
              <button type="button" onClick={openCreate} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" />
                Tambah Santri
              </button>
            )}
          </>
        }
      />

      {/* Search & Filters */}
      <SectionCard className="!p-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className={inputCls}>
            <option value="">Semua Kelas</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={filterHalaqah} onChange={(e) => setFilterHalaqah(e.target.value)} className={inputCls}>
            <option value="">Semua Halaqah</option>
            {halaqahOptions.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputCls}>
            <option value="">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
            <option value="Lulus">Lulus</option>
            <option value="Cuti">Cuti</option>
          </select>
        </div>
      </SectionCard>

      {/* Table */}
      <SectionCard noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada data santri"
            description="Tambahkan santri baru, impor dari file Excel, atau ubah filter pencarian."
            actionLabel={canManageMaster ? 'Tambah Santri Pertama' : undefined}
            onAction={canManageMaster ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">NIS</th>
                  <th className="py-3 px-4">Nama Santri</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Halaqah & Pembimbing</th>
                  <th className="py-3 px-4 text-right">Capaian</th>
                  <th className="py-3 px-4">Status Target</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono tabular-nums text-[#526479] whitespace-nowrap">
                      {s.nis}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{s.fullName}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {s.gender} · Wali: {s.parentName || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#0F243D]">{s.className}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#0F243D]">{s.halaqahName}</div>
                      <div className="text-[11px] text-[#64748B]">{s.teacherName}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-medium text-[#0F243D]">{s.totalJuz || 0} Juz</span>
                      <div className="text-[11px] text-[#64748B]">{s.totalAyat || 0} ayat</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={s.targetStatus || 'Sedang berjalan'} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={s.status} />
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectStudentMonitor(s.id, 'monitoring')}
                          title="Lihat Profil Tahfidz"
                          className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#002B54] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {s.parentPhone && (
                          <a
                            href={buildWhatsAppLink(s.parentPhone, makeWaMessage(s))}
                            target="_blank"
                            rel="noreferrer"
                            title="Kirim laporan WhatsApp ke Wali"
                            className="p-1.5 rounded-lg text-[#0E7C7B] hover:bg-teal-50 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        {canManageMaster && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              title="Edit Santri"
                              className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#002B54] cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {s.status === 'Aktif' && (
                              <button
                                type="button"
                                onClick={() => setDeactivateTarget(s)}
                                title="Nonaktifkan Santri"
                                className="p-1.5 rounded-lg text-[#B45309] hover:bg-amber-50 cursor-pointer"
                              >
                                <UserX className="w-4 h-4" />
                              </button>
                            )}
                          </>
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

      {/* Form Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
        subtitle="Lengkapi identitas santri beserta penempatan kelas, halaqah, dan pembimbing."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="NIS" required>
              <input
                value={form.nis}
                onChange={(e) => setForm({ ...form, nis: e.target.value })}
                className={inputCls}
                placeholder="2026009"
                required
              />
            </FormField>
            <FormField label="NISN (Opsional)">
              <input
                value={form.nisn}
                onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                className={inputCls}
                placeholder="0091234567"
              />
            </FormField>
            <FormField label="Nama Lengkap" required>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputCls}
                required
              />
            </FormField>
            <FormField label="Jenis Kelamin" required>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'Laki-laki' | 'Perempuan' })}
                className={inputCls}
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </FormField>
            <FormField label="Tempat, Tanggal Lahir">
              <input
                value={form.birthPlaceDate}
                onChange={(e) => setForm({ ...form, birthPlaceDate: e.target.value })}
                className={inputCls}
                placeholder="Bandar Lampung, 10 Mei 2009"
              />
            </FormField>
            <FormField label="Kelas" required>
              <select
                value={form.className}
                onChange={(e) => {
                  const found = classes.find((c) => c.name === e.target.value);
                  setForm({ ...form, className: e.target.value, classId: found?.id || '' });
                }}
                className={inputCls}
              >
                {classOptions.length === 0 && <option value="X RPL">X RPL</option>}
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Kelompok Halaqah" required>
              <select
                value={form.halaqahId || form.halaqahName}
                onChange={(e) => {
                  const h = halaqah.find((item) => item.id === e.target.value || item.name === e.target.value);
                  setForm({
                    ...form,
                    halaqahId: h?.id || '',
                    halaqahName: h?.name || e.target.value,
                    teacherId: h?.teacherId || form.teacherId,
                    teacherName: h?.teacherName || form.teacherName,
                  });
                }}
                className={inputCls}
              >
                {halaqah.length === 0 && <option value="Belum Ditentukan">Belum Ditentukan</option>}
                {halaqah.map((h) => (
                  <option key={h.id} value={h.id}>{h.name}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Ustaz / Ustazah Pembimbing" required>
              <select
                value={form.teacherId || form.teacherName}
                onChange={(e) => {
                  const t = teachers.find((item) => item.id === e.target.value || item.fullName === e.target.value);
                  setForm({
                    ...form,
                    teacherId: t?.id || '',
                    teacherName: t?.fullName || e.target.value,
                  });
                }}
                className={inputCls}
              >
                {teachers.length === 0 && <option value="Belum Ditentukan">Belum Ditentukan</option>}
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.fullName}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Nama Orang Tua / Wali">
              <input
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                className={inputCls}
              />
            </FormField>
            <FormField label="No. HP / WhatsApp Orang Tua">
              <input
                value={form.parentPhone}
                onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                className={inputCls}
                placeholder="0812xxxxxxxx"
              />
            </FormField>
            <FormField label="Tahun Masuk">
              <input
                type="number"
                value={form.entryYear}
                onChange={(e) => setForm({ ...form, entryYear: Number(e.target.value) })}
                className={inputCls}
              />
            </FormField>
            <FormField label="Status Santri">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
                className={inputCls}
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
                <option value="Lulus">Lulus</option>
                <option value="Cuti">Cuti</option>
              </select>
            </FormField>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <FormField label="UID Akun Santri (Opsional)" hint="Tautkan UID Firebase agar santri melihat datanya sendiri.">
              <input
                value={form.ownerUid}
                onChange={(e) => setForm({ ...form, ownerUid: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </FormField>
            <FormField label="UID Akun Wali (Opsional)" hint="Tautkan UID Firebase orang tua/wali santri.">
              <input
                value={form.parentUid}
                onChange={(e) => setForm({ ...form, parentUid: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Batal
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambahkan Santri'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deactivateTarget)}
        title="Nonaktifkan Santri"
        message={`Apakah Anda yakin ingin menonaktifkan ${deactivateTarget?.fullName}? Riwayat hafalan santri tetap tersimpan dengan aman.`}
        confirmLabel="Nonaktifkan"
        danger
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
