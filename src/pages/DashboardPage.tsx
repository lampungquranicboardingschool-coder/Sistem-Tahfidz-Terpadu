import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ArrowRight, Database, Plus, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  MetricTile,
  PageHeader,
  SectionCard,
  StatusText,
  btnPrimaryCls,
  btnSecondaryCls,
  btnGoldCls,
} from '../components/ui/Primitives';
import { formatShortDateID, todayISO } from '../lib/quranData';
import { seedInitialLQBSData } from '../lib/seedData';
import type { NavPageId } from '../types/models';

const CHART_COLORS = ['#0E7C7B', '#002B54', '#C88E1A', '#D97706', '#64748B'];

export default function DashboardPage({ onNavigate }: { onNavigate: (page: NavPageId) => void }) {
  const { effectiveRole, profile } = useAuth();
  const {
    students,
    teachers,
    halaqah,
    memorizationRecords,
    exams,
    targets,
    settings,
    canWriteOperational,
    canManageSystem,
    refreshAll,
    showToast,
    loading,
  } = useData();
  const [seeding, setSeeding] = useState(false);

  const today = todayISO();

  const metrics = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'Aktif');
    const activeTeachers = teachers.filter((t) => t.isActive);
    const activeHalaqah = halaqah.filter((h) => h.isActive);

    const todayRecords = memorizationRecords.filter((r) => r.date === today);
    const todayUniqueStudents = new Set(todayRecords.map((r) => r.studentId)).size;

    const achievedCount = activeStudents.filter(
      (s) => s.targetStatus === 'Mencapai target' || s.targetStatus === 'Melampaui target'
    ).length;
    const notAchievedCount = activeStudents.length - achievedCount;

    // Strictly count only Ziyadah for total hafalan baru
    const totalJuz = activeStudents.reduce((sum, s) => sum + (s.totalJuz || 0), 0);
    const totalAyatZiyadah = activeStudents.reduce((sum, s) => sum + (s.totalAyat || 0), 0);
    const examParticipants = new Set(exams.map((e) => e.studentId)).size;

    return {
      activeStudentsCount: activeStudents.length,
      activeTeachersCount: activeTeachers.length,
      activeHalaqahCount: activeHalaqah.length,
      todayUniqueStudents,
      todayTotalRecords: todayRecords.length,
      achievedCount,
      notAchievedCount,
      totalJuz: Number(totalJuz.toFixed(1)),
      totalAyatZiyadah,
      examParticipants,
    };
  }, [students, teachers, halaqah, memorizationRecords, exams, today]);

  // Chart 1: Perkembangan Hafalan (Top 8 Santri by Juz)
  const studentProgressData = useMemo(
    () =>
      [...students]
        .sort((a, b) => (b.totalJuz || 0) - (a.totalJuz || 0))
        .slice(0, 8)
        .map((s) => ({
          name: s.fullName.split(' ').slice(0, 2).join(' '),
          juz: Number((s.totalJuz || 0).toFixed(2)),
        })),
    [students]
  );

  // Chart 2: Setoran Harian (last 7 days)
  const dailyData = useMemo(() => {
    const days: { date: string; label: string; ziyadah: number; murojaah: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
      const recs = memorizationRecords.filter((r) => r.date === iso);
      days.push({
        date: iso,
        label,
        ziyadah: recs.filter((r) => r.type === 'Hafalan Baru (Ziyadah)').length,
        murojaah: recs.filter((r) => r.type !== 'Hafalan Baru (Ziyadah)').length,
      });
    }
    return days;
  }, [memorizationRecords]);

  // Chart 3: Setoran Bulanan (grouped by YYYY-MM)
  const monthlyData = useMemo(() => {
    const map = new Map<string, number>();
    memorizationRecords.forEach((r) => {
      const key = (r.date || '').slice(0, 7);
      if (key) map.set(key, (map.get(key) || 0) + 1);
    });
    const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return sorted.map(([month, total]) => ({ month, total }));
  }, [memorizationRecords]);

  // Chart 4: Persentase Capaian Target
  const targetPieData = useMemo(() => {
    const counts: Record<string, number> = {
      'Melampaui target': 0,
      'Mencapai target': 0,
      'Sedang berjalan': 0,
      'Memerlukan pendampingan': 0,
      'Belum dimulai': 0,
    };
    students.forEach((s) => {
      const st = s.targetStatus || 'Sedang berjalan';
      counts[st] = (counts[st] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, val]) => val > 0)
      .map(([name, value]) => ({ name, value }));
  }, [students]);

  // Chart 5: Statistik Hafalan per Kelas
  const classChartData = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((s) => {
      const key = s.className || 'Lainnya';
      map.set(key, Number(((map.get(key) || 0) + (s.totalJuz || 0)).toFixed(1)));
    });
    return Array.from(map.entries()).map(([kelas, totalJuz]) => ({ kelas, totalJuz }));
  }, [students]);

  // Chart 6: Statistik Hafalan per Halaqah
  const halaqahChartData = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach((s) => {
      const short = (s.halaqahName || 'Belum Ditentukan').replace('Halaqah ', '');
      map.set(short, Number(((map.get(short) || 0) + (s.totalJuz || 0)).toFixed(1)));
    });
    return Array.from(map.entries()).map(([halaqahName, totalJuz]) => ({
      halaqahName: halaqahName.length > 20 ? `${halaqahName.slice(0, 18)}…` : halaqahName,
      totalJuz,
    }));
  }, [students]);

  const recentRecords = useMemo(
    () =>
      [...memorizationRecords]
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.time || '').localeCompare(a.time || ''))
        .slice(0, 8),
    [memorizationRecords]
  );

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialLQBSData();
      await refreshAll();
      showToast('success', 'Data contoh LQBS berhasil ditambahkan ke database Firestore.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengisi data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  const isEmpty = !loading && students.length === 0 && memorizationRecords.length === 0;
  const isPersonalView = effectiveRole === 'santri' || effectiveRole === 'wali';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Assalamu'alaikum, ${profile?.displayName?.split(' ')[0] || 'Pengguna'}`}
        subtitle={`${settings.schoolName} · Tahun Ajaran ${settings.activeAcademicYear} Semester ${settings.activeSemester}`}
        actions={
          <>
            {canWriteOperational && (
              <button type="button" onClick={() => onNavigate('setoran')} className={btnPrimaryCls}>
                <Plus className="w-4 h-4" />
                Catat Setoran
              </button>
            )}
            <button type="button" onClick={() => onNavigate('monitoring')} className={btnSecondaryCls}>
              Lihat Monitoring
            </button>
          </>
        }
      />

      {/* Explicit one-click seed prompt if database is empty and user is Super Admin */}
      {isEmpty && canManageSystem && (
        <div className="bg-[#002B54] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#E8BE5E] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold">Database Masih Kosong</h2>
              <p className="text-xs text-slate-200 mt-1 max-w-xl leading-relaxed">
                Muat data contoh resmi SMK IT LQBS (8 santri, 3 pembimbing, 3 halaqah, 4 program, catatan setoran, murojaah, tahsin, kitab, tasmi&apos;, dan ujian) untuk mencoba seluruh fitur secara langsung.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className={btnGoldCls}
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            {seeding ? 'Memuat Data...' : 'Isi Data Contoh LQBS'}
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <MetricTile
          label={isPersonalView ? 'Santri Terhubung' : 'Santri Aktif'}
          value={metrics.activeStudentsCount}
          meta={`${metrics.achievedCount} mencapai target`}
        />
        <MetricTile
          label="Setoran Hari Ini"
          value={metrics.todayTotalRecords}
          meta={`${metrics.todayUniqueStudents} santri menyetor`}
          accent="teal"
        />
        <MetricTile
          label="Total Hafalan Baru"
          value={`${metrics.totalJuz} Juz`}
          meta={`${metrics.totalAyatZiyadah.toLocaleString('id-ID')} ayat ziyadah`}
          accent="gold"
        />
        <MetricTile
          label={isPersonalView ? 'Target Tercapai' : 'Belum Capai Target'}
          value={isPersonalView ? metrics.achievedCount : metrics.notAchievedCount}
          meta={isPersonalView ? `${targets.length} target aktif` : 'Perlu pendampingan'}
          accent={isPersonalView ? 'teal' : 'amber'}
        />
        <MetricTile
          label="Peserta Ujian Tahfidz"
          value={metrics.examParticipants}
          meta={`${metrics.activeTeachersCount} pembimbing · ${metrics.activeHalaqahCount} halaqah`}
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        <SectionCard
          title="Setoran Harian (7 Hari Terakhir)"
          subtitle="Perbandingan hafalan baru (ziyadah) dan murojaah / tasmi'"
          className="lg:col-span-7"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="ziyadah" name="Ziyadah" fill="#002B54" radius={[4, 4, 0, 0]} />
                <Bar dataKey="murojaah" name="Murojaah / Tasmi'" fill="#0E7C7B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Persentase Capaian Target"
          subtitle="Distribusi status target seluruh santri aktif"
          className="lg:col-span-5"
        >
          <div className="h-[260px] w-full flex items-center justify-center">
            {targetPieData.length === 0 ? (
              <p className="text-xs text-[#526479]">Belum ada data capaian target santri.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={targetPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {targetPieData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid lg:grid-cols-3 gap-5">
        <SectionCard
          title="Perkembangan Hafalan Santri"
          subtitle="Akumulasi hafalan baru (Juz)"
        >
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={studentProgressData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#526479' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                <Area type="monotone" dataKey="juz" name="Juz" stroke="#C88E1A" fill="#F6ECD4" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Statistik per Kelas"
          subtitle="Total juz hafalan berdasarkan kelas"
        >
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="kelas" tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                <Bar dataKey="totalJuz" name="Total Juz" fill="#002B54" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Statistik per Halaqah"
          subtitle={monthlyData.length > 0 ? `${monthlyData[monthlyData.length - 1].total} setoran bulan terbaru` : 'Total juz per kelompok'}
        >
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={halaqahChartData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#526479' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="halaqahName" width={92} tick={{ fontSize: 10, fill: '#526479' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }} />
                <Bar dataKey="totalJuz" name="Total Juz" fill="#0E7C7B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Recent Setoran Table */}
      <SectionCard
        title="Aktivitas Setoran Terbaru"
        subtitle="Menampilkan pencatatan hafalan terbaru di seluruh halaqah sesuai hak akses"
        noPadding
        action={
          <button
            type="button"
            onClick={() => onNavigate('setoran')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#002B54] hover:text-[#0E7C7B] cursor-pointer"
          >
            Semua Setoran <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-medium text-[#526479]">
                <th className="py-3 px-5">Tanggal</th>
                <th className="py-3 px-4">Santri</th>
                <th className="py-3 px-4">Jenis Setoran</th>
                <th className="py-3 px-4">Surah / Juz</th>
                <th className="py-3 px-4 text-right">Ayat</th>
                <th className="py-3 px-4 text-right">Nilai</th>
                <th className="py-3 px-5">Predikat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {recentRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#526479]">
                    Belum ada aktivitas setoran yang tercatat.
                  </td>
                </tr>
              ) : (
                recentRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 whitespace-nowrap font-mono tabular-nums text-[#526479]">
                      {formatShortDateID(rec.date)}
                      {rec.time ? ` · ${rec.time}` : ''}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0F243D]">{rec.studentName}</div>
                      <div className="text-[11px] text-[#64748B]">{rec.className || rec.halaqahName || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-[#0F243D] whitespace-nowrap">{rec.type}</td>
                    <td className="py-3 px-4 text-[#0F243D] whitespace-nowrap">
                      {rec.surah} <span className="text-[#64748B]">· Juz {rec.juz}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F243D]">
                      {rec.ayahCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0F243D]">
                      {rec.score}
                    </td>
                    <td className="py-3 px-5">
                      <StatusText status={rec.grade} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
