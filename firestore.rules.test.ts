// Payload-first specification test suite for Prism Breaker Firestore rules.
// Documents and validates the 12 adversarial payloads against firestore.rules.
// Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when an emulator is configured.

export interface DirtyPayloadCase {
  id: string;
  description: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; emailVerified: boolean } | null;
  data?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    id: 'DD-01',
    description: 'Cross-account read of another player save',
    path: '/users/userB',
    operation: 'get',
    auth: { uid: 'userA', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Collection scraping on /users',
    path: '/users',
    operation: 'list',
    auth: { uid: 'userA', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Shadow field injection (isAdmin: true) on PlayerSave create',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { userId: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Identity spoofing (userId != auth.uid) on PlayerSave create',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Client-forged createdAt timestamp on PlayerSave create',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { userId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Value poisoning (negative coins / oversized equippedPowers)',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', emailVerified: true },
    data: { coins: -9999, equippedPowers: ['a', 'b', 'c', 'd'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Immutable field overwrite (userId or createdAt) on update',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', emailVerified: true },
    data: { userId: 'otherUser' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Unverified email account write',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: false },
    data: { userId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'ID poisoning on receipt document ID',
    path: `/users/userA/receipts/${'x'.repeat(200)}`,
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { orderId: 'x'.repeat(200), ownerId: 'userA', status: 'claimed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Orphaned receipt creation when parent PlayerSave does not exist',
    path: '/users/userA/receipts/ord_orphan',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { orderId: 'ord_orphan', ownerId: 'userA', status: 'claimed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Receipt update or delete attempt (immutable terminal state)',
    path: '/users/userA/receipts/ord_1',
    operation: 'update',
    auth: { uid: 'userA', emailVerified: true },
    data: { amount: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Invalid receipt status or currency code',
    path: '/users/userA/receipts/ord_2',
    operation: 'create',
    auth: { uid: 'userA', emailVerified: true },
    data: { orderId: 'ord_2', ownerId: 'userA', status: 'pending', currency: 'bad' },
    expected: 'PERMISSION_DENIED',
  },
];
