import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  testConnection,
} from '../lib/firebase';
import type { AppUser, UserRole } from '../types/models';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: AppUser | null;
  effectiveRole: UserRole;
  previewRole: UserRole | null;
  setPreviewRole: (role: UserRole | null) => void;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  authSuccess: string | null;
  clearAuthMessages: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerInternalAccount: (displayName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadAuthUser: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Login Email/Password belum diaktifkan di Firebase Console. Silakan aktifkan melalui menu Authentication > Sign-in method > Email/Password > Enable.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial akun internal Anda.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/email-already-in-use':
      return 'Email tersebut sudah terdaftar di sistem. Silakan gunakan menu Masuk Akun.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat lalu coba lagi.';
    case 'auth/user-disabled':
      return 'Akun ini telah dinonaktifkan oleh administrator.';
    default:
      return err instanceof Error ? err.message : 'Terjadi kendala saat proses autentikasi.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const clearAuthMessages = () => {
    setAuthError(null);
    setAuthSuccess(null);
  };

  const ensureUserProfile = async (user: FirebaseUser): Promise<AppUser> => {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data() as Omit<AppUser, 'id'>;
      return { id: snap.id, ...data };
    }

    const isBootAdmin =
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const assignedRole: UserRole = isBootAdmin ? 'super_admin' : 'santri';

    const newProfile = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Pengguna LQBS').slice(0, 120),
      email: (user.email || '').slice(0, 160),
      photoUrl: '',
      role: assignedRole,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.emailVerified) {
      await setDoc(userRef, newProfile);
    }

    return {
      id: user.uid,
      uid: newProfile.uid,
      displayName: newProfile.displayName,
      email: newProfile.email,
      photoUrl: '',
      role: assignedRole,
      isActive: true,
    };
  };

  useEffect(() => {
    testConnection().catch(() => {});

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (user) {
        try {
          const loaded = await ensureUserProfile(user);
          setProfile(loaded);
        } catch (err) {
          console.error('Gagal memuat profil pengguna:', err);
          setProfile({
            id: user.uid,
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna LQBS',
            email: user.email || '',
            role: 'santri',
            isActive: true,
          });
        }
      } else {
        setProfile(null);
        setPreviewRole(null);
      }
      setAuthReady(true);
    });

    return unsub;
  }, []);

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const loaded = await ensureUserProfile(auth.currentUser);
    setProfile(loaded);
  };

  const loginWithEmail = async (email: string, password: string) => {
    setSigningIn(true);
    clearAuthMessages();
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(translateFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const registerInternalAccount = async (displayName: string, email: string, password: string) => {
    setSigningIn(true);
    clearAuthMessages();
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
      }
      await sendEmailVerification(cred.user);
      setAuthSuccess(
        'Akun internal berhasil dibuat. Silakan cek kotak masuk email Anda dan klik tautan verifikasi agar hak akses penuh aktif.'
      );
    } catch (err) {
      setAuthError(translateFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const resetPassword = async (email: string) => {
    setSigningIn(true);
    clearAuthMessages();
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthSuccess('Tautan reset kata sandi telah dikirim ke alamat email tersebut jika terdaftar.');
    } catch (err) {
      setAuthError(translateFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const reloadAuthUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    if (updated.emailVerified) {
      await updated.getIdToken(true);
      const loaded = await ensureUserProfile(updated);
      setProfile(loaded);
      setFirebaseUser({ ...updated } as FirebaseUser);
      return true;
    }
    return false;
  };

  const logout = async () => {
    setPreviewRole(null);
    clearAuthMessages();
    await signOut(auth);
  };

  const actualRole: UserRole = profile?.role || 'santri';
  const effectiveRole: UserRole =
    actualRole === 'super_admin' && previewRole ? previewRole : actualRole;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        effectiveRole,
        previewRole,
        setPreviewRole,
        authReady,
        signingIn,
        authError,
        authSuccess,
        clearAuthMessages,
        loginWithEmail,
        registerInternalAccount,
        resetPassword,
        resendVerificationEmail,
        reloadAuthUser,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
