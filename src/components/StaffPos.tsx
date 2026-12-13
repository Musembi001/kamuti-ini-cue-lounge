import { FormEvent, useState } from 'react';
import { User } from 'firebase/auth';
import { Camera, Lightbulb, Lock, MapPin, ShieldAlert, Wrench } from 'lucide-react';
import { getActivePromoWindow } from '../data/seedDefaults';
import {
  InventoryItem,
  MaintenanceIssueType,
  MaintenanceLog,
  PaymentMethod,
  PoolTable,
  ShiftRecord,
  TableSession,
  VenueConfig,
} from '../types/lounge';

interface StaffPosProps {
  user: User | null;
  cloudSynced: boolean;
  onSignIn: () => void;
  venue: VenueConfig;
  tables: PoolTable[];
  shifts: ShiftRecord[];
  inventory: InventoryItem[];
  maintenance: MaintenanceLog[];
  onStartSession: (input: {
    tableNumber: number;
    billingType: 'per_game' | 'hourly';
    paymentMethod: PaymentMethod;
    phone: string;
    amountKes: number;
    staffName?: string;
  }) => Promise<TableSession>;
  onEndSession: (tableNumber: number) => Promise<void>;
  onSellInventory: (itemId: string) => Promise<void>;
  onRestockInventory: (itemId: string) => Promise<void>;
  onClockIn: (input: {
    staffName: string;
    distanceM: number;
    selfieCaptured: boolean;
  }) => Promise<ShiftRecord | null>;
  onSubmitMaintenance: (input: {
    tableNumber: number;
    issueType: MaintenanceIssueType;
    notes: string;
    reportedBy: string;
  }) => Promise<MaintenanceLog | null>;
  onResolveMaintenance: (logId: string) => Promise<void>;
}

