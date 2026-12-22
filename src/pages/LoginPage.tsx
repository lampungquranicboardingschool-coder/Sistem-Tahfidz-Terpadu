import React, { useState } from 'react';
import {
  BookOpen,
  ShieldCheck,
  BarChart3,
  Award,
  Loader2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LQBS_LOGO_URL } from '../lib/firebase';
import { inputCls } from '../components/ui/Primitives';

type AuthMode = 'login' | 'register' | 'reset';

export default function LoginPage() {
  const {
    loginWithEmail,
    registerInternalAccount,
    resetPassword,
    signingIn,
    authError,
    authSuccess,
    clearAuthMessages,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const highlights = [
    {
      icon: BookOpen,
      title: 'Setoran, Murojaah & Tahsin Terpadu',
      desc: 'Pencatatan harian akurat yang memisahkan hafalan baru (ziyadah) dari pengulangan murojaah.',
    },
    {
      icon: Award,
      title: "Ujian, Tasmi' & Rapor PDF Otomatis",
      desc: 'Terbitkan sertifikat kelulusan tahfidz dan rapor bulanan maupun semester dalam satu klik.',
    },
    {
      icon: BarChart3,
      title: 'Monitoring Real-Time Multi-Role',
      desc: 'Tampilan khusus untuk Pimpinan, Koordinator, Pembimbing, Santri, dan Orang Tua/Wali.',
    },
    {
      icon: ShieldCheck,
      title: 'Akun Internal Terverifikasi & Audit Log',
      desc: 'Akses khusus akun internal sekolah dengan kontrol peran ketat dan riwayat koreksi tercatat.',
    },
  ];

  const switchMode = (next: AuthMode) => {
    setMode(next);
    clearAuthMessages();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await loginWithEmail(email, password);
    } else if (mode === 'register') {
      await registerInternalAccount(displayName, email, password);
    } else {
      await resetPassword(email);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] grid lg:grid-cols-12 items-stretch">
      {/* Left Institutional Brand Column */}
      <div className="lg:col-span-7 bg-[#002B54] text-white relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        <div className="absolute inset-0 islamic-pattern opacity-45 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#002B54]/85 via-[#002B54]/92 to-[#001A33] pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white p-1.5 shadow-sm shrink-0">
              <img
                src={LQBS_LOGO_URL}
                alt="Logo SMK IT Lampung Qur'anic Bilingual School"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide text-white">
                Lampung Qur&apos;anic Boarding School
              </p>
              <p className="text-xs text-[#E8BE5E]">
                SMK IT Lampung Qur&apos;anic Bilingual School
              </p>
            </div>
          </div>

          <div className="mt-12 lg:mt-16 max-w-xl">
            <div className="w-12 h-0.5 bg-[#C88E1A] mb-6" />
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
              Sistem Informasi Tahfidz Terpadu LQBS
            </h1>
            <p className="text-sm sm:text-base text-slate-200 mt-5 leading-relaxed max-w-lg">
              Platform internal pengelolaan hafalan Al-Qur&apos;an, murojaah, tahsin,
              pembelajaran kitab tajwid, ujian kenaikan juz, hingga rapor santri
              di lingkungan SMK IT Lampung Qur&apos;anic Bilingual School.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-12 grid sm:grid-cols-2 gap-x-8 gap-y-6 pt-8 border-t border-white/15">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <Icon className="w-4 h-4 text-[#E8BE5E] shrink-0 mt-1" />
                <div>
                  <h2 className="text-xs font-semibold text-white">{item.title}</h2>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Internal Account Authentication Column */}
      <div className="lg:col-span-5 flex flex-col justify-center items-center p-8 sm:p-12 lg:p-14 bg-white">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-24 h-24 rounded-2xl border border-slate-200 bg-white p-2.5 mb-4 flex items-center justify-center">
              <img
                src={LQBS_LOGO_URL}
                alt="Logo Resmi SMK IT LQBS"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <h2 className="text-2xl font-semibold text-[#0F243D] tracking-tight">
              {mode === 'login'
                ? 'Masuk Akun Internal'
                : mode === 'register'
                ? 'Daftar Akun Internal'
                : 'Reset Kata Sandi'}
            </h2>
            <p className="text-xs sm:text-sm text-[#526479] mt-1.5 leading-relaxed">
              {mode === 'login'
                ? 'Masukkan email dan kata sandi akun sistem internal LQBS Anda.'
                : mode === 'register'
                ? 'Daftarkan akun internal baru. Verifikasi email diperlukan sebelum hak akses penuh aktif.'
                : 'Masukkan email akun terdaftar untuk menerima tautan pembaruan kata sandi.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login' || mode === 'reset'
                  ? 'bg-white text-[#0F243D] shadow-sm'
                  : 'text-[#526479] hover:text-[#0F243D]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#0F243D] shadow-sm'
                  : 'text-[#526479] hover:text-[#0F243D]'
              }`}
            >
              Buat Akun Baru
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 leading-relaxed">
              {authError}
            </div>
          )}

          {authSuccess && (
            <div className="mb-4 p-3.5 rounded-lg border border-teal-200 bg-teal-50 text-xs text-teal-900 leading-relaxed">
              {authSuccess}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#0F243D] mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Ust. Muhammad Rizki"
                    className={`${inputCls} pl-9`}
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#0F243D] mb-1.5">
                Email Akun Internal
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh: lampungquranicboardingschool@gmail.com"
                  autoComplete="email"
                  className={`${inputCls} pl-9`}
                  required
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#0F243D]">
                    Kata Sandi
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[11px] font-medium text-[#002B54] hover:text-[#0E7C7B] cursor-pointer"
                    >
                      Lupa kata sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={6}
                    className={`${inputCls} pl-9 pr-10`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-[#002B54] hover:bg-[#0F3D6B] text-white text-sm font-medium rounded-xl transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login'
                ? 'Masuk ke Sistem'
                : mode === 'register'
                ? 'Daftarkan Akun Internal'
                : 'Kirim Tautan Reset'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-2 text-xs font-medium text-[#526479] hover:text-[#0F243D] cursor-pointer"
              >
                Kembali ke halaman masuk
              </button>
            )}
          </form>

          {/* Collapsible Setup Info */}
          <div className="mt-7 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-medium text-[#0F243D] hover:text-[#002B54] cursor-pointer"
            >
              <span>Panduan Akun Internal & Aktivasi Awal</span>
              {showGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showGuide && (
              <div className="mt-3 text-xs text-[#526479] space-y-2 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <p>
                  <strong>1. Aktifkan Email/Password:</strong> Di Firebase Console, buka{' '}
                  <span className="font-mono text-[#002B54]">Authentication → Sign-in method</span>, lalu aktifkan penyedia{' '}
                  <strong>Email/Password</strong>.
                </p>
                <p>
                  <strong>2. Akun Super Admin:</strong> Daftarkan email{' '}
                  <span className="font-mono text-[#002B54]">lampungquranicboardingschool@gmail.com</span> melalui tab{' '}
                  <strong>Buat Akun Baru</strong> lalu klik tautan verifikasi yang masuk ke email.
                </p>
                <p>
                  <strong>3. Akun Staf, Santri & Wali:</strong> Setelah masuk sebagai Super Admin, Anda dapat membuat akun internal lain langsung di menu{' '}
                  <strong>Manajemen Pengguna</strong>.
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-400 text-center mt-8">
            © {new Date().getFullYear()} SMK IT Lampung Qur&apos;anic Bilingual School
          </p>
        </div>
      </div>
    </div>
  );
}
