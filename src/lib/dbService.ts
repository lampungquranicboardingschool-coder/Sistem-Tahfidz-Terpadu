import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { AppUser, AuditLog, SchoolSettings, UserRole } from '../types/models';

export function makeDocId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function sanitizePayload<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (typeof value === 'string') {
      out[key] = value.trim();
    } else {
      out[key] = value;
    }
  }
  return out;
}

export async function listCollection<T extends { id: string }>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  maxItems = 250
): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), ...constraints, limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function listForRole<T extends { id: string }>(
  collectionName: string,
  role: UserRole,
  uid: string,
  ownerField = 'studentOwnerUid',
  maxItems = 250
): Promise<T[]> {
  const isStaff =
    role === 'super_admin' ||
    role === 'kepala_sekolah' ||
    role === 'koordinator' ||
    role === 'ustadz';

  if (isStaff) {
    return listCollection<T>(collectionName, [], maxItems);
  }
  if (role === 'santri') {
    return listCollection<T>(collectionName, [where(ownerField, '==', uid)], maxItems);
  }
  if (role === 'wali') {
    return listCollection<T>(collectionName, [where('parentUid', '==', uid)], maxItems);
  }
  return [];
}

export async function getDocument<T extends { id: string }>(
  collectionName: string,
  docId: string
): Promise<T | null> {
  try {
    const snap = await getDoc(doc(db, collectionName, docId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<T, 'id'>) } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${collectionName}/${docId}`);
  }
}

export async function createDocument(
  collectionName: string,
  data: Record<string, unknown>,
  customId?: string,
  includeRecordedBy = false
): Promise<string> {
  const id = customId && /^[a-zA-Z0-9_-]+$/.test(customId) ? customId : makeDocId(collectionName.slice(0, 6));
  const payload = sanitizePayload(data);
  if (includeRecordedBy && auth.currentUser?.uid) {
    payload.recordedByUid = auth.currentUser.uid;
  }
  payload.createdAt = serverTimestamp();
  payload.updatedAt = serverTimestamp();

  try {
    await setDoc(doc(db, collectionName, id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${collectionName}/${id}`);
  }
}

export async function createNotificationDoc(data: Record<string, unknown>): Promise<string> {
  const id = makeDocId('notif');
  const payload = sanitizePayload(data);
  payload.createdByUid = auth.currentUser?.uid || 'system';
  payload.createdAt = serverTimestamp();
  try {
    await setDoc(doc(db, 'notifications', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function updateDocument(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const payload = sanitizePayload(data);
  delete payload.id;
  delete payload.createdAt;
  payload.updatedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, collectionName, docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${docId}`);
  }
}

export async function removeDocument(collectionName: string, docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export async function writeAuditLog(
  user: AppUser | null,
  action: string,
  collectionName: string,
  documentId: string,
  summary: string,
  reason?: string
): Promise<void> {
  if (!user || !auth.currentUser) return;
  const canWriteAudit =
    user.role === 'super_admin' || user.role === 'koordinator' || user.role === 'ustadz';
  if (!canWriteAudit) return;

  const id = makeDocId('audit');
  const payload: Omit<AuditLog, 'id' | 'createdAt'> & { createdAt: unknown } = {
    actorUid: auth.currentUser.uid,
    actorName: user.displayName.slice(0, 120),
    actorRole: user.role,
    action: action.slice(0, 60),
    collectionName: collectionName.slice(0, 60),
    documentId: documentId.slice(0, 128),
    summary: summary.slice(0, 400),
    ...(reason ? { reason: reason.slice(0, 300) } : {}),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'audit_logs', id), payload);
  } catch (error) {
    // Non-blocking warning if audit write fails
    console.warn('Gagal mencatat audit log:', error);
  }
}

export async function saveSchoolSettings(settings: Omit<SchoolSettings, 'id' | 'updatedAt'>): Promise<void> {
  const payload = sanitizePayload(settings as unknown as Record<string, unknown>);
  payload.updatedAt = serverTimestamp();
  try {
    await setDoc(doc(db, 'school_settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'school_settings/main');
  }
}

export const DEFAULT_SCHOOL_SETTINGS: Omit<SchoolSettings, 'id' | 'updatedAt'> = {
  schoolName: 'SMK IT Lampung Qur\'anic Bilingual School',
  institutionName: 'Lampung Qur\'anic Boarding School',
  unitName: 'SMK IT LQBS — Program Tahfidz Terpadu',
  address: 'Bandar Lampung, Provinsi Lampung, Indonesia',
  phone: '0812-0000-0000',
  email: 'lampungquranicboardingschool@gmail.com',
  principalName: 'Ust. Dr. H. Ahmad Fauzi, M.Pd.',
  principalNip: '-',
  coordinatorName: 'Ust. Muhammad Rizki, Al-Hafizh',
  whatsappTemplate:
    'Assalamu\'alaikum Wr. Wb. Bapak/Ibu Wali Santri {nama_santri} ({kelas}). Kami sampaikan perkembangan tahfidz ananda di SMK IT LQBS:\n• Total Hafalan Baru: {total_juz} Juz ({total_ayat} Ayat)\n• Halaqah: {halaqah}\n• Pembimbing: {pembimbing}\n• Status Target: {status_target}\nTerima kasih atas doa dan dukungan Bapak/Ibu. Wassalamu\'alaikum Wr. Wb.',
  activeAcademicYear: '2026/2027',
  activeSemester: 'Ganjil',
  defaultDailyAyatTarget: 10,
  logoUrl: '/assets/aistudio/WhatsApp_Image_2026-12-21_at_09.19.10_53e92aa4.jpeg',
  seeded: false,
};
