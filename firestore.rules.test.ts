/**
 * Adversarial Security Rules Verification Spec ("Dirty Dozen" Payloads)
 * Maps each attack vector from security_spec.md to the exact rule invariant in firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Unauthenticated TableSession write',
    path: '/venues/kamuti-ini-main/sessions/sess_01',
    operation: 'create',
    auth: null,
    payload: { ownerId: 'owner1', staffUid: 'staff1', tableNumber: 1, amountKes: 50 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isVenueOwner(venueId) -> isVerifiedUser() -> request.auth != null',
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Venue creation',
    path: '/venues/v_unverified',
    operation: 'create',
    auth: { uid: 'u1', email: 'unverified@example.com', email_verified: false },
    payload: { ownerId: 'u1', name: 'Test Pool', location: 'Lower Kabete' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 'DD-03',
    name: 'Identity Spoofing on Venue creation',
    path: '/venues/v_spoof',
    operation: 'create',
    auth: { uid: 'attacker', email: 'attacker@example.com', email_verified: true },
    payload: { ownerId: 'victim_uid', name: 'Hijacked Pool' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().ownerId == request.auth.uid',
  },
  {
    id: 'DD-04',
    name: 'Shadow / Ghost Field Injection on TableSession',
    path: '/venues/v1/sessions/sess_ghost',
    operation: 'create',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { ownerId: 'owner1', staffUid: 'owner1', isFreeBypass: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidTableSession() -> data.keys().hasOnly([...])',
  },
  {
    id: 'DD-05',
    name: 'Path ID Poisoning with invalid characters',
    path: '/venues/bad$id..hack/sessions/s1',
    operation: 'create',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "isValidId(venueId) matches '^[a-zA-Z0-9_\\\\-]+$'",
  },
  {
    id: 'DD-06',
    name: 'Orphaned Subcollection Write without parent Venue',
    path: '/venues/missing_venue/sessions/sess_orphan',
    operation: 'create',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isVenueOwner(venueId) -> exists(/databases/$(database)/documents/venues/$(venueId))',
  },
  {
    id: 'DD-07',
    name: 'PII Blanket Read on Reservations by non-owner',
    path: '/venues/v1/reservations',
    operation: 'list',
    auth: { uid: 'stranger', email: 'stranger@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'resource.data.ownerId == request.auth.uid || resource.data.venueOwnerId == request.auth.uid || isAdmin()',
  },
  {
    id: 'DD-08',
    name: 'Client Timestamp Forgery on Venue creation',
    path: '/venues/v_time_spoof',
    operation: 'create',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { ownerId: 'owner1', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 'DD-09',
    name: 'Terminal State Tampering on completed TableSession',
    path: '/venues/v1/sessions/sess_done',
    operation: 'update',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { amountKes: 0, status: 'completed' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existing().status == 'active' && affectedKeys().hasOnly(['lightRelayState', 'lightOnMinutes', 'status', 'updatedAt'])",
  },
  {
    id: 'DD-10',
    name: 'Immutable ownerId Overwrite on Venue update',
    path: '/venues/v1',
    operation: 'update',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { ownerId: 'new_owner' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().ownerId == existing().ownerId && affectedKeys().hasOnly([...])',
  },
  {
    id: 'DD-11',
    name: 'Value Poisoning with invalid boolean type on PublicTable',
    path: '/public_venues/v1/tables/t1',
    operation: 'update',
    auth: { uid: 'owner1', email: 'owner@example.com', email_verified: true },
    payload: { lightRelayOn: 'yes' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidPublicTable(incoming()) checks data.lightRelayOn is bool',
  },
  {
    id: 'DD-12',
    name: 'Queue Hijack attempting to cancel another player queue entry',
    path: '/public_venues/v1/queue/q_other',
    operation: 'update',
    auth: { uid: 'attacker', email: 'attacker@example.com', email_verified: true },
    payload: { status: 'cancelled' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existing().ownerId == request.auth.uid && incoming().status == 'cancelled'",
  },
];
