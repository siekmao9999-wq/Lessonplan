# KrouPlan Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All paths are denied unless explicitly matched and permitted.
2. **Strict Owner Isolation (PII)**: Only an authenticated, email-verified user whose `uid == userId` may read, create, update, or delete `/users/{userId}`.
3. **Master Gate**: A record under `/users/{userId}/records/{recordId}` can only exist if the parent `/users/{userId}` document exists and `ownerId == request.auth.uid == userId`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` can never change on update. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. **Strict Schema & Bounds**: Unknown/ghost fields are blocked via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update. All IDs match `^[a-zA-Z0-9_\-]+$` (length <= 128). Every string has a strict `.size()` limit matching `firebase-blueprint.json`.
6. **Secure List Queries**: `allow list` on `/users/{userId}/records` strictly requires `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/alice`.
2. **Cross-user PII read**: Bob (`uid: bob`) reading `/users/alice`.
3. **Unverified email write**: `email_verified: false` creating `/users/alice`.
4. **UID spoofing on profile create**: Alice creating `/users/alice` with `uid: "bob"`.
5. **Shadow/ghost field on profile create**: Adding `role: "admin"` or `isAdmin: true` to `/users/alice`.
6. **ID poisoning**: Document ID containing invalid chars or >128 chars (`alice$bad`, `a`.repeat(200)).
7. **Client-forged timestamp**: Creating `/users/alice` with `createdAt: 2020-01-01T00:00:00Z` instead of `request.time`.
8. **Orphan record create**: Creating `/users/alice/records/r1` when `/users/alice` does not exist.
9. **Cross-user record ownership spoof**: Alice creating `/users/alice/records/r1` with `ownerId: "bob"`.
10. **Invalid record kind enum**: Creating `/users/alice/records/r1` with `kind: "admin_override"`.
11. **Value poisoning on update**: Updating `title` on `/users/alice/records/r1` with a boolean or >300-char string.
12. **Immutable field tampering on update**: Updating `ownerId` or `createdAt` on `/users/alice/records/r1`.
