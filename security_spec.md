# Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **PII Isolation**: Private user data (`email`, `phone`, `address`) lives strictly in `/users/{userId}/private/info` and can only be read or modified by `request.auth.uid == userId` or `isAdmin()`. Public profile data in `/users/{userId}/public/profile` never stores email or phone.
2. **Identity Integrity**: Every created `RentalItem`, `Booking`, `ChatMessage`, `Review`, and `DisputeReport` must match `request.auth.uid` on its creator field (`ownerId`, `renterId`, `senderId`, `reviewerId`, `reporterId`).
3. **Immutable Ownership & Timestamps**: `ownerId`, `renterId`, `createdAt`, and `itemId` are immutable after creation. All `createdAt` / `updatedAt` timestamps must match `request.time`.
4. **Relational Existence**: Bookings must reference an existing `items/{itemId}` document (`exists()`); reviews must reference a `COMPLETED` booking; chat messages must belong to a booking where the sender is `renterId` or `ownerId`.
5. **Terminal State Locking**: Once a booking reaches `COMPLETED`, `REJECTED`, or `CANCELLED`, or a dispute report reaches `resolved`, non-admin writes are blocked.
6. **Admin Isolation**: Only verified admins (`request.auth.token.email == 'khoatl.ptit@gmail.com' && request.auth.token.email_verified == true` or `/admins/$(request.auth.uid)`) can write `/admins/{id}`, approve/reject listings (`adminNote`), or resolve disputes.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unverified Email Create**: Creating an item with `request.auth.token.email_verified == false`.
2. **Owner Spoofing**: Creating `/items/item1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
3. **Shadow Field Injection**: Creating `/items/item2` with an undeclared ghost key `isFeatured: true`.
4. **Price Tampering / Negative Deposit**: Creating `/items/item3` with `pricePerDay: 100` (< 10000) or `depositAmount: -500`.
5. **Oversized Array / String Poisoning**: Creating `/items/item4` with `images` having 7 items (> 6) or a 10KB `title`.
6. **Privilege Escalation in Public Profile**: Updating `/users/u1/public/profile` with `isLocked: false` or `ratingAvg: 5.0` as a non-admin user.
7. **PII Blanket Read**: Reading `/users/victim_uid/private/info` as `"attacker_uid"`.
8. **Blanket List Query Scraping**: Listing `/bookings` without `where('renterId', '==', uid)` or `where('ownerId', '==', uid)`.
9. **State Shortcutting on Booking**: Renter directly setting `status: "APPROVED"` or `status: "COMPLETED"` on booking creation or bypassing owner approval.
10. **Terminal State Mutation**: Modifying a `COMPLETED` booking's `depositPaid` or `status` as a non-admin.
11. **Chat Injection Outside Booking**: Creating `/bookings/b1/messages/m1` when `request.auth.uid` is neither `b1.renterId` nor `b1.ownerId`.
12. **Client Timestamp Forgery**: Creating a booking or review with a backdated `createdAt` not equal to `request.time`.
