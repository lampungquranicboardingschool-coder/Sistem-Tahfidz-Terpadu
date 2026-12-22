import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import type { Teacher } from '../types/models';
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

const emptyForm = {
  code: '',
  fullName: '',
  gender: 'Laki-laki' as 'Laki-laki' | 'Perempuan',
  phone: '',
  email: '',
  position: 'Pembimbing Putra',
  isActive: true,
};

export default function TeachersPage() {
  const { profile } = useAuth();
  const { teachers, halaqah, students, canManageMaster, refreshCollection, showToast } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, code: `UST-0${teachers.length + 1}` });
    setModalOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setForm({
      code: t.code,
      fullName: t.fullName,
      gender: t.gender,
      phone: t.phone || '',
      email: t.email || '',
      position: t.position,
      isActive: t.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.fullName.trim()) {
      showToast('error', 'Kode dan nama lengkap pembimbing wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateDocument('teachers', editing.id, form);
        await writeAuditLog(profile, 'UPDATE', 'teachers', editing.id, `Memperbarui data pembimbing ${form.fullName}`);
        showToast('success', 'Data ustaz/ustazah berhasil diperbarui.');
      } else {
        const id = await createDocument('teachers', { ...form, studentCount: 0, halaqahIds: [] });
        await writeAuditLog(profile, 'CREATE', 'teachers', id, `Menambahkan pembimbing ${form.fullName}`);
        showToast('success', 'Data ustaz/ustazah berhasil ditambahkan.');
      }
      await refreshCollection('teachers');
      setModalOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Data Ustaz & Ustazah"
        subtitle="Kelola profil pembimbing tahfidz, jabatan, kontak, serta beban kelompok halaqah binaan."
        actions={
          canManageMaster && (
            <button type="button" onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" />
              Tambah Pembimbing
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {teachers.length === 0 ? (
          <EmptyState
            title="Belum ada data pembimbing"
            description="Tambahkan ustaz atau ustazah pembimbing tahfidz untuk ditugaskan pada kelompok halaqah."
            actionLabel={canManageMaster ? 'Tambah Pembimbing' : undefined}
            onAction={canManageMaster ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">ID</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Halaqah Binaan</th>
                  <th className="py-3 px-4 text-right">Santri Binaan</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4">Status</th>
                  {canManageMaster && <th className="py-3 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {teachers.map((t) => {
                  const assignedHalaqah = halaqah.filter(
                    (h) => h.teacherId === t.id || h.teacherName === t.fullName
                  );
                  const mentoredStudents = students.filter(
                    (s) => s.teacherId === t.id || s.teacherName === t.fullName
                  ).length;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono text-[#526479] whitespace-nowrap">{t.code}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0F243D]">{t.fullName}</div>
                        <div className="text-[11px] text-[#64748B]">{t.gender}</div>
                      </td>
                      <td className="py-3 px-4 text-[#0F243D]">{t.position}</td>
                      <td className="py-3 px-4 text-[#526479]">
                        {assignedHalaqah.length > 0
                          ? assignedHalaqah.map((h) => h.name).join(', ')
                          : 'Belum ditugaskan'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0F243D]">
                        {mentoredStudents}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#0F243D] font-mono">{t.phone || '-'}</div>
                        <div className="text-[11px] text-[#64748B]">{t.email || '-'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={t.isActive ? 'Aktif' : 'Nonaktif'} />
                      </td>
                      {canManageMaster && (
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#002B54] cursor-pointer"
                          >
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

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Data Pembimbing' : 'Tambah Ustaz / Ustazah'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="ID Ustaz/Ustazah" required>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Jenis Kelamin" required>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Laki-laki' | 'Perempuan' })} className={inputCls}>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </FormField>
          </div>
          <FormField label="Nama Lengkap & Gelar" required>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} required />
          </FormField>
          <FormField label="Jabatan" required>
            <input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className={inputCls} required />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="No. HP / WhatsApp">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Email">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Status Aktif">
            <select
              value={form.isActive ? 'aktif' : 'nonaktif'}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === 'aktif' })}
              className={inputCls}
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
