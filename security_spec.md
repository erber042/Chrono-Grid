# Security Specification (Phase 0 – Payload-First Security TDD)

## 1. Data Invariants
1. **Strict Multi-User Isolation (PII Protection)**: No authenticated user may read, list, create, update, or delete another user's `/users/{userId}` document or `/users/{userId}/weeks/{weekId}` subcollection documents.
2. **Verified Identity Gate**: Every operation requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Master Gate**: A week record under `/users/{userId}/weeks/{weekId}` can only be created or updated if the parent `/users/{userId}` profile document exists and belongs to `request.auth.uid`.
4. **Path & Key Integrity**:
   - `userId` must equal `request.auth.uid` and match `^[a-zA-Z0-9_\-]+$` (<= 128 chars).
   - `weekId` must match `^[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$` and strictly equal `incoming().weekKey`.
5. **Immutability & Server Time**: `ownerId`, `weekKey`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
6. **Volumetric Bounds**: Every string has an explicit `.size()` bound, `days` has exact size `7`, `breaks` lists are bounded, and no shadow/unknown keys are allowed.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/userA` with `auth = null`.
2. **Unverified Email Write**: Create `/users/userA` with `email_verified = false`.
3. **Cross-User PII Read**: `userB` attempts `get` on `/users/userA` (contains `email`).
4. **Cross-User Week Read/List**: `userB` attempts `list` on `/users/userA/weeks`.
5. **Identity Spoofing on Create**: `userA` creates `/users/userA/weeks/2026-W49` with `ownerId: "userB"`.
6. **Shadow / Ghost Field Injection**: `userA` updates `/users/userA` adding `isAdmin: true`.
7. **Orphaned Subcollection Write**: `userA` creates `/users/userA/weeks/2026-W49` before `/users/userA` exists.
8. **ID Poisoning**: `userA` creates `/users/userA/weeks/../../bad_id_1500_chars` with invalid week ID.
9. **Immutable Field Mutation**: `userA` updates `/users/userA/weeks/2026-W49` changing `createdAt` or `weekKey`.
10. **Client-Forged Timestamp**: `userA` writes `updatedAt` with a backdated client timestamp instead of `request.time`.
11. **Value / Type Poisoning**: `userA` updates `baseWeeklyTarget` to `"40"` (string) or `9999` (out of bounds), or `days` with 50 items.
12. **Global Default-Deny Catch-All**: `userA` attempts read/write on `/unknownCollection/doc1`.
