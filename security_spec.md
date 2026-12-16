# Security Specification & Red-Team Payloads (`security_spec.md`)

## 1. Data Invariants
1. **Strict Owner Isolation (PII & Literacy Records)**: Every document under `/users/{userId}`, `/users/{userId}/progress/{progressId}`, and `/users/{userId}/stories/{storyId}` is strictly private to the authenticated, email-verified user where `request.auth.uid == userId`. No cross-user reads, lists, writes, or deletes are permitted.
2. **Master Gate Parent Existence**: No subcollection document under `/users/{userId}/progress/{progressId}` or `/users/{userId}/stories/{storyId}` may be created, updated, or read unless the parent `/users/{userId}` document exists.
3. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` are immutable after creation. Every `create` MUST set `createdAt == request.time` and `updatedAt == request.time`; every `update` MUST set `updatedAt == request.time` and preserve `createdAt == existing().createdAt`.
4. **Strict Key & Volumetric Boundaries**: Every write validates exact allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), valid path ID regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars), string length bounds, numeric ranges, and bounded list sizes with element type guards.
5. **No Client-Delegated List Queries**: `/users` and `/users/{userId}/progress` forbid `list` entirely (only single-doc `get` is needed); `/users/{userId}/stories` enforces `allow list` with `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read `/users/u1/progress/main` with `auth = null`.
2. **Unverified Email Write**: Create `/users/u1` with `auth = { uid: 'u1', token: { email_verified: false } }`.
3. **Cross-User PII Read**: User `u2` calls `get` on `/users/u1`.
4. **Cross-User Progress Write**: User `u2` writes to `/users/u1/progress/main` with `ownerId: 'u2'`.
5. **Identity Spoofing on Create**: User `u1` creates `/users/u1/progress/main` with `ownerId: 'u2'`.
6. **Orphaned Subcollection Write (Master Gate Bypass)**: User `u1` creates `/users/u1/progress/main` before `/users/u1` exists.
7. **Shadow Field Injection (Ghost Field)**: User `u1` updates `/users/u1/progress/main` adding `isAdmin: true`.
8. **Immutable Field Tampering**: User `u1` updates `/users/u1/progress/main` changing `createdAt` or `ownerId`.
9. **Client Timestamp Forgery**: User `u1` creates `/users/u1/stories/ai-1` with a backdated `createdAt` instead of `request.time`.
10. **ID Poisoning (Path Hardening)**: User `u1` creates `/users/u1/stories/bad..id$$$` or a 200-character story ID.
11. **Value & Array Poisoning (Denial of Wallet)**: User `u1` writes `recognizedChars` with 2,000 items or non-string element `[123]`, or `title` with 500 characters.
12. **Blanket Collection Listing**: User `u1` attempts `list` on `/users` or `/users/u2/stories`.
