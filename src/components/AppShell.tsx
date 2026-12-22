import React, { useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  BookMarked,
  RotateCcw,
  Mic,
  BookOpen,
  Award,
  GraduationCap,
  FileSpreadsheet,
  FileText,
  Bell,
  Users,
  UserCheck,
  School,
  Layers,
  Compass,
  Target,
  Shield,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { LQBS_LOGO_URL } from '../lib/firebase';
import { ROLE_LABELS, type NavPageId, type UserRole } from '../types/models';

interface NavItem {
  id: NavPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ALL_STAFF: UserRole[] = ['super_admin', 'kepala_sekolah', 'koordinator', 'ustadz'];
const ALL_ROLES: UserRole[] = ['super_admin', 'kepala_sekolah', 'koordinator', 'ustadz', 'santri', 'wali'];

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Utama',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ALL_ROLES },
      { id: 'monitoring', label: 'Monitoring Hafalan', icon: Activity, roles: ALL_ROLES },
    ],
  },
  {
    title: 'Aktivitas Tahfidz',
    items: [
      { id: 'setoran', label: 'Setoran Hafalan', icon: BookMarked, roles: ALL_ROLES },
      { id: 'murojaah', label: 'Murojaah', icon: RotateCcw, roles: ALL_ROLES },
      { id: 'tahsin', label: 'Tahsin', icon: Mic, roles: ['super_admin', 'kepala_sekolah', 'koordinator', 'ustadz', 'santri'] },
      { id: 'kitab', label: 'Pembelajaran Kitab', icon: BookOpen, roles: ['super_admin', 'kepala_sekolah', 'koordinator', 'ustadz', 'santri'] },
      { id: 'tasmi', label: "Tasmi'", icon: Award, roles: ALL_ROLES },
      { id: 'ujian', label: 'Ujian Tahfidz', icon: GraduationCap, roles: ALL_ROLES },
    ],
  },
  {
    title: 'Evaluasi & Laporan',
    items: [
      { id: 'rapor', label: 'Rapor Tahfidz', icon: FileSpreadsheet, roles: ALL_ROLES },
      { id: 'laporan', label: 'Laporan', icon: FileText, roles: ALL_STAFF },
      { id: 'notifikasi', label: 'Notifikasi', icon: Bell, roles: ALL_ROLES },
    ],
  },
  {
    title: 'Akademik & Master',
    items: [
      { id: 'santri', label: 'Data Santri', icon: Users, roles: ALL_STAFF },
      { id: 'ustadz', label: 'Data Ustaz/Ustazah', icon: UserCheck, roles: ['super_admin', 'kepala_sekolah', 'koordinator'] },
      { id: 'kelas', label: 'Data Kelas', icon: School, roles: ['super_admin', 'kepala_sekolah', 'koordinator'] },
      { id: 'halaqah', label: 'Data Halaqah', icon: Layers, roles: ALL_STAFF },
      { id: 'program', label: 'Program Tahfidz', icon: Compass, roles: ALL_STAFF },
      { id: 'target', label: 'Target Hafalan', icon: Target, roles: ALL_ROLES },
    ],
  },
  {
    title: 'Sistem',
    items: [
      { id: 'pengguna', label: 'Manajemen Pengguna', icon: Shield, roles: ['super_admin'] },
      { id: 'pengaturan', label: 'Pengaturan', icon: Settings, roles: ['super_admin', 'kepala_sekolah', 'koordinator'] },
    ],
  },
];

export const PAGE_TITLES: Record<NavPageId, string> = {
  dashboard: 'Dashboard Utama',
  monitoring: 'Monitoring Perkembangan Hafalan',
  setoran: 'Setoran Hafalan',
  murojaah: 'Pencatatan Murojaah',
  tahsin: 'Program Tahsin',
  kitab: 'Pembelajaran Kitab Tajwid',
  tasmi: "Tasmi' & Ujian Hafalan",
  ujian: 'Ujian Kenaikan Tahfidz',
  rapor: 'Rapor Tahfidz Santri',
  laporan: 'Laporan & Rekapitulasi',
  notifikasi: 'Notifikasi & WhatsApp',
  santri: 'Master Data Santri',
  ustadz: 'Master Data Ustaz & Ustazah',
  kelas: 'Data Kelas',
  halaqah: 'Kelompok Halaqah',
  program: 'Program Tahfidz',
  target: 'Target Hafalan',
  pengguna: 'Manajemen Pengguna',
  pengaturan: 'Pengaturan & Audit Log',
};

export function AppShell({
  activePage,
  onNavigate,
  children,
}: {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  children: React.ReactNode;
}) {
  const { profile, effectiveRole, previewRole, setPreviewRole, logout } = useAuth();
  const { notifications, refreshAll, loading, settings } = useData();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const isRealAdmin = profile?.role === 'super_admin';

  const handleNav = (id: NavPageId) => {
    onNavigate(id);
    setSidebarOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#002B54] text-white">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-white p-1 shrink-0">
            <img
              src={LQBS_LOGO_URL}
              alt="Logo LQBS"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">Tahfidz LQBS</div>
            <div className="text-[11px] text-[#E8BE5E] truncate">SMK IT LQBS</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(effectiveRole));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-400">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#E8BE5E]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.id === 'notifikasi' && unreadCount > 0 && (
                        <span className="text-[11px] font-mono tabular-nums text-[#E8BE5E] shrink-0">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Role Preview Switcher (Super Admin only) & Account Footer */}
      <div className="border-t border-white/10 p-3.5 space-y-3 shrink-0 bg-[#002344]">
        {isRealAdmin && (
          <div>
            <label className="block text-[10px] text-slate-300 mb-1">
              Pratinjau Tampilan Role
            </label>
            <select
              value={previewRole || 'super_admin'}
              onChange={(e) => {
                const val = e.target.value as UserRole;
                setPreviewRole(val === 'super_admin' ? null : val);
                handleNav('dashboard');
              }}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[#001A33] border border-white/15 text-white focus:outline-none focus:border-[#E8BE5E]"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">
              {profile?.displayName || 'Pengguna'}
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              {ROLE_LABELS[effectiveRole]}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Keluar"
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F243D]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 no-print"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="w-64 h-full max-w-[85vw]" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#0F243D] hover:bg-slate-100 cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#526479] min-w-0">
              <span className="hidden sm:inline truncate">Tahfidz LQBS</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F243D] truncate">
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-[#526479] whitespace-nowrap">
              {settings.activeAcademicYear} · {settings.activeSemester}
            </span>
            <button
              type="button"
              onClick={() => refreshAll()}
              disabled={loading}
              title="Muat ulang data"
              className="p-2 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#0F243D] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => handleNav('notifikasi')}
              title="Notifikasi"
              className="relative p-2 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#0F243D] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[9px] font-bold text-[#B45309] leading-none">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Preview Notice Bar if Super Admin is previewing another role */}
        {isRealAdmin && previewRole && (
          <div className="bg-[#FDF8EC] border-b border-[#E8BE5E]/50 px-4 sm:px-6 py-2 flex items-center justify-between gap-4 text-xs text-[#785109] no-print">
            <span>
              Sedang mempratinjau tampilan sebagai <strong>{ROLE_LABELS[previewRole]}</strong>. Izin database tetap mengikuti akun Super Admin.
            </span>
            <button
              type="button"
              onClick={() => setPreviewRole(null)}
              className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kembali ke Super Admin
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
