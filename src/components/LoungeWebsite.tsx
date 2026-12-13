import { FormEvent, useState } from 'react';
import { Car, CheckCircle2, Clock, MapPin, ShieldCheck, Tv } from 'lucide-react';
import { getActivePromoWindow } from '../data/seedDefaults';
import { PoolTable, Reservation, VenueConfig } from '../types/lounge';
import { SafeImage } from './SafeImage';

interface LoungeWebsiteProps {
  venue: VenueConfig;
  tables: PoolTable[];
  openTablesCount: number;
  reservations: Reservation[];
  onCreateReservation: (input: {
    playerName: string;
    phone: string;
    tableNumber: number;
    slotLabel: string;
    groupSize: number;
    depositKes: number;
  }) => Promise<Reservation>;
  onOpenPlayerPortal: () => void;
}

const TIME_SLOTS = [
  'Today · 11:00 AM – 4:00 PM (UoN Off-Peak KES 40/game)',
  'Today · 5:00 PM – 7:00 PM (Beat-the-Traffic KES 250/hr)',
  'Tonight · 7:00 PM – 9:00 PM (Prime Match Slot)',
  'Friday · 7:00 PM – 10:00 PM (Group Evening)',
  'Saturday · 4:00 PM – 8:00 PM (Tournament Warmup)',
];

