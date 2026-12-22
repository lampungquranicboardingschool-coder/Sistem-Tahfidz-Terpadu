import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { where } from 'firebase/firestore';
import {
  DEFAULT_SCHOOL_SETTINGS,
  getDocument,
  listCollection,
  listForRole,
} from '../lib/dbService';
import type {
  AcademicYear,
  AppUser,
  AuditLog,
  Exam,
  Halaqah,
  KitabRecord,
  MemorizationRecord,
  MurojaahRecord,
  NotificationItem,
  Program,
  SchoolClass,
  SchoolSettings,
  Student,
  TahfidzReport,
  TahfidzTarget,
  TahsinRecord,
  TasmiRecord,
  Teacher,
} from '../types/models';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  type: 'success' | 'error' | 'info';
  message: string;
}

interface DataContextValue {
  loading: boolean;
  error: string | null;
  students: Student[];
  teachers: Teacher[];
  classes: SchoolClass[];
  halaqah: Halaqah[];
  programs: Program[];
  targets: TahfidzTarget[];
  memorizationRecords: MemorizationRecord[];
  murojaahRecords: MurojaahRecord[];
  tahsinRecords: TahsinRecord[];
  kitabRecords: KitabRecord[];
  exams: Exam[];
  tasmiRecords: TasmiRecord[];
  reports: TahfidzReport[];
  notifications: NotificationItem[];
  academicYears: AcademicYear[];
  users: AppUser[];
  auditLogs: AuditLog[];
  settings: SchoolSettings;
  toast: ToastMessage | null;
  showToast: (type: ToastMessage['type'], message: string) => void;
  clearToast: () => void;
  refreshAll: () => Promise<void>;
  refreshCollection: (name: string) => Promise<void>;
  canWriteOperational: boolean;
  canManageMaster: boolean;
  canManageSystem: boolean;
  isReadOnlyRole: boolean;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, profile, effectiveRole } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [halaqah, setHalaqah] = useState<Halaqah[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [targets, setTargets] = useState<TahfidzTarget[]>([]);
  const [memorizationRecords, setMemorizationRecords] = useState<MemorizationRecord[]>([]);
  const [murojaahRecords, setMurojaahRecords] = useState<MurojaahRecord[]>([]);
  const [tahsinRecords, setTahsinRecords] = useState<TahsinRecord[]>([]);
  const [kitabRecords, setKitabRecords] = useState<KitabRecord[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [tasmiRecords, setTasmiRecords] = useState<TasmiRecord[]>([]);
  const [reports, setReports] = useState<TahfidzReport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>({
    id: 'main',
    ...DEFAULT_SCHOOL_SETTINGS,
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const actualRole = profile?.role || 'santri';
  const uid = firebaseUser?.uid || '';

  const isStaffReal =
    actualRole === 'super_admin' ||
    actualRole === 'kepala_sekolah' ||
    actualRole === 'koordinator' ||
    actualRole === 'ustadz';

  const canWriteOperational =
    effectiveRole === 'super_admin' ||
    effectiveRole === 'koordinator' ||
    effectiveRole === 'ustadz';
  const canManageMaster =
    effectiveRole === 'super_admin' || effectiveRole === 'koordinator';
  const canManageSystem = effectiveRole === 'super_admin';
  const isReadOnlyRole =
    effectiveRole === 'kepala_sekolah' ||
    effectiveRole === 'santri' ||
    effectiveRole === 'wali';

  const safeLoad = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      console.warn('Partial load error:', err);
      return fallback;
    }
  };

  const refreshCollection = useCallback(
    async (name: string) => {
      if (!uid || !profile) return;
      switch (name) {
        case 'students':
          setStudents(await safeLoad(() => listForRole<Student>('students', actualRole, uid, 'ownerUid'), []));
          break;
        case 'teachers':
          setTeachers(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<Teacher>('teachers')
                  : listCollection<Teacher>('teachers', [where('isActive', '==', true)]),
              []
            )
          );
          break;
        case 'classes':
          setClasses(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<SchoolClass>('classes')
                  : listCollection<SchoolClass>('classes', [where('isActive', '==', true)]),
              []
            )
          );
          break;
        case 'halaqah':
          setHalaqah(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<Halaqah>('halaqah')
                  : listCollection<Halaqah>('halaqah', [where('isActive', '==', true)]),
              []
            )
          );
          break;
        case 'programs':
          setPrograms(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<Program>('programs')
                  : listCollection<Program>('programs', [where('isActive', '==', true)]),
              []
            )
          );
          break;
        case 'tahfidz_targets':
          setTargets(await safeLoad(() => listForRole<TahfidzTarget>('tahfidz_targets', actualRole, uid), []));
          break;
        case 'memorization_records':
          setMemorizationRecords(
            await safeLoad(() => listForRole<MemorizationRecord>('memorization_records', actualRole, uid, 'studentOwnerUid', 300), [])
          );
          break;
        case 'murojaah_records':
          setMurojaahRecords(
            await safeLoad(() => listForRole<MurojaahRecord>('murojaah_records', actualRole, uid), [])
          );
          break;
        case 'tahsin_records':
          setTahsinRecords(
            await safeLoad(() => listForRole<TahsinRecord>('tahsin_records', actualRole, uid), [])
          );
          break;
        case 'kitab_records':
          setKitabRecords(
            await safeLoad(() => listForRole<KitabRecord>('kitab_records', actualRole, uid), [])
          );
          break;
        case 'exams':
          setExams(await safeLoad(() => listForRole<Exam>('exams', actualRole, uid), []));
          break;
        case 'tasmi_records':
          setTasmiRecords(
            await safeLoad(() => listForRole<TasmiRecord>('tasmi_records', actualRole, uid), [])
          );
          break;
        case 'tahfidz_reports':
          setReports(await safeLoad(() => listForRole<TahfidzReport>('tahfidz_reports', actualRole, uid), []));
          break;
        case 'notifications':
          setNotifications(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<NotificationItem>('notifications', [], 100)
                  : listCollection<NotificationItem>('notifications', [where('recipientRole', '==', 'semua')], 50),
              []
            )
          );
          break;
        case 'academic_years':
          setAcademicYears(
            await safeLoad(
              () =>
                isStaffReal
                  ? listCollection<AcademicYear>('academic_years')
                  : listCollection<AcademicYear>('academic_years', [where('isActive', '==', true)]),
              []
            )
          );
          break;
        case 'users':
          if (actualRole === 'super_admin' || actualRole === 'koordinator' || actualRole === 'kepala_sekolah') {
            setUsers(await safeLoad(() => listCollection<AppUser>('users'), []));
          }
          break;
        case 'audit_logs':
          if (actualRole === 'super_admin' || actualRole === 'kepala_sekolah') {
            setAuditLogs(await safeLoad(() => listCollection<AuditLog>('audit_logs', [], 100), []));
          }
          break;
        case 'school_settings': {
          const s = await safeLoad(() => getDocument<SchoolSettings>('school_settings', 'main'), null);
          if (s) setSettings(s);
          break;
        }
        default:
          break;
      }
    },
    [uid, profile, actualRole, isStaffReal]
  );

  const refreshAll = useCallback(async () => {
    if (!authReady || !uid || !profile) return;
    setLoading(true);
    setError(null);
    try {
      await Promise.all([
        refreshCollection('school_settings'),
        refreshCollection('students'),
        refreshCollection('teachers'),
        refreshCollection('classes'),
        refreshCollection('halaqah'),
        refreshCollection('programs'),
        refreshCollection('tahfidz_targets'),
        refreshCollection('memorization_records'),
        refreshCollection('murojaah_records'),
        refreshCollection('tahsin_records'),
        refreshCollection('kitab_records'),
        refreshCollection('exams'),
        refreshCollection('tasmi_records'),
        refreshCollection('tahfidz_reports'),
        refreshCollection('notifications'),
        refreshCollection('academic_years'),
        refreshCollection('users'),
        refreshCollection('audit_logs'),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [authReady, uid, profile, refreshCollection]);

  useEffect(() => {
    if (authReady && uid && profile) {
      refreshAll();
    } else if (authReady && !uid) {
      setStudents([]);
      setMemorizationRecords([]);
      setMurojaahRecords([]);
      setTahsinRecords([]);
      setKitabRecords([]);
      setExams([]);
      setTasmiRecords([]);
      setReports([]);
      setNotifications([]);
      setUsers([]);
      setAuditLogs([]);
    }
  }, [authReady, uid, profile, refreshAll]);

  return (
    <DataContext.Provider
      value={{
        loading,
        error,
        students,
        teachers,
        classes,
        halaqah,
        programs,
        targets,
        memorizationRecords,
        murojaahRecords,
        tahsinRecords,
        kitabRecords,
        exams,
        tasmiRecords,
        reports,
        notifications,
        academicYears,
        users,
        auditLogs,
        settings,
        toast,
        showToast,
        clearToast,
        refreshAll,
        refreshCollection,
        canWriteOperational,
        canManageMaster,
        canManageSystem,
        isReadOnlyRole,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData harus digunakan di dalam DataProvider');
  return ctx;
}
