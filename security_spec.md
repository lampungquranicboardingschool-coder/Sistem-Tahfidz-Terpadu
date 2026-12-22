# Security Specification — Sistem Informasi Tahfidz LQBS

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every unspecified path in Firestore returns `false`.
2. **Email Verification & Bootstrapped Admin**: All write operations require `request.auth.token.email_verified == true`. Only the bootstrapped admin email `lampungquranicboardingschool@gmail.com` (verified) can self-bootstrap as `super_admin`.
3. **No Self-Assigned Privileges**: Regular new users registering in `/users/{userId}` can only create their profile with `role == 'santri'` and cannot escalate `role` or `isActive` on update.
4. **Staff Isolation & Auditability**: `kepala_sekolah` is read-only for memorization/murojaah/tahsin/kitab/exam/tasmi operational records. `ustadz`, `koordinator`, and `super_admin` record tahfidz activities, and every correction logs an append-only entry in `/audit_logs`.
5. **PII & Student/Parent Scoping**: `santri` may only read records where `studentOwnerUid == request.auth.uid` (or `ownerUid == request.auth.uid` on `/students`). `wali` may only read records where `parentUid == request.auth.uid`.
6. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create/update.
7. **ID & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (length <= 128); every string field enforces `.size()` limits; arrays enforce `.size() <= 50`.
8. **Immutable Audit Logs**: `/audit_logs` documents are append-only (`allow update, delete: if false`).

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Privilege Escalation**: `{ uid: "attacker", role: "super_admin", email: "evil@example.com", ... }` on `/users/attacker` create.
2. **Role Tampering on Update**: Updating own `/users/u1` with `{ role: "koordinator" }`.
3. **Email Spoofing**: Bootstrapped admin email payload with `email_verified: false`.
4. **Cross-Student Read**: `santri` attempting `list` on `/memorization_records` without `where('studentOwnerUid', '==', uid)`.
5. **Cross-Parent PII Leak**: `wali` attempting `get` on `/students/otherStudent`.
6. **Shadow Field Injection**: Creating `/memorization_records/r1` with extra ghost field `isVerifiedByGod: true`.
7. **Invalid ID Poisoning**: Creating `/students/bad$id%with<script>` or >128 char ID.
8. **Oversized String DoW**: Setting `notes` to 10,000 characters in `/memorization_records/r1`.
9. **Kepala Sekolah Direct Edit**: `kepala_sekolah` updating `score` directly on `/memorization_records/r1`.
10. **Forged Timestamp**: Creating `/memorization_records/r1` with client-forged `createdAt: "2020-01-01T00:00:00Z"`.
11. **Forged Recorder UID**: Creating `/memorization_records/r1` with `recordedByUid: "another_ustadz"`.
12. **Audit Log Deletion**: Attempting `delete` or `update` on `/audit_logs/log1` even as `super_admin`.
