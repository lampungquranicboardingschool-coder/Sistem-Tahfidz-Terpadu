import React, { useState } from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification, signOut as signOutSecondary, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Database, Loader2, Plus, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { saveSchoolSettings, updateDocument, writeAuditLog } from '../lib/dbService';
import { db, getSecondaryAuth } from '../lib/firebase';
import { seedInitialLQBSData } from '../lib/seedData';
import { ROLE_LABELS, type AppUser, type UserRole } from '../types/models';
import {
  EmptyState,
  FormField,
  Modal,
  PageHeader,
  SectionCard,
  StatusText,
  btnGoldCls,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/ui/Primitives';

export function UsersPage() {
  const { profile } = useAuth();
  const { users, canManageSystem, refreshCollection, showToast } = useData();
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [role, setRole] = useState<UserRole>('santri');
  const [isActive, setIsActive] = useState(true);
  const [teacherId, setTeacherId] = useState('');
  const [studentId, setStudentId] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newAccount, setNewAccount] = useState({
    displayName: '',
    email: '',
    password: '',
    role: 'ustadz' as UserRole,
    phone: '',
  });

  const openEdit = (u: AppUser) => {
    setEditing(u);
    setRole(u.role);
    setIsActive(u.isActive);
    setTeacherId(u.teacherId || '');
    setStudentId(u.studentId || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await updateDocument('users', editing.id, { role, isActive, teacherId, studentId });
      await writeAuditLog(profile, 'UPDATE_ROLE', 'users', editing.id, `Mengubah role ${editing.displayName} menjadi ${ROLE_LABELS[role]}`);
      await refreshCollection('users');
      showToast('success', `Hak akses ${editing.displayName} berhasil diperbarui.`);
      setEditing(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memperbarui hak akses.');
    }
  };

  const handleCreateInternal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccount.displayName.trim() || !newAccount.email.trim() || newAccount.password.length < 6) {
      showToast('error', 'Lengkapi nama, email valid, dan kata sandi minimal 6 karakter.');
      return;
    }
    setCreating(true);
    try {
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        newAccount.email.trim(),
        newAccount.password
      );
      await updateProfile(cred.user, { displayName: newAccount.displayName.trim().slice(0, 120) });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-blocking if email quota/sending skipped
      }
      await signOutSecondary(secondaryAuth);

      // Save profile doc as currently signed-in Super Admin
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        displayName: newAccount.displayName.trim().slice(0, 120),
        email: newAccount.email.trim().slice(0, 160),
        photoUrl: '',
        phone: newAccount.phone.trim().slice(0, 30),
        role: newAccount.role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await writeAuditLog(
        profile,
        'CREATE_USER',
        'users',
        cred.user.uid,
        `Membuat akun internal ${newAccount.displayName} (${ROLE_LABELS[newAccount.role]})`
      );
      await refreshCollection('users');
      showToast(
        'success',
        `Akun internal ${newAccount.displayName} berhasil dibuat. Tautan verifikasi dikirim ke ${newAccount.email}.`
      );
      setCreateOpen(false);
      setNewAccount({ displayName: '', email: '', password: '', role: 'ustadz', phone: '' });
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg =
        code === 'auth/operation-not-allowed'
          ? 'Login Email/Password belum diaktifkan di Firebase Console.'
          : code === 'auth/email-already-in-use'
          ? 'Email tersebut sudah terdaftar.'
          : err instanceof Error
          ? err.message
          : 'Gagal membuat akun internal.';
      showToast('error', msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna & Hak Akses"
        subtitle="Buat akun internal baru dan atur peran Super Admin, Kepala Sekolah, Koordinator Tahfidz, Ustaz/Ustazah, Santri, serta Orang Tua/Wali."
        actions={
          canManageSystem && (
            <button type="button" onClick={() => setCreateOpen(true)} className={btnPrimaryCls}>
              <Plus className="w-4 h-4" /> Buat Akun Internal
            </button>
          )
        }
      />

      <SectionCard noPadding>
        {users.length === 0 ? (
          <EmptyState
            title="Belum ada daftar pengguna"
            description="Buat akun internal pertama atau tunggu pengguna mendaftar dan terverifikasi."
            actionLabel={canManageSystem ? 'Buat Akun Internal' : undefined}
            onAction={canManageSystem ? () => setCreateOpen(true) : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Nama Pengguna</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">UID Firebase</th>
                  <th className="py-3 px-4">Peran (Role)</th>
                  <th className="py-3 px-4">Status</th>
                  {canManageSystem && <th className="py-3 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-medium text-[#0F243D]">{u.displayName}</td>
                    <td className="py-3 px-4 text-[#526479]">{u.email}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{u.uid.slice(0, 12)}…</td>
                    <td className="py-3 px-4 font-medium text-[#002B54]">{ROLE_LABELS[u.role]}</td>
                    <td className="py-3 px-4"><StatusText status={u.isActive ? 'Aktif' : 'Nonaktif'} /></td>
                    {canManageSystem && (
                      <td className="py-3 px-5 text-right">
                        <button type="button" onClick={() => openEdit(u)} className={btnSecondaryCls}>
                          Atur Role
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <Modal
        open={createOpen}
        title="Buat Akun Internal Baru"
        subtitle="Akun dibuat langsung di Firebase Authentication tanpa mengeluarkan sesi Super Admin Anda."
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateInternal} className="space-y-4">
          <FormField label="Nama Lengkap" required>
            <input
              value={newAccount.displayName}
              onChange={(e) => setNewAccount({ ...newAccount, displayName: e.target.value })}
              className={inputCls}
              placeholder="Contoh: Ust. Abdurrahman Hakim"
              required
            />
          </FormField>
          <FormField label="Email Internal" required>
            <input
              type="email"
              value={newAccount.email}
              onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
              className={inputCls}
              placeholder="contoh: hakim@lqbs.sch.id"
              required
            />
          </FormField>
          <FormField label="Kata Sandi Awal" required hint="Minimal 6 karakter. Pengguna dapat menggantinya via reset sandi.">
            <input
              type="password"
              minLength={6}
              value={newAccount.password}
              onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
              className={inputCls}
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Peran (Role)" required>
              <select
                value={newAccount.role}
                onChange={(e) => setNewAccount({ ...newAccount, role: e.target.value as UserRole })}
                className={inputCls}
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </FormField>
            <FormField label="No. HP (Opsional)">
              <input
                value={newAccount.phone}
                onChange={(e) => setNewAccount({ ...newAccount, phone: e.target.value })}
                className={inputCls}
                placeholder="0812..."
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setCreateOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={creating} className={btnPrimaryCls}>
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {creating ? 'Membuat...' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} title="Atur Hak Akses Pengguna" onClose={() => setEditing(null)} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="text-xs text-[#526479]">
            Mengatur akun <strong className="text-[#0F243D]">{editing?.displayName}</strong> ({editing?.email})
          </div>
          <FormField label="Peran (Role)" required>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className={inputCls}>
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Status Akun">
            <select value={isActive ? 'aktif' : 'nonaktif'} onChange={(e) => setIsActive(e.target.value === 'aktif')} className={inputCls}>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </FormField>
          <FormField label="ID Ustaz / Ustazah (Opsional)">
            <input value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="ID Santri Terkait (Opsional)">
            <input value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SettingsPage() {
  const { settings, auditLogs, canManageSystem, refreshAll, showToast } = useData();
  const [form, setForm] = useState({
    schoolName: settings.schoolName,
    institutionName: settings.institutionName,
    unitName: settings.unitName || '',
    address: settings.address || '',
    phone: settings.phone || '',
    email: settings.email || '',
    principalName: settings.principalName || '',
    coordinatorName: settings.coordinatorName || '',
    activeAcademicYear: settings.activeAcademicYear,
    activeSemester: settings.activeSemester,
    defaultDailyAyatTarget: settings.defaultDailyAyatTarget || 10,
    whatsappTemplate: settings.whatsappTemplate || '',
  });
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSchoolSettings({
        ...form,
        defaultDailyAyatTarget: Number(form.defaultDailyAyatTarget) || 10,
        seeded: settings.seeded,
        logoUrl: settings.logoUrl,
      });
      await refreshAll();
      showToast('success', 'Pengaturan sekolah berhasil disimpan.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialLQBSData();
      await refreshAll();
      showToast('success', 'Data contoh LQBS berhasil dimuat.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memuat data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Aplikasi & Audit Log"
        subtitle="Konfigurasi identitas SMK IT LQBS, tahun ajaran aktif, pejabat penandatangan rapor, template WhatsApp, serta catatan perubahan data."
        actions={
          canManageSystem && (
            <button type="button" onClick={handleSeed} disabled={seeding} className={btnGoldCls}>
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              {seeding ? 'Memuat...' : 'Muat Data Contoh LQBS'}
            </button>
          )
        }
      />

      <SectionCard title="Identitas Sekolah & Konfigurasi Rapor">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Nama Sekolah">
              <input value={form.schoolName} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Nama Instansi / Pesantren">
              <input value={form.institutionName} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Nama Kepala Sekolah / Pimpinan">
              <input value={form.principalName} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, principalName: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Nama Koordinator Tahfidz">
              <input value={form.coordinatorName} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, coordinatorName: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Tahun Ajaran Aktif">
              <input value={form.activeAcademicYear} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, activeAcademicYear: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Semester Aktif">
              <select value={form.activeSemester} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, activeSemester: e.target.value })} className={inputCls}>
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </FormField>
            <FormField label="Alamat">
              <input value={form.address} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Target Default Ayat Harian">
              <input type="number" value={form.defaultDailyAyatTarget} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, defaultDailyAyatTarget: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>
          <FormField
            label="Template Pesan WhatsApp Orang Tua"
            hint="Gunakan placeholder: {nama_santri}, {kelas}, {total_juz}, {total_ayat}, {halaqah}, {pembimbing}, {status_target}"
          >
            <textarea rows={4} value={form.whatsappTemplate} disabled={!canManageSystem} onChange={(e) => setForm({ ...form, whatsappTemplate: e.target.value })} className={inputCls} />
          </FormField>
          {canManageSystem && (
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className={btnPrimaryCls}>
                <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          )}
        </form>
      </SectionCard>

      <SectionCard title="Audit Log Perubahan Data" subtitle="Catatan append-only seluruh penambahan, perubahan, dan koreksi nilai" noPadding>
        {auditLogs.length === 0 ? (
          <EmptyState title="Belum ada aktivitas audit log" description="Perubahan dan koreksi data oleh pembimbing atau admin akan tercatat di sini." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Aktor</th>
                  <th className="py-3 px-4">Aksi</th>
                  <th className="py-3 px-4">Koleksi</th>
                  <th className="py-3 px-4">Ringkasan</th>
                  <th className="py-3 px-5">Alasan Koreksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <div className="font-medium text-[#0F243D]">{log.actorName}</div>
                      <div className="text-[11px] text-[#64748B]">{log.actorRole}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#002B54]">{log.action}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#526479]">{log.collectionName}</td>
                    <td className="py-3 px-4 text-[#0F243D]">{log.summary}</td>
                    <td className="py-3 px-5 text-[#B45309]">{log.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