export function LoungeWebsite({
  venue,
  tables,
  openTablesCount,
  reservations,
  onCreateReservation,
  onOpenPlayerPortal,
}: LoungeWebsiteProps) {
  const promo = getActivePromoWindow();
  const [playerName, setPlayerName] = useState('');
  const [phone, setPhone] = useState('');
  const [tableNumber, setTableNumber] = useState<number>(2);
  const [slotLabel, setSlotLabel] = useState<string>(TIME_SLOTS[1]);
  const [groupSize, setGroupSize] = useState<number>(4);
  const [submitting, setSubmitting] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<Reservation | null>(null);
  const [formError, setFormError] = useState('');

  const handleReserve = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (playerName.trim().length < 2) {
      setFormError('Enter your name or group name (at least 2 characters).');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) {
      setFormError('Enter a valid Kenyan M-Pesa mobile number (e.g. 0722 123 456).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onCreateReservation({
        playerName,
        phone,
        tableNumber,
        slotLabel,
        groupSize,
        depositKes: 200,
      });
      setLatestReceipt(created);
      setPlayerName('');
      setPhone('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-16 pb-24 md:pb-16">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
            <div>
              <p className="text-xs font-medium text-stone-500 mb-3">
                Kamuti-ini Stage · Lower Kabete Road · Routes 118 & 103
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#111614] leading-[1.12] mb-4">
                Clean tables, fair games, and live table checks before you drive.
              </h1>
              <p className="text-base text-stone-600 leading-relaxed mb-6">
                Built for UoN Lower Kabete students, Westlands commuters beating evening traffic,
                and weekend tournament regulars from King&apos;eero and Wangige.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#reserve-table"
                  className="px-5 py-3 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Reserve a Table (KES 200 Deposit)
                </a>
                <button
                  type="button"
                  onClick={onOpenPlayerPortal}
                  className="px-4 py-3 bg-stone-100 hover:bg-stone-200 text-[#111614] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Join Live Queue
                </button>
              </div>
              <p className="text-xs text-stone-500">
                M-Pesa Till {venue.mpesaTillNumber} · CCTV monitored entrance · Open daily 10:00 AM – 11:30 PM
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-stone-200 min-h-[320px] lg:min-h-[420px]">
            <SafeImage
              src="/src/assets/images/hero_pool_lounge_1797177294516.jpg"
              alt="Kamuti-ini Cue Lounge interior showing slate pool tables under overhead spotlights"
              className="w-full h-full lg:h-full object-cover"
              fallbackLabel="Kamuti-ini Cue Lounge · 6 Match Slate Tables"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-6 sm:p-8">
              <p className="text-xs font-medium text-emerald-300 mb-1">
                Live Lounge Floor · Smart-Controlled Overhead Lighting
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold text-white">
                {openTablesCount} of {tables.length} Tables Available Right Now — Walk In or Reserve
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Live Status Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <p className="text-xs text-stone-500 mb-1">Live Table Counter</p>
            <p className="font-display text-2xl font-bold text-[#111614] tabular-nums">
              {openTablesCount} / {tables.length} Open
            </p>
            <p className="text-xs text-[#136F48] mt-1 font-medium">
              Synced live with counter POS
            </p>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <p className="text-xs text-stone-500 mb-1">Active Rate Window</p>
            <p className="font-display text-2xl font-bold text-[#111614] tabular-nums">
              KES {promo.perGameKes} / game
            </p>
            <p className="text-xs text-stone-600 mt-1">{promo.label}</p>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <p className="text-xs text-stone-500 mb-1">M-Pesa Till Number</p>
            <p className="font-mono text-2xl font-semibold text-[#111614] tabular-nums">
              {venue.mpesaTillNumber}
            </p>
            <p className="text-xs text-stone-600 mt-1">Instant STK Push · No cash hassle</p>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <p className="text-xs text-stone-500 mb-1">Stage Access & Parking</p>
            <p className="font-display text-2xl font-bold text-[#111614]">
              Routes 118 & 103
            </p>
            <p className="text-xs text-stone-600 mt-1">Secure gated parking right at stage</p>
          </div>
        </div>
      </section>

      {/* Live Floor + Online Table Reservation Split */}
      <section id="reserve-table" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Live 6-Table Floor View */}
          <div className="lg:col-span-7 bg-[#121A17] text-stone-100 rounded-2xl p-6 sm:p-8 border border-stone-800">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-medium text-emerald-400 mb-1">
                  Real-Time POS Table Feed
                </p>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Tables Open Right Now
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-stone-300">
                {openTablesCount} Open · {tables.length - openTablesCount} Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tables.map((table) => {
                const isOpen = table.status === 'open';
                const isOccupied = table.status === 'occupied';
                return (
                  <div
                    key={table.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      isOpen
                        ? 'bg-[#17261F] border-emerald-700/60'
                        : 'bg-[#19201D] border-stone-700/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-display font-semibold text-base text-white">
                        {table.label}
                      </span>
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          isOpen
                            ? 'text-emerald-300'
                            : isOccupied
                            ? 'text-amber-300'
                            : 'text-red-300'
                        }`}
                      >
                        {isOpen ? 'Available' : isOccupied ? 'In Play' : 'Maintenance'}
                      </span>
                    </div>

                    {/* Visual Pool Felt Mini Representation */}
                    <div className="h-14 rounded-lg bg-[#136F48]/40 border border-emerald-500/30 flex items-center justify-between px-4 mb-3">
                      <span className="text-xs font-mono text-stone-300">
                        Relay {table.lightRelayOn ? 'ON' : 'OFF'}
                      </span>
                      <span className="text-xs text-stone-200 tabular-nums">
                        {table.billingMode === 'none'
                          ? 'Ready for break'
                          : table.billingMode === 'hourly'
                          ? 'Hourly Session'
                          : 'Per-Game Paid'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-stone-400">
                      <span>Switch {table.switchHardwareId}</span>
                      {isOpen ? (
                        <button
                          type="button"
                          onClick={() => setTableNumber(table.tableNumber)}
                          className="text-emerald-300 hover:text-emerald-200 font-medium cursor-pointer"
                        >
                          Select for Booking
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenPlayerPortal}
                          className="text-stone-300 hover:text-white cursor-pointer"
                        >
                          Join Waitlist
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Group & Commuter Reservation Form */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
            <p className="text-xs font-medium text-stone-500 mb-1">
              Group Bookings & Commuter Hold
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#111614] mb-2">
              Book a Table via M-Pesa
            </h2>
            <p className="text-sm text-stone-600 mb-6">
              Lock in your table before leaving Westlands or UoN Lower Kabete. A KES 200 M-Pesa
              deposit holds your bay and deducts directly from your games.
            </p>

            <form onSubmit={handleReserve} className="space-y-4">
              <div>
                <label htmlFor="res-name" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Player or Group Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Brian & UoN Crew"
                  maxLength={60}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="res-phone" className="block text-xs font-medium text-stone-700 mb-1.5">
                    M-Pesa Phone Number
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0722 000 000"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                  />
                </div>
                <div>
                  <label htmlFor="res-table" className="block text-xs font-medium text-stone-700 mb-1.5">
                    Preferred Table
                  </label>
                  <select
                    id="res-table"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.tableNumber}>
                        {t.label} ({t.status === 'open' ? 'Open now' : 'Scheduled'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="res-slot" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Time Slot & Tariff
                </label>
                <select
                  id="res-slot"
                  value={slotLabel}
                  onChange={(e) => setSlotLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="res-group" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Group Size
                </label>
                <input
                  id="res-group"
                  type="number"
                  min={1}
                  max={16}
                  value={groupSize}
                  onChange={(e) => setGroupSize(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 bg-[#136F48] hover:bg-[#0E5A3A] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Sending STK Push...'
                  : 'Send M-Pesa STK Deposit (KES 200)'}
              </button>
            </form>

            {latestReceipt && (
              <div className="mt-5 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="flex items-center gap-2 text-emerald-900 font-medium text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4 text-[#136F48]" />
                  <span>Reservation Confirmed · Ref {latestReceipt.mpesaRef}</span>
                </div>
                <p className="text-xs text-emerald-800">
                  Table {latestReceipt.tableNumber} held for {latestReceipt.playerName} ({latestReceipt.slotLabel}).
                </p>
              </div>
            )}

            {reservations.length > 0 && (
              <div className="mt-6 pt-5 border-t border-stone-200">
                <p className="text-xs font-medium text-stone-500 mb-2">
                  Upcoming Confirmed Holds
                </p>
                <ul className="space-y-2">
                  {reservations.slice(0, 3).map((res) => (
                    <li
                      key={res.id}
                      className="flex items-center justify-between text-xs text-stone-700"
                    >
                      <span className="truncate pr-2">
                        Table {res.tableNumber} · {res.playerName}
                      </span>
                      <span className="font-mono text-stone-500 shrink-0 tabular-nums">
                        {res.mpesaRef}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Vibe Showcase & Amenities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-medium text-stone-500 mb-1">
            Clean, Well-Lit & Respectable Hangout
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111614]">
            Built like a modern cue lounge, not a backroom.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-6 bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src="/src/assets/images/vibe_tournament_night_1797177295764.jpg"
                alt="Players enjoying Premier League football screening and 8-ball pool"
                fallbackLabel="Premier League Nights & Weekend Knockouts"
              />
            </div>
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-[#111614] mb-2">
                01. Premier League Screens & Weekend Knockouts
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Catch live weekend football on a 43&quot; lounge wall screen while competing in
                KES 300 weekend knockout brackets with live score updates.
              </p>
            </div>
          </div>

          <div className="md:col-span-3 bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src="/src/assets/images/vibe_cues_hardware_1797177295061.jpg"
                alt="Straight maple cues and racked pool balls on clean green baize"
                fallbackLabel="Straight Cues & Leveled Slate"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111614] mb-1.5">
                  02. Straight Cues & True Felt
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Daily brush maintenance, fresh chalk, straight maple cues, and bright dedicated
                  table spotlights.
                </p>
              </div>
              <p className="text-xs text-stone-500 mt-4">Faults logged instantly at counter</p>
            </div>
          </div>

          <div className="md:col-span-3 bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src="/src/assets/images/vibe_lounge_refreshments_1797177294826.jpg"
                alt="Chilled sodas, bottled water, snacks and counter tablet POS"
                fallbackLabel="Cold Drinks & Counter Refreshments"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111614] mb-1.5">
                  03. Cold Drinks & Fast Counter
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Chilled sodas (KES 70), bottled water (KES 50), and roasted snacks served right
                  while you wait for your turn on the board.
                </p>
              </div>
              <p className="text-xs text-stone-500 mt-4">Pay directly via M-Pesa Till</p>
            </div>
          </div>
        </div>
      </section>

      {/* Hyper-Local SEO & Directions Guide */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-stone-500 mb-1">
              Directions & Commuter Guide
            </p>
            <h2 className="font-display text-2xl font-bold text-[#111614] mb-3">
              Right at Kamuti-ini Stage, Lower Kabete Road
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed mb-4">
              Easy drop-off and pick-up along the King&apos;eero – Wangige – Lower Kabete –
              Westlands corridor. Designed to be safe, brightly lit, and welcoming for solo
              players, ladies, corporate teams, and campus groups.
            </p>
            <p className="text-xs text-stone-500">
              Coordinates: Lower Kabete Rd · 4 mins from UoN Lower Kabete Campus · 12 mins from Westlands
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-[#F7F7F5] rounded-xl border border-stone-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111614] mb-1.5">
                <MapPin className="w-4 h-4 text-[#136F48]" />
                <span>Matatu Routes 118 & 103</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Alight directly at Kamuti-ini Stage on Lower Kabete Rd. Entrance is 15 metres from
                the stage shelter under bright street-facing lights.
              </p>
            </div>

            <div className="p-4 bg-[#F7F7F5] rounded-xl border border-stone-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111614] mb-1.5">
                <Car className="w-4 h-4 text-[#136F48]" />
                <span>Secure Gated Parking</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Dedicated paved parking bays inside the compound for drivers heading to or from
                Nairobi CBD, Westlands, or Kikuyu.
              </p>
            </div>

            <div className="p-4 bg-[#F7F7F5] rounded-xl border border-stone-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111614] mb-1.5">
                <ShieldCheck className="w-4 h-4 text-[#136F48]" />
                <span>CCTV & Respectable Crowd</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                24/7 HD CCTV coverage at the entrance, counter, and every table bay. Strict no-loitering
                policy enforced by counter attendants.
              </p>
            </div>

            <div className="p-4 bg-[#F7F7F5] rounded-xl border border-stone-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#111614] mb-1.5">
                <Clock className="w-4 h-4 text-[#136F48]" />
                <span>Off-Peak & Traffic Passes</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                11 AM – 4 PM student discount (KES 40/game) and 5 PM – 7 PM Westlands commuter
                hourly pass (KES 250/hr) with free Wi-Fi and <Tv className="inline w-3.5 h-3.5" /> live matches.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
