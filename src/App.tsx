import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { AppShell } from './components/AppShell';
import { ToastBanner } from './components/ui/Primitives';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import MonitoringPage from './pages/MonitoringPage';
import StudentsPage from './pages/StudentsPage';
import TeachersPage from './pages/TeachersPage';
import { ClassesPage, HalaqahPage } from './pages/ClassesHalaqahPage';
import { ProgramsPage, TargetsPage } from './pages/ProgramsTargetsPage';
import SetoranPage from './pages/SetoranPage';
import MurojaahPage from './pages/MurojaahPage';
import { KitabPage, TahsinPage } from './pages/TahsinKitabPage';
import { ExamsPage, TasmiPage } from './pages/ExamsTasmiPage';
import RaporPage from './pages/RaporPage';
import { NotificationsPage, ReportsPage } from './pages/ReportsNotificationsPage';
import { SettingsPage, UsersPage } from './pages/AdminSettingsPage';
import { LQBS_LOGO_URL } from './lib/firebase';
import type { NavPageId } from './types/models';

function Workspace() {
  const { authReady, firebaseUser, profile, resendVerificationEmail, reloadAuthUser } = useAuth();
  const { toast, clearToast, showToast, refreshAll } = useData();
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [monitorStudentId, setMonitorStudentId] = useState<string | undefined>(undefined);
  const [checkingVerify, setCheckingVerify] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 p-2 mb-4 flex items-center justify-center">
          <img
            src={LQBS_LOGO_URL}
            alt="Logo LQBS"
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#002B54]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Memuat Sistem Informasi Tahfidz LQBS...
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <LoginPage />;
  }

  const handleSelectStudentMonitor = (studentId: string, page: NavPageId) => {
    setMonitorStudentId(studentId);
    setActivePage(page);
  };

  const handleResendVerify = async () => {
    try {
      await resendVerificationEmail();
      showToast('success', 'Tautan verifikasi email telah dikirim ulang.');
    } catch {
      showToast('error', 'Gagal mengirim tautan verifikasi. Tunggu beberapa saat lalu coba lagi.');
    }
  };

  const handleCheckVerify = async () => {
    setCheckingVerify(true);
    try {
      const ok = await reloadAuthUser();
      if (ok) {
        await refreshAll();
        showToast('success', 'Email berhasil diverifikasi. Hak akses penuh aktif.');
      } else {
        showToast('info', 'Email belum terverifikasi. Silakan klik tautan pada kotak masuk email Anda.');
      }
    } finally {
      setCheckingVerify(false);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'monitoring':
        return <MonitoringPage initialStudentId={monitorStudentId} />;
      case 'setoran':
        return <SetoranPage />;
      case 'murojaah':
        return <MurojaahPage />;
      case 'tahsin':
        return <TahsinPage />;
      case 'kitab':
        return <KitabPage />;
      case 'tasmi':
        return <TasmiPage />;
      case 'ujian':
        return <ExamsPage />;
      case 'rapor':
        return <RaporPage />;
      case 'laporan':
        return <ReportsPage />;
      case 'notifikasi':
        return <NotificationsPage onNavigate={setActivePage} />;
      case 'santri':
        return <StudentsPage onSelectStudentMonitor={handleSelectStudentMonitor} />;
      case 'ustadz':
        return <TeachersPage />;
      case 'kelas':
        return <ClassesPage />;
      case 'halaqah':
        return <HalaqahPage />;
      case 'program':
        return <ProgramsPage />;
      case 'target':
        return <TargetsPage />;
      case 'pengguna':
        return <UsersPage />;
      case 'pengaturan':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <AppShell activePage={activePage} onNavigate={setActivePage}>
      {!firebaseUser.emailVerified && (
        <div className="mb-5 p-4 rounded-xl bg-[#FDF8EC] border border-[#E8BE5E]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#785109] no-print">
          <div>
            <strong>Email Belum Diverifikasi.</strong> Verifikasi alamat email{' '}
            <span className="font-mono">{firebaseUser.email}</span> untuk mengaktifkan izin penyimpanan dan pengelolaan data penuh.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResendVerify}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#E8BE5E] font-medium hover:bg-[#F6ECD4] cursor-pointer"
            >
              Kirim Ulang Link
            </button>
            <button
              type="button"
              onClick={handleCheckVerify}
              disabled={checkingVerify}
              className="px-3 py-1.5 rounded-lg bg-[#002B54] text-white font-medium hover:bg-[#0F3D6B] cursor-pointer disabled:opacity-60"
            >
              {checkingVerify ? 'Memeriksa...' : 'Cek Status'}
            </button>
          </div>
        </div>
      )}
      {renderPage()}
      <ToastBanner toast={toast} onDismiss={clearToast} />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <Workspace />
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
