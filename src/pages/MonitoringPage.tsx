import { useMemo, useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useData } from '../context/DataContext';
import { formatShortDateID } from '../lib/quranData';
import { EmptyState, MetricTile, PageHeader, SectionCard, StatusText, inputCls } from '../components/ui/Primitives';

export default function MonitoringPage({ initialStudentId }: { initialStudentId?: string }) {
  const {
    students,
    memorizationRecords,
    murojaahRecords,
    exams,
    tasmiRecords,
    kitabRecords,
  } = useData();

  const [selectedId, setSelectedId] = useState(initialStudentId || students[0]?.id || '');

  useEffect(() => {
    if (initialStudentId) setSelectedId(initialStudentId);
    else if (!selectedId && students[0]) setSelectedId(students[0].id);
  }, [initialStudentId, students, selectedId]);

  const student = students.find((s) => s.id === selectedId) || students[0] || null;

  const profileData = useMemo(() => {
    if (!student) return null;
    const setoran = memorizationRecords.filter((r) => r.studentId === student.id);
    const ziyadah = setoran.filter((r) => r.type === 'Hafalan Baru (Ziyadah)');
    const murojaah = murojaahRecords.filter((m) => m.studentId === student.id);
    const studentExams = exams.filter((e) => e.studentId === student.id);
    const studentTasmi = tasmiRecords.filter((t) => t.studentId === student.id);
    const studentKitab = kitabRecords.filter((k) => k.studentId === student.id);

    const memorizedSurahs = Array.from(new Set(ziyadah.map((z) => z.surah)));
    const completedJuzCount = Math.floor(student.totalJuz || 0);
    const pct30 = Math.min(100, Math.round(((student.totalJuz || 0) / 30) * 100));

    // Group recent setoran by date comparing Ziyadah vs Murojaah
    const dateMap = new Map<string, { label: string; ziyadah: number; murojaah: number }>();
    setoran.forEach((r) => {
      const existing = dateMap.get(r.date) || { label: formatShortDateID(r.date), ziyadah: 0, murojaah: 0 };
      if (r.type === 'Hafalan Baru (Ziyadah)') existing.ziyadah += r.ayahCount;
      else existing.murojaah += r.ayahCount;
      dateMap.set(r.date, existing);
    });
    const chartData = Array.from(dateMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => val);

    return {
      setoran,
      ziyadah,
      murojaah,
      studentExams,
      studentTasmi,
      studentKitab,
      memorizedSurahs,
      completedJuzCount,
      pct30,
      chartData,
    };
  }, [student, memorizationRecords, murojaahRecords, exams, tasmiRecords, kitabRecords]);

  if (!student || !profileData) {
    return (
      <div className="space-y-6">
        <PageHeader title="Monitoring Perkembangan Hafalan" />
        <SectionCard>
          <EmptyState
            title="Belum ada profil santri tersedia"
            description="Tambahkan data santri atau minta Admin menautkan akun Anda dengan data santri."
          />
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Perkembangan Hafalan"
        subtitle="Profil tahfidz individual santri dengan pemisahan perhitungan hafalan baru (ziyadah) dan pengulangan murojaah."
        actions={
          students.length > 1 && (
            <select
              value={student.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className={`${inputCls} min-w-[240px]`}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.className})
                </option>
              ))}
            </select>
          )
        }
      />

      {/* Student Identity Header */}
      <SectionCard>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="text-xs text-[#526479] font-mono">NIS {student.nis} · {student.className}</div>
            <h2 className="text-xl font-semibold text-[#0F243D] mt-1">{student.fullName}</h2>
            <p className="text-xs text-[#526479] mt-1">
              {student.halaqahName} · Pembimbing: {student.teacherName}
            </p>
          </div>
          <div className="md:text-right space-y-1">
            <StatusText status={student.targetStatus || 'Sedang berjalan'} />
            <div className="text-xs text-[#526479]">
              Progres menuju 30 Juz: <strong className="font-mono tabular-nums text-[#0F243D]">{profileData.pct30}%</strong>
            </div>
            <div className="w-56 h-2.5 bg-slate-100 rounded-full overflow-hidden md:ml-auto">
              <div
                className="h-full bg-[#C88E1A] rounded-full transition-all"
                style={{ width: `${profileData.pct30}%` }}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricTile label="Total Hafalan Baru" value={`${student.totalJuz || 0} Juz`} meta={`${profileData.completedJuzCount} juz penuh`} accent="gold" />
        <MetricTile label="Halaman Ziyadah" value={student.totalPages || 0} meta="Satuan mushaf Madinah" />
        <MetricTile label="Total Ayat Ziyadah" value={(student.totalAyat || 0).toLocaleString('id-ID')} meta="Tidak hitung murojaah" accent="teal" />
        <MetricTile label="Jumlah Setoran" value={profileData.ziyadah.length} meta="Setoran ziyadah tercatat" />
        <MetricTile label="Riwayat Murojaah" value={profileData.murojaah.length} meta={`${profileData.studentExams.length} ujian · ${profileData.studentTasmi.length} tasmi'`} />
      </div>

      {/* Chart + Memorized Surahs */}
      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard
          title="Aktivitas Ziyadah vs Murojaah"
          subtitle="Jumlah ayat per tanggal setoran tercatat"
          className="lg:col-span-7"
        >
          <div className="h-[240px]">
            {profileData.chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#526479]">
                Belum ada riwayat setoran untuk santri ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={profileData.chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="ziyadah" name="Ayat Baru (Ziyadah)" fill="#002B54" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="murojaah" name="Ayat Murojaah / Tasmi'" fill="#0E7C7B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Surah yang Telah Disetorkan"
          subtitle="Daftar unik surah dari catatan Hafalan Baru (Ziyadah)"
          className="lg:col-span-5"
        >
          {profileData.memorizedSurahs.length === 0 ? (
            <p className="text-xs text-[#526479]">Belum ada surah ziyadah yang tercatat.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs max-h-[240px] overflow-y-auto">
              {profileData.memorizedSurahs.map((surahName) => {
                const count = profileData.ziyadah.filter((z) => z.surah === surahName).reduce((s, x) => s + x.ayahCount, 0);
                return (
                  <div key={surahName} className="flex items-center justify-between py-2.5">
                    <span className="font-medium text-[#0F243D]">{surahName}</span>
                    <span className="font-mono tabular-nums text-[#0E7C7B]">{count} ayat</span>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Exams & Kitab Summary */}
      <div className="grid md:grid-cols-2 gap-5">
        <SectionCard title="Hasil Ujian Tahfidz & Tasmi'" noPadding>
          <div className="divide-y divide-slate-100 text-xs">
            {profileData.studentExams.length === 0 && profileData.studentTasmi.length === 0 ? (
              <div className="p-6 text-center text-[#526479]">Belum ada riwayat ujian atau tasmi&apos;.</div>
            ) : (
              <>
                {profileData.studentExams.map((ex) => (
                  <div key={ex.id} className="px-5 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-medium text-[#0F243D]">{ex.examType}</div>
                      <div className="text-[11px] text-[#64748B]">{ex.material} · {formatShortDateID(ex.date)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono tabular-nums font-medium text-[#0F243D]">{ex.finalScore || 0}</div>
                      <StatusText status={ex.status} />
                    </div>
                  </div>
                ))}
                {profileData.studentTasmi.map((ts) => (
                  <div key={ts.id} className="px-5 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-medium text-[#0F243D]">Tasmi&apos; · {ts.material}</div>
                      <div className="text-[11px] text-[#64748B]">{formatShortDateID(ts.date)} · {ts.mistakeCount ?? 0} kesalahan</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono tabular-nums font-medium text-[#0F243D]">{ts.score || 0}</div>
                      <StatusText status={ts.status} />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Perkembangan Kitab Tajwid" noPadding>
          <div className="divide-y divide-slate-100 text-xs">
            {profileData.studentKitab.length === 0 ? (
              <div className="p-6 text-center text-[#526479]">Belum ada catatan kitab tajwid.</div>
            ) : (
              profileData.studentKitab.map((kb) => (
                <div key={kb.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-[#0F243D]">{kb.kitabName}</div>
                    <div className="text-[11px] text-[#64748B]">{kb.chapter}</div>
                  </div>
                  <StatusText status={kb.status} />
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
