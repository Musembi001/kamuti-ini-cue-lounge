# Security Specification — Kamuti-ini Cue Lounge

## 1. Data Invariants
1. A `Venue` document can only be created or modified by its verified `ownerId` (or bootstrapped Admin).
2. All operational subcollections (`/venues/{venueId}/sessions`, `shifts`, `inventory`, `maintenance`, `eod_reports`) enforce the **Master Gate**: the parent `/venues/{venueId}` document must exist and its `ownerId` must equal `request.auth.uid` (or `isAdmin()`).
3. `TableSession` documents reaching terminal `status == 'completed'` are locked against non-admin/non-owner modification, and `startedAt` / `ownerId` / `staffUid` remain immutable.
4. `PublicTable`, `QueueEntry`, `TournamentMatch`, and `LeaderboardEntry` under `/public_venues/{venueId}` contain **zero PII** (no raw phone numbers, emails, or home addresses) and require `visibility == 'public'` on list queries.
5. `Reservation` and `LoyaltyWallet` documents isolate player PII (`ownerId == request.auth.uid`), allowing reads/writes only by the owning player or the venue owner/admin.
6. Every document ID path variable is validated with `isValidId()`, every string has explicit `.size()` bounds, and every timestamp (`createdAt`, `updatedAt`, `startedAt`, `clockInAt`) is validated against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create a `TableSession` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create a `Venue` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: Create a `Venue` with `ownerId: "victim-uid"` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Create a `TableSession` including extra key `isFreeBypass: true` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Write to `/venues/../../etc/passwd` or a 500-char doc ID -> `PERMISSION_DENIED`.
6. **Orphaned Subcollection Write**: Create a `TableSession` under `/venues/nonexistent-venue/sessions/s1` -> `PERMISSION_DENIED`.
7. **PII Blanket Read**: Attempt to `list` `/venues/v1/reservations` as a random signed-in user who is neither the venue owner nor the reservation owner -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: Create a `Venue` with `createdAt` set to a past client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Terminal State Tampering**: Update a `completed` `TableSession` to change `amountKes` as a non-owner -> `PERMISSION_DENIED`.
10. **Immutable Owner Overwrite**: Update a `Venue` changing `ownerId` -> `PERMISSION_DENIED`.
11. **Value Poisoning / Type Mismatch**: Update `PublicTable` setting `lightRelayOn: "yes"` (string instead of bool) or `label` > 40 chars -> `PERMISSION_DENIED`.
12. **Queue Hijack**: Update or delete another player's `QueueEntry` (`existing().ownerId != request.auth.uid`) -> `PERMISSION_DENIED`.
