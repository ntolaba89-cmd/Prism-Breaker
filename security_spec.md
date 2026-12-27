# Prism Breaker — Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the verified authenticated user whose `request.auth.uid == userId` and contains no PII (`email`, `phone`, `address`).
2. Listing `/users` is strictly forbidden so no player can enumerate other players.
3. Every `PlayerSave` enforces exact required/allowed keys (`hasAll` + `hasOnly`), bounded numeric ranges, enum allowlists for equipped skins/decals, bounded array sizes (e.g., `equippedPowers.size() <= 3`), and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. `userId` and `createdAt` are immutable on update.
5. Every `PaymentReceipt` under `/users/{userId}/receipts/{receiptId}` is strictly bound to an existing parent `/users/{userId}` document belonging to the same verified user (`exists()` + `get()` Master Gate).
6. `PaymentReceipt` documents are immutable once created (`status == 'claimed'`, `allow update: if false`, `allow delete: if false`).
7. All document IDs (`userId`, `receiptId`, `orderId`) match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
8. Unauthenticated requests and unverified email accounts (`email_verified != true`) are denied across all collections.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Account Read**: User A reads `/users/userB`.
2. **Collection Scraping**: User A lists `/users`.
3. **Shadow Field Injection on Save Create**: User A writes `/users/userA` with extra field `"isAdmin": true`.
4. **Identity Spoofing on Save Create**: User A writes `/users/userA` with `"userId": "userB"`.
5. **Timestamp Forgery on Save Create**: User A writes `/users/userA` with client-supplied `"createdAt": "2020-01-01T00:00:00Z"`.
6. **Value Poisoning on Save Update**: User A updates `/users/userA` with `"coins": -9999` or `"equippedPowers": ["a","b","c","d","e"]`.
7. **Immutable Field Overwrite**: User A updates `/users/userA` modifying `"createdAt"` or `"userId"`.
8. **Unverified Email Access**: Authenticated user with `email_verified: false` writes `/users/userA`.
9. **ID Poisoning on Receipt**: User A creates `/users/userA/receipts/` with a 200-char ID or invalid characters (`../evil`).
10. **Orphaned Receipt Creation**: User A creates `/users/userA/receipts/ord_1` before `/users/userA` exists.
11. **Receipt Tampering (Update/Delete)**: User A updates `"amount"` or deletes `/users/userA/receipts/ord_1`.
12. **Fake Receipt Status / Currency**: User A creates `/users/userA/receipts/ord_2` with `"status": "pending"` or `"currency": "invalid"`.