export function StaffPos({
  user,
  cloudSynced,
  onSignIn,
  venue,
  tables,
  shifts,
  inventory,
  maintenance,
  onStartSession,
  onEndSession,
  onSellInventory,
  onRestockInventory,
  onClockIn,
  onSubmitMaintenance,
  onResolveMaintenance,
}: StaffPosProps) {
  const promo = getActivePromoWindow();
  const [selectedTable, setSelectedTable] = useState<number>(2);
  const [billingType, setBillingType] = useState<'per_game' | 'hourly'>('per_game');
  const [gameCount, setGameCount] = useState<number>(2);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mpesa_stk');
  const [customerPhone, setCustomerPhone] = useState('0722419804');
  const [posNotice, setPosNotice] = useState('');
  const [relayBlockNotice, setRelayBlockNotice] = useState('');
  const [stkBusy, setStkBusy] = useState(false);

  // Shift clock-in state
  const [staffName, setStaffName] = useState(user?.displayName || 'Brian Kamau');
  const [selfieTaken, setSelfieTaken] = useState(false);

  // Maintenance state
  const [maintTable, setMaintTable] = useState<number>(2);
  const [maintIssue, setMaintIssue] = useState<MaintenanceIssueType>('torn_felt');
  const [maintNotes, setMaintNotes] = useState('');

  const computedAmount =
    paymentMethod === 'loyalty_free'
      ? 0
      : billingType === 'hourly'
      ? promo.hourlyKes
      : promo.perGameKes * gameCount;

  const activeTableObj = tables.find((t) => t.tableNumber === selectedTable);

  const handleStartPaidSession = async (e: FormEvent) => {
    e.preventDefault();
    setRelayBlockNotice('');
    setPosNotice('');

    if (paymentMethod === 'mpesa_stk' && customerPhone.replace(/\D/g, '').length < 9) {
      setPosNotice('Enter a valid customer M-Pesa number to send STK Push.');
      return;
    }

    setStkBusy(true);
    try {
      const sess = await onStartSession({
        tableNumber: selectedTable,
        billingType,
        paymentMethod,
        phone: customerPhone,
        amountKes: computedAmount,
        staffName,
      });
      setPosNotice(
        `Table ${selectedTable} smart relay switched ON · ${
          paymentMethod === 'mpesa_stk'
            ? `M-Pesa STK confirmed (${sess.mpesaReceipt})`
            : paymentMethod === 'cash_flagged'
            ? `Cash Game flagged (${sess.mpesaReceipt})`
            : 'Loyalty free game unlocked'
        }.`
      );
    } finally {
      setStkBusy(false);
    }
  };

  const handleBlockedLightAttempt = (tableNum: number) => {
    setRelayBlockNotice(
      `Anti-Theft Lock on Table ${tableNum}: Overhead Wi-Fi relay cannot turn ON without an active M-Pesa STK payment or flagged Cash Game.`
    );
  };

  const handleClockIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selfieTaken) {
      setSelfieTaken(true);
    }
    await onClockIn({
      staffName: staffName || 'Counter Staff',
      distanceM: 14,
      selfieCaptured: true,
    });
  };

  const handleMaintenanceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (maintNotes.trim().length < 3) return;
    await onSubmitMaintenance({
      tableNumber: maintTable,
      issueType: maintIssue,
      notes: maintNotes,
      reportedBy: staffName || 'Counter Staff',
    });
    setMaintNotes('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">
            Counter Android Tablet POS · Daraja M-Pesa &amp; Wi-Fi Smart Relays
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111614]">
            Staff POS &amp; Smart Table Control
          </h1>
        </div>
        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2.5 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Sign In to Sync POS to Cloud
          </button>
        ) : (
          <span className="text-xs font-medium text-[#136F48]">
            {cloudSynced ? 'Cloud Sync Active' : 'Syncing...'} · Till {venue.mpesaTillNumber}
          </span>
        )}
      </div>

      {/* Section 1: Smart Table Grid + M-Pesa STK Unlock Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Table Relays */}
        <div className="lg:col-span-7 bg-[#121A17] text-stone-100 rounded-2xl p-6 border border-stone-800">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Overhead Light Relays (Sonoff / Tuya)
              </h2>
              <p className="text-xs text-stone-400">
                Lights remain locked OFF until payment is confirmed on Till {venue.mpesaTillNumber}
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {tables.filter((t) => t.lightRelayOn).length} / {tables.length} Relays ON
            </span>
          </div>

          {relayBlockNotice && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-950/60 border border-red-700/70 flex items-start gap-2.5 text-xs text-red-200">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{relayBlockNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tables.map((table) => {
              const isSelected = selectedTable === table.tableNumber;
              return (
                <div
                  key={table.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    table.lightRelayOn
                      ? 'bg-[#172820] border-emerald-600/60'
                      : isSelected
                      ? 'bg-[#1C2320] border-stone-500'
                      : 'bg-[#181E1C] border-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display font-semibold text-white">{table.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-mono ${
                        table.lightRelayOn ? 'text-emerald-300' : 'text-stone-400'
                      }`}
                    >
                      {table.lightRelayOn ? (
                        <>
                          <Lightbulb className="w-3.5 h-3.5" /> ON
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> LOCKED
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-stone-400 mb-4 font-mono">
                    {table.switchHardwareId} ·{' '}
                    {table.status === 'occupied' ? `Active (${table.billingMode})` : 'Idle / Ready'}
                  </p>

                  <div className="flex items-center gap-2">
                    {table.lightRelayOn ? (
                      <button
                        type="button"
                        onClick={() => onEndSession(table.tableNumber)}
                        className="w-full py-2 px-3 bg-red-900/60 hover:bg-red-800 text-red-100 text-xs font-medium rounded-lg border border-red-700/60 cursor-pointer"
                      >
                        End Session &amp; Cut Light
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedTable(table.tableNumber)}
                          className={`flex-1 py-2 px-3 text-xs font-medium rounded-lg cursor-pointer ${
                            isSelected
                              ? 'bg-[#136F48] text-white'
                              : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                          }`}
                        >
                          {isSelected ? 'Selected for POS' : 'Select Table'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlockedLightAttempt(table.tableNumber)}
                          className="py-2 px-2.5 bg-stone-900 hover:bg-stone-800 text-stone-400 text-xs rounded-lg border border-stone-700 cursor-pointer"
                          title="Attempt manual light switch without payment"
                        >
                          Override
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* M-Pesa STK Push & Session Unlock Terminal */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6">
          <p className="text-xs font-medium text-stone-500 mb-1">
            Daraja STK Push · No Personal Attendant Numbers
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#111614] mb-4">
            Unlock Table {selectedTable} Light
          </h2>

          {activeTableObj?.lightRelayOn ? (
            <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
              <p className="text-sm font-medium text-amber-900">
                Table {selectedTable} currently has an active paid session.
              </p>
              <p className="text-xs text-amber-800">
                Select an open table on the left or end the active session when players finish.
              </p>
              <button
                type="button"
                onClick={() => onEndSession(selectedTable)}
                className="px-4 py-2 bg-amber-800 text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                End Table {selectedTable} Session Now
              </button>
            </div>
          ) : (
            <form onSubmit={handleStartPaidSession} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Billing Mode ({promo.label})
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setBillingType('per_game')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      billingType === 'per_game'
                        ? 'bg-white text-[#111614] shadow-xs'
                        : 'text-stone-600'
                    }`}
                  >
                    Per-Game (KES {promo.perGameKes})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingType('hourly')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      billingType === 'hourly'
                        ? 'bg-white text-[#111614] shadow-xs'
                        : 'text-stone-600'
                    }`}
                  >
                    Hourly (KES {promo.hourlyKes})
                  </button>
                </div>
              </div>

              {billingType === 'per_game' && (
                <div>
                  <label
                    htmlFor="pos-games"
                    className="block text-xs font-medium text-stone-700 mb-1.5"
                  >
                    Number of Games
                  </label>
                  <input
                    id="pos-games"
                    type="number"
                    min={1}
                    max={20}
                    value={gameCount}
                    onChange={(e) => setGameCount(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-stone-300 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Payment Channel
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mpesa_stk')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      paymentMethod === 'mpesa_stk'
                        ? 'bg-[#136F48] text-white'
                        : 'text-stone-600'
                    }`}
                  >
                    M-Pesa STK
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash_flagged')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      paymentMethod === 'cash_flagged'
                        ? 'bg-amber-700 text-white'
                        : 'text-stone-600'
                    }`}
                  >
                    Cash Flagged
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('loyalty_free')}
                    className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
                      paymentMethod === 'loyalty_free'
                        ? 'bg-[#111614] text-white'
                        : 'text-stone-600'
                    }`}
                  >
                    Loyalty Free
                  </button>
                </div>
              </div>

              {paymentMethod === 'mpesa_stk' && (
                <div>
                  <label
                    htmlFor="pos-phone"
                    className="block text-xs font-medium text-stone-700 mb-1.5"
                  >
                    Customer M-Pesa Phone (Till {venue.mpesaTillNumber})
                  </label>
                  <input
                    id="pos-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0722 000 000"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-stone-300 rounded-lg"
                  />
                </div>
              )}

              {paymentMethod === 'cash_flagged' && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Cash sessions are separately flagged on the Owner Dashboard and included in the
                  nightly WhatsApp reconciliation audit.
                </p>
              )}

              <div className="flex items-center justify-between py-3 border-y border-stone-200">
                <span className="text-sm text-stone-600">Total Charge</span>
                <span className="font-mono text-2xl font-bold text-[#111614] tabular-nums">
                  KES {computedAmount.toLocaleString()}
                </span>
              </div>

              <button
                type="submit"
                disabled={stkBusy}
                className="w-full py-3 px-4 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {stkBusy
                  ? 'Confirming Payment...'
                  : paymentMethod === 'mpesa_stk'
                  ? `Send STK Push & Unlock Table ${selectedTable}`
                  : `Log Session & Unlock Table ${selectedTable}`}
              </button>

              {posNotice && (
                <p className="text-xs font-medium text-[#136F48] bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  {posNotice}
                </p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Section 2: Side-Sales Inventory, Geofenced Shift Clock-In & Maintenance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Side Inventory */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-xl font-semibold text-[#111614]">
              Side-Sales &amp; Stock Counter
            </h2>
            <p className="text-xs text-stone-500">
              Tracks sodas, water, snacks, and cue tips so zero stock goes missing.
            </p>
          </div>

          <div className="divide-y divide-stone-200">
            {inventory.map((item) => {
              const isLow = item.stockCount <= item.restockThreshold;
              return (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111614] truncate">{item.name}</p>
                    <p className="text-xs text-stone-500 tabular-nums">
                      KES {item.priceKes} · Stock:{' '}
                      <span className={isLow ? 'text-red-700 font-semibold' : 'text-stone-700'}>
                        {item.stockCount}
                      </span>{' '}
                      · Sold today: {item.soldToday}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={item.stockCount <= 0}
                      onClick={() => onSellInventory(item.id)}
                      className="px-3 py-1.5 bg-[#136F48] hover:bg-[#0E5A3A] disabled:opacity-40 text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Sell 1
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestockInventory(item.id)}
                      className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium rounded-lg cursor-pointer"
                    >
                      +12
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Geofenced Clock-In */}
        <div className="lg:col-span-3 bg-white border border-stone-200 rounded-2xl p-6">
          <h2 className="font-display text-xl font-semibold text-[#111614] mb-1">
            Geofenced Clock-In
          </h2>
          <p className="text-xs text-stone-500 mb-4">
            Verifies counter tablet GPS + selfie at opening.
          </p>

          <form onSubmit={handleClockIn} className="space-y-3 mb-5">
            <input
              type="text"
              aria-label="Attendant Name"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Attendant full name"
              className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
            />
            <div className="p-3 bg-[#F7F7F5] border border-stone-200 rounded-lg text-xs text-stone-600 space-y-1">
              <p className="flex items-center gap-1.5 font-medium text-[#111614]">
                <MapPin className="w-3.5 h-3.5 text-[#136F48]" />
                Kamuti-ini Stage (14m radius)
              </p>
              <p className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-stone-500" />
                {selfieTaken ? 'Selfie verification captured' : 'Front cam ready for check-in'}
              </p>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-3 bg-[#111614] hover:bg-stone-800 text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Capture Selfie &amp; Clock In
            </button>
          </form>

          <div className="space-y-2 border-t border-stone-200 pt-3">
            <p className="text-xs font-medium text-stone-500">Logged Shifts Today</p>
            {shifts.slice(0, 3).map((s) => (
              <div key={s.id} className="text-xs text-stone-700">
                <p className="font-medium text-[#111614]">
                  {s.staffName} · {s.clockInLabel}
                </p>
                <p className="text-stone-500">{s.selfieSummary}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance & Damage Photo Log */}
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-display text-xl font-semibold text-[#111614]">
              Maintenance Logs
            </h2>
            <Wrench className="w-4 h-4 text-stone-500" />
          </div>
          <p className="text-xs text-stone-500 mb-4">
            Flag torn felt, missing balls, or faulty pockets immediately.
          </p>

          <form onSubmit={handleMaintenanceSubmit} className="space-y-2.5 mb-5">
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Table number"
                value={maintTable}
                onChange={(e) => setMaintTable(Number(e.target.value))}
                className="px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    Table {t.tableNumber}
                  </option>
                ))}
              </select>
              <select
                aria-label="Issue type"
                value={maintIssue}
                onChange={(e) => setMaintIssue(e.target.value as MaintenanceIssueType)}
                className="px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
              >
                <option value="torn_felt">Torn Felt</option>
                <option value="missing_balls">Missing Balls</option>
                <option value="faulty_pocket">Faulty Pocket</option>
                <option value="cue_damage">Cue Damage</option>
                <option value="smart_relay">Smart Relay</option>
              </select>
            </div>
            <input
              type="text"
              value={maintNotes}
              onChange={(e) => setMaintNotes(e.target.value)}
              placeholder="Describe issue + photo note..."
              maxLength={300}
              className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2 px-3 bg-stone-100 hover:bg-stone-200 text-[#111614] text-xs font-medium rounded-lg cursor-pointer"
            >
              Snap Photo &amp; Log Repair
            </button>
          </form>

          <div className="divide-y divide-stone-200">
            {maintenance.slice(0, 4).map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#111614]">
                    Table {log.tableNumber} · {log.issueType.replace('_', ' ')}
                  </p>
                  <p className="text-stone-600">{log.notes}</p>
                </div>
                {log.status === 'open' ? (
                  <button
                    type="button"
                    onClick={() => onResolveMaintenance(log.id)}
                    className="text-[#136F48] font-medium shrink-0 cursor-pointer"
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="text-stone-400 shrink-0">Fixed</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
