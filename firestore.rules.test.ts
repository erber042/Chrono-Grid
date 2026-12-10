/**
 * Phase 0 – Payload-First Security TDD specification for CHRONO // GRID Firestore rules.
 * Verifies that all 12 Dirty Dozen adversarial payloads are rejected with PERMISSION_DENIED
 * while legitimate owner operations succeed.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of user profile',
    actorUid: null,
    emailVerified: false,
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email user creating profile',
    actorUid: 'userA',
    emailVerified: false,
    operation: 'create',
    path: '/users/userA',
    payload: { ownerId: 'userA', displayName: 'Alice', email: 'a@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read attempt',
    actorUid: 'userB',
    emailVerified: true,
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-user weeks list query',
    actorUid: 'userB',
    emailVerified: true,
    operation: 'list',
    path: '/users/userA/weeks',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing ownerId on week create',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/weeks/2026-W49',
    payload: { ownerId: 'userB', weekKey: '2026-W49', baseWeeklyTarget: 40, overtimeTarget: 0, days: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection (isAdmin) on user update',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA',
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned week write without parent /users/{uid}',
    actorUid: 'userOrphan',
    emailVerified: true,
    operation: 'create',
    path: '/users/userOrphan/weeks/2026-W49',
    payload: { ownerId: 'userOrphan', weekKey: '2026-W49', baseWeeklyTarget: 40, overtimeTarget: 0, days: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID poisoning on weekId path variable',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/weeks/invalid_week_999999',
    payload: { ownerId: 'userA', weekKey: 'invalid_week_999999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable createdAt mutation on week update',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/weeks/2026-W49',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Forged client timestamp instead of server request.time',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/weeks/2026-W49',
    payload: { updatedAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning with out-of-range target and oversized days array',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/weeks/2026-W49',
    payload: { baseWeeklyTarget: 9999, days: new Array(25).fill({}) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Global default-deny on unlisted collection',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'get',
    path: '/unlistedCollection/secret',
    expected: 'PERMISSION_DENIED',
  },
];
