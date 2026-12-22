import React, { useMemo, useState } from 'react';
import { Plus, Search, Printer, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { createDocument, updateDocument, writeAuditLog } from '../lib/dbService';
import { exportTableToPDF } from '../lib/exportUtils';
import {
  SURAH_LIST,
  currentTimeHM,
  formatShortDateID,
  scoreToGrade,
  todayISO,
} from '../lib/quranData';
import type { MemorizationRecord, SetoranType } from '../types/models';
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

const SETORAN_TYPES: SetoranType[] = [
  'Hafalan Baru (Ziyadah)',
  'Murojaah',
  "Tasmi'",
  'Pengulangan Hafalan',
];

const CATEGORIES = [
  'Kelancaran',
  'Tajwid',
  'Makhraj',
  'Ketepatan Hafalan',
  "Adab Membaca Al-Qur'an",
  'Kelancaran & Tajwid',
];

export default function SetoranPage() {
  const { profile } = useAuth();
  const {
    memorizationRecords,
    students,
    teachers,
    settings,
    canWriteOperational,
    refreshCollection,
    showToast,
  } = useData();

  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStudent, setFilterStudent] = useState('');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [filterType, setFilterType] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MemorizationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: todayISO(),
    time: currentTimeHM(),
    studentId: '',
    type: 'Hafalan Baru (Ziyadah)' as SetoranType,
    surah: "An-Naba'",
    juz: 30,
    page: 582,
    ayahStart: 1,
    ayahEnd: 10,
    category: 'Kelancaran & Tajwid',
    fluencyScore: 88,
    tajwidScore: 86,
    makhrajScore: 85,
    accuracyScore: 88,
    adabScore: 92,
    notes: '',
    correctionReason: '',
  });

  const computedAyahCount = Math.max(1, Number(form.ayahEnd) - Number(form.ayahStart) + 1);
  const computedAvg = Math.round(
    (Number(form.fluencyScore) +
      Number(form.tajwidScore) +
      Number(form.makhrajScore) +
      Number(form.accuracyScore) +
      Number(form.adabScore)) /
      5
  );
  const computedGrade = scoreToGrade(computedAvg);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memorizationRecords
      .filter((r) => {
        if (q && !r.studentName.toLowerCase().includes(q) && !r.surah.toLowerCase().includes(q)) return false;
        if (filterDate && r.date !== filterDate) return false;
        if (filterStudent && r.studentId !== filterStudent) return false;
        if (filterTeacher && r.teacherName !== filterTeacher) return false;
        if (filterType && r.type !== filterType) return false;
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.time || '').localeCompare(a.time || ''));
  }, [memorizationRecords, search, filterDate, filterStudent, filterTeacher, filterType]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      date: todayISO(),
      time: currentTimeHM(),
      studentId: students[0]?.id || '',
      type: 'Hafalan Baru (Ziyadah)',
      surah: "An-Naba'",
      juz: 30,
      page: 582,
      ayahStart: 1,
      ayahEnd: 10,
      category: 'Kelancaran & Tajwid',
      fluencyScore: 88,
      tajwidScore: 86,
      makhrajScore: 85,
      accuracyScore: 88,
      adabScore: 92,
      notes: '',
      correctionReason: '',
    });
    setModalOpen(true);
  };

  const openEdit = (r: MemorizationRecord) => {
    setEditing(r);
    setForm({
      date: r.date,
      time: r.time || currentTimeHM(),
      studentId: r.studentId,
      type: r.type,
      surah: r.surah,
      juz: r.juz,
      page: r.page || 1,
      ayahStart: r.ayahStart || 1,
      ayahEnd: r.ayahEnd || r.ayahCount,
      category: r.category || 'Kelancaran & Tajwid',
      fluencyScore: r.fluencyScore ?? r.score,
      tajwidScore: r.tajwidScore ?? r.score,
      makhrajScore: r.makhrajScore ?? r.score,
      accuracyScore: r.accuracyScore ?? r.score,
      adabScore: r.adabScore ?? r.score,
      notes: r.notes || '',
      correctionReason: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === form.studentId);
    if (!student && !editing) {
      showToast('error', 'Pilih santri terlebih dahulu.');
      return;
    }
    if (editing && !form.correctionReason.trim()) {
      showToast('error', 'Alasan koreksi wajib diisi agar perubahan tercatat di audit log.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date: form.date,
        time: form.time,
        type: form.type,
        surah: form.surah,
        juz: Number(form.juz),
        page: Number(form.page) || 0,
        ayahStart: Number(form.ayahStart) || 1,
        ayahEnd: Number(form.ayahEnd) || 1,
        ayahCount: computedAyahCount,
        category: form.category,
        fluencyScore: Number(form.fluencyScore),
        tajwidScore: Number(form.tajwidScore),
        makhrajScore: Number(form.makhrajScore),
        accuracyScore: Number(form.accuracyScore),
        adabScore: Number(form.adabScore),
        score: computedAvg,
        grade: computedGrade,
        notes: form.notes,
        ...(editing ? { correctionReason: form.correctionReason } : {}),
      };

      if (editing) {
        await updateDocument('memorization_records', editing.id, payload);
        await writeAuditLog(
          profile,
          'CORRECT_SETORAN',
          'memorization_records',
          editing.id,
          `Koreksi setoran ${editing.studentName} (${form.surah}) menjadi nilai ${computedAvg}`,
          form.correctionReason
        );
        showToast('success', 'Koreksi setoran berhasil disimpan dan dicatat dalam audit log.');
      } else if (student) {
        const newId = await createDocument(
          'memorization_records',
          {
            ...payload,
            studentId: student.id,
            studentName: student.fullName,
            studentOwnerUid: student.ownerUid || '',
            parentUid: student.parentUid || '',
            className: student.className,
            halaqahId: student.halaqahId || '',
            halaqahName: student.halaqahName,
            teacherId: student.teacherId || '',
            teacherName: student.teacherName,
          },
          undefined,
          true
        );

        // Update student totals: strictly add Ziyadah ONLY to new memorization count
        if (form.type === 'Hafalan Baru (Ziyadah)') {
          const newAyat = (student.totalAyat || 0) + computedAyahCount;
          const addedPages = Math.max(0.25, Number((computedAyahCount / 15).toFixed(2)));
          const newPages = Math.min(604, Number(((student.totalPages || 0) + addedPages).toFixed(1)));
          const newJuz = Math.min(30, Number((newPages / 20).toFixed(2)));
          await updateDocument('students', student.id, {
            totalAyat: newAyat,
            totalPages: newPages,
            totalJuz: newJuz,
            totalZiyadahRecords: (student.totalZiyadahRecords || 0) + 1,
          });
        } else {
          await updateDocument('students', student.id, {
            totalMurojaahRecords: (student.totalMurojaahRecords || 0) + 1,
          });
        }

        await writeAuditLog(
          profile,
          'CREATE',
          'memorization_records',
          newId,
          `Mencatat ${form.type} ${student.fullName}: ${form.surah} (${computedAyahCount} ayat)`
        );
        showToast('success', `Setoran ${student.fullName} berhasil disimpan.`);
      }

      await Promise.all([refreshCollection('memorization_records'), refreshCollection('students')]);
      setModalOpen(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyimpan setoran.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPDF = () => {
    exportTableToPDF(
      'Riwayat Setoran Hafalan Santri',
      `Filter: ${filterDate || 'Semua Tanggal'} · Total ${filtered.length} catatan`,
      ['Tanggal', 'Santri', 'Kelas', 'Jenis Setoran', 'Surah (Juz)', 'Ayat', 'Nilai', 'Predikat', 'Pembimbing'],
      filtered.map((r) => [
        `${r.date} ${r.time || ''}`.trim(),
        r.studentName,
        r.className || '-',
        r.type,
        `${r.surah} (Juz ${r.juz})`,
        `${r.ayahStart || 1}-${r.ayahEnd || r.ayahCount} (${r.ayahCount})`,
        r.score,
        r.grade,
        r.teacherName || '-',
      ]),
      'Riwayat_Setoran_LQBS',
      settings
    );
    showToast('success', 'PDF riwayat setoran berhasil dibuat.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Setoran Hafalan"
        subtitle="Pencatatan ziyadah, murojaah, tasmi', dan pengulangan hafalan. Pengulangan murojaah tidak menambah hitungan hafalan baru santri."
        actions={
          <>
            <button type="button" onClick={handlePrintPDF} className={btnSecondaryCls}>
              <Printer className="w-4 h-4" />
              Cetak PDF
            </button>
            {canWriteOperational && (
              <button type="button" onClick={openCreate} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" />
                Catat Setoran
              </button>
            )}
          </>
        }
      />

      <SectionCard className="!p-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari santri atau surah..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className={inputCls} />
          <select value={filterStudent} onChange={(e) => setFilterStudent(e.target.value)} className={inputCls}>
            <option value="">Semua Santri</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
          <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className={inputCls}>
            <option value="">Semua Pembimbing</option>
            {teachers.map((t) => <option key={t.id} value={t.fullName}>{t.fullName}</option>)}
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputCls}>
            <option value="">Semua Jenis</option>
            {SETORAN_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </SectionCard>

      <SectionCard noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada catatan setoran"
            description="Catat setoran hafalan pertama santri untuk memulai pelacakan capaian tahfidz."
            actionLabel={canWriteOperational ? 'Catat Setoran Pertama' : undefined}
            onAction={canWriteOperational ? openCreate : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                  <th className="py-3 px-5">Tanggal & Jam</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Jenis Setoran</th>
                  <th className="py-3 px-4">Surah & Ayat</th>
                  <th className="py-3 px-4">Pembimbing</th>
                  <th className="py-3 px-4 text-right">Nilai</th>
                  <th className="py-3 px-4">Predikat</th>
                  {canWriteOperational && <th className="py-3 px-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap text-[#526479]">
                      {formatShortDateID(r.date)}
                      <div className="text-[11px] text-slate-400">{r.time || '-'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{r.studentName}</div>
                      <div className="text-[11px] text-[#64748B]">{r.className || r.halaqahName || '-'}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#0F243D]">{r.type}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">
                        {r.surah} · <span className="font-normal text-[#526479]">Juz {r.juz}</span>
                      </div>
                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                        Ayat {r.ayahStart || 1}–{r.ayahEnd || r.ayahCount} ({r.ayahCount} ayat) · Hal. {r.page || '-'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#526479]">{r.teacherName || '-'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F243D]">
                      {r.score}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={r.grade} />
                      {r.correctionReason && (
                        <div className="text-[10px] text-[#B45309] mt-0.5">Terkoreksi</div>
                      )}
                    </td>
                    {canWriteOperational && (
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          title="Koreksi Setoran (Tercatat di Audit Log)"
                          className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#002B54] cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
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
        open={modalOpen}
        title={editing ? 'Koreksi Catatan Setoran' : 'Formulir Setoran Hafalan'}
        subtitle={
          editing
            ? 'Setiap koreksi akan dicatat secara permanen pada Audit Log beserta alasannya.'
            : 'Pilih santri, surah, rentang ayat, dan penilaian 5 komponen.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <FormField label="Tanggal Setoran" required>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Jam Setoran" required>
              <input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Jenis Setoran" required>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as SetoranType })} className={inputCls}>
                {SETORAN_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </FormField>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Nama Santri" required>
              <select
                value={form.studentId}
                disabled={Boolean(editing)}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                className={inputCls}
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} — {s.className}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Kategori Fokus Penilaian">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="col-span-2">
              <FormField label="Surah" required>
                <select
                  value={form.surah}
                  onChange={(e) => {
                    const info = SURAH_LIST.find((s) => s.name === e.target.value);
                    setForm({
                      ...form,
                      surah: e.target.value,
                      juz: info?.juz || form.juz,
                      ayahEnd: info ? Math.min(info.ayatCount, 10) : form.ayahEnd,
                    });
                  }}
                  className={inputCls}
                >
                  {SURAH_LIST.map((s) => (
                    <option key={s.number} value={s.name}>
                      {s.number}. {s.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <FormField label="Juz" required>
              <input type="number" min={1} max={30} value={form.juz} onChange={(e) => setForm({ ...form, juz: Number(e.target.value) })} className={inputCls} required />
            </FormField>
            <FormField label="Ayat Awal" required>
              <input type="number" min={1} value={form.ayahStart} onChange={(e) => setForm({ ...form, ayahStart: Number(e.target.value) })} className={inputCls} required />
            </FormField>
            <FormField label="Ayat Akhir" required>
              <input type="number" min={form.ayahStart} value={form.ayahEnd} onChange={(e) => setForm({ ...form, ayahEnd: Number(e.target.value) })} className={inputCls} required />
            </FormField>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-center bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs">
            <div>
              Jumlah Ayat Dihitung: <strong className="font-mono tabular-nums text-[#0F243D]">{computedAyahCount} ayat</strong>
            </div>
            <div className="sm:text-right">
              Nilai Akhir: <strong className="font-mono tabular-nums text-[#002B54]">{computedAvg}</strong> · <StatusText status={computedGrade} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
            <FormField label="Adab">
              <input type="number" min={0} max={100} value={form.adabScore} onChange={(e) => setForm({ ...form, adabScore: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <FormField label="Halaman Mushaf">
              <input type="number" min={1} max={604} value={form.page} onChange={(e) => setForm({ ...form, page: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Catatan Pembimbing">
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} placeholder="Catatan evaluasi tajwid, makhraj, atau kelancaran..." />
              </FormField>
            </div>
          </div>

          {editing && (
            <FormField label="Alasan Koreksi (Wajib untuk Audit Log)" required>
              <input
                value={form.correctionReason}
                onChange={(e) => setForm({ ...form, correctionReason: e.target.value })}
                className={inputCls}
                placeholder="Contoh: Revisi input rentang ayat setelah verifikasi buku mutaba'ah"
                required
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? 'Menyimpan...' : editing ? 'Simpan Koreksi' : 'Simpan Setoran'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
