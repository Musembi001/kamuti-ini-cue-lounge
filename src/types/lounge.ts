export type AppSection = 'lounge' | 'player' | 'pos' | 'owner';

export type TableStatus = 'open' | 'occupied' | 'maintenance';
export type BillingMode = 'none' | 'per_game' | 'hourly';
export type PaymentMethod = 'mpesa_stk' | 'cash_flagged' | 'loyalty_free';
export type InventoryCategory = 'drink' | 'snack' | 'gear';
export type MaintenanceIssueType =
  | 'torn_felt'
  | 'missing_balls'
  | 'faulty_pocket'
  | 'smart_relay'
  | 'cue_damage';

export interface VenueConfig {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  mpesaTillNumber: string;
  hourlyRateKes: number;
  perGameRateKes: number;
  offPeakRateKes: number;
  commuterRateKes: number;
}

export interface PoolTable {
  id: string;
  venueOwnerId: string;
  tableNumber: number;
  label: string;
  status: TableStatus;
  lightRelayOn: boolean;
  switchHardwareId: string;
  billingMode: BillingMode;
  activeSessionId: string;
  visibility: 'public';
  startedMs?: number;
}

export interface TableSession {
  id: string;
  ownerId: string;
  staffUid: string;
  staffName: string;
  tableNumber: number;
  billingType: 'per_game' | 'hourly';
  paymentMethod: PaymentMethod;
  amountKes: number;
  mpesaReceipt: string;
  customerPhoneMasked: string;
  lightRelayState: 'on' | 'off';
  lightOnMinutes: number;
  status: 'active' | 'completed';
  startedLabel: string;
}

export interface ShiftRecord {
  id: string;
  ownerId: string;
  staffUid: string;
  staffName: string;
  locationVerified: boolean;
  geofenceDistanceM: number;
  selfieCaptured: boolean;
  selfieSummary: string;
  status: 'on_shift' | 'clocked_out';
  clockInLabel: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  category: InventoryCategory;
  priceKes: number;
  stockCount: number;
  soldToday: number;
  restockThreshold: number;
}

export interface MaintenanceLog {
  id: string;
  ownerId: string;
  tableNumber: number;
  issueType: MaintenanceIssueType;
  notes: string;
  reportedBy: string;
  photoTag: string;
  status: 'open' | 'resolved';
  createdLabel: string;
}

export interface QueueEntry {
  id: string;
  ownerId: string;
  venueOwnerId: string;
  playerAlias: string;
  tablePreference: number;
  notifyChannel: 'whatsapp' | 'sms';
  status: 'waiting' | 'called' | 'seated' | 'cancelled';
  visibility: 'public';
  createdLabel: string;
}

export interface Reservation {
  id: string;
  venueOwnerId: string;
  ownerId: string;
  playerName: string;
  phoneMasked: string;
  tableNumber: number;
  slotLabel: string;
  groupSize: number;
  depositKes: number;
  mpesaRef: string;
  status: 'confirmed' | 'checked_in' | 'cancelled';
}

export interface TournamentMatch {
  id: string;
  venueOwnerId: string;
  roundName: 'Quarterfinal' | 'Semifinal' | 'Final';
  matchOrder: number;
  playerA: string;
  playerB: string;
  scoreA: number;
  scoreB: number;
  winner: string;
  entryFeeKes: number;
  status: 'upcoming' | 'live' | 'finished';
  visibility: 'public';
}

export interface LeaderboardEntry {
  id: string;
  venueOwnerId: string;
  playerName: string;
  neighborhood: string;
  wins: number;
  gamesPlayed: number;
  points: number;
  visibility: 'public';
}

export interface LoyaltyWallet {
  id: string;
  venueOwnerId: string;
  ownerId: string;
  playerName: string;
  phoneLast4: string;
  gamesPaidCount: number;
  freeGamesAvailable: number;
  commuterPassActive: boolean;
}

export interface EodReport {
  id: string;
  ownerId: string;
  dateLabel: string;
  mpesaTotalKes: number;
  cashFlaggedKes: number;
  totalGamesPlayed: number;
  lightMinutesLogged: number;
  sideSalesKes: number;
  discrepancyMinutes: number;
  whatsappSummaryText: string;
}

export const FIELD_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  tillPattern: /^[0-9A-Za-z-]+$/,
  last4Pattern: /^[0-9]{4}$/,
  playerAliasMax: 40,
  playerNameMax: 60,
  notesMax: 300,
  slotLabelMax: 60,
};

export function maskKenyanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return '07XX***000';
  const last3 = digits.slice(-3);
  const prefix = digits.startsWith('254') ? '0' + digits.slice(3, 5) : digits.slice(0, 3);
  return `${prefix}X***${last3}`;
}

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}
