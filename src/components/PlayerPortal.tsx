import { FormEvent, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Maximize2, Minimize2, Trophy } from 'lucide-react';
import { getActivePromoWindow } from '../data/seedDefaults';
import {
  LeaderboardEntry,
  LoyaltyWallet,
  PoolTable,
  QueueEntry,
  TournamentMatch,
} from '../types/lounge';

interface PlayerPortalProps {
  tables: PoolTable[];
  queue: QueueEntry[];
  tournament: TournamentMatch[];
  leaderboard: LeaderboardEntry[];
  loyaltyWallets: LoyaltyWallet[];
  onJoinQueue: (input: {
    playerAlias: string;
    tablePreference: number;
    notifyChannel: 'whatsapp' | 'sms';
  }) => Promise<QueueEntry | null>;
  onUpdateQueueStatus: (queueId: string, status: QueueEntry['status']) => Promise<void>;
  onAdvanceMatch: (matchId: string, side: 'A' | 'B') => Promise<void>;
  onJoinTournament: (playerName: string) => Promise<string | null>;
  onStampLoyalty: (playerName: string, phone: string) => Promise<LoyaltyWallet>;
  onRedeemFreeGame: (walletId: string) => Promise<void>;
}

export function PlayerPortal({
  tables,
  queue,
  tournament,
  leaderboard,
  loyaltyWallets,
  onJoinQueue,
  onUpdateQueueStatus,
  onAdvanceMatch,
  onJoinTournament,
  onStampLoyalty,
  onRedeemFreeGame,
}: PlayerPortalProps) {
  const [wallTvMode, setWallTvMode] = useState(false);
  const [qrTableNum, setQrTableNum] = useState<number>(1);
  const [alias, setAlias] = useState('');
  const [tablePref, setTablePref] = useState<number>(0);
  const [notifyChannel, setNotifyChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [queueMessage, setQueueMessage] = useState('');

  const [tournName, setTournName] = useState('');
  const [tournPhone, setTournPhone] = useState('');
  const [tournReceipt, setTournReceipt] = useState('');

  const [loyaltyName, setLoyaltyName] = useState('Kamuti-ini Regular');
  const [loyaltyPhone, setLoyaltyPhone] = useState('07224190');

  const promo = getActivePromoWindow();
  const activeQueue = queue.filter((q) => q.status === 'waiting' || q.status === 'called');
  const activeWallet = loyaltyWallets[0];

  const qrUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?portal=player&table=${qrTableNum}`
      : `https://kamutiini-cue.web.app/?portal=player&table=${qrTableNum}`;

  const handleQueueSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (alias.trim().length < 2) {
      setQueueMessage('Enter your name or nickname (at least 2 characters).');
      return;
    }
    await onJoinQueue({
      playerAlias: alias,
      tablePreference: tablePref,
      notifyChannel,
    });
    setQueueMessage(
      `Added to Next Up board. ${notifyChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} alert armed.`
    );
    setAlias('');
  };

  const handleTournamentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (tournName.trim().length < 2 || tournPhone.replace(/\D/g, '').length < 9) return;
    const receipt = await onJoinTournament(tournName);
    if (receipt) {
      setTournReceipt(receipt);
      setTournName('');
      setTournPhone('');
    }
  };

  if (wallTvMode) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#0E1412] text-stone-100 p-6 sm:p-8 pb-24">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-800 mb-8">
            <div>
              <p className="text-xs font-medium text-emerald-400 mb-1">
                43&quot; Wall Display · Browser TV View
              </p>
              <h1 className="font-display text-3xl font-bold text-white">
                Kamuti-ini Cue Lounge — Next Up &amp; Bracket Board
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setWallTvMode(false)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-stone-800 hover:bg-stone-700 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Exit Wall TV View</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Table & Waitlist */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#151F1B] border border-stone-800 rounded-2xl p-6">
                <h2 className="font-display text-xl font-semibold text-white mb-4">
                  Next Up Queue ({activeQueue.length})
                </h2>
                {activeQueue.length === 0 ? (
                  <p className="text-sm text-stone-400">
                    Queue is clear — walk right up to an open table.
                  </p>
                ) : (
                  <ol className="space-y-3">
                    {activeQueue.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between py-3 px-4 rounded-xl bg-[#1A2722] border border-stone-700/60"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                            #{idx + 1}
                          </span>
                          <div>
                            <p className="font-medium text-white">{item.playerAlias}</p>
                            <p className="text-xs text-stone-400">
                              {item.tablePreference === 0
                                ? 'Any open table'
                                : `Table ${item.tablePreference}`}{' '}
                              · {item.notifyChannel.toUpperCase()} ping
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            item.status === 'called' ? 'text-amber-300' : 'text-emerald-300'
                          }`}
                        >
                          {item.status === 'called' ? 'Turn Ready' : 'Waiting'}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="bg-[#151F1B] border border-stone-800 rounded-2xl p-6 flex items-center gap-5">
                <div className="bg-white p-2.5 rounded-xl shrink-0">
                  <QRCodeSVG value={qrUrl} size={96} />
                </div>
                <div>
                  <p className="font-display text-lg font-semibold text-white mb-1">
                    Scan to Join Queue
                  </p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    No app download needed. Scan with your phone camera to reserve a spot and
                    get pinged on WhatsApp when your table light turns on.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Live Bracket & Top Leaderboard */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-[#151F1B] border border-stone-800 rounded-2xl p-6">
                <h2 className="font-display text-xl font-semibold text-white mb-4">
                  Weekend Knockout Bracket (KES 300 Entry)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {tournament.map((m) => (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl bg-[#1A2722] border border-stone-700/60"
                    >
                      <div className="flex items-center justify-between text-xs text-stone-400 mb-2">
                        <span>{m.roundName}</span>
                        <span className={m.status === 'live' ? 'text-amber-300 font-medium' : ''}>
                          {m.status === 'live'
                            ? 'Live Match'
                            : m.status === 'finished'
                            ? 'Final'
                            : 'Scheduled'}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-sm">
                        <div className="flex justify-between">
                          <span className="truncate pr-2">{m.playerA}</span>
                          <span className="font-mono font-semibold tabular-nums">{m.scoreA}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="truncate pr-2">{m.playerB}</span>
                          <span className="font-mono font-semibold tabular-nums">{m.scoreB}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#151F1B] border border-stone-800 rounded-2xl p-6">
                <h2 className="font-display text-xl font-semibold text-white mb-3">
                  King of Kamuti-ini Top 5
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {leaderboard.slice(0, 4).map((player, idx) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#1A2722]"
                    >
                      <span className="text-sm text-white truncate">
                        <span className="font-mono text-emerald-400 mr-2 tabular-nums">
                          #{idx + 1}
                        </span>
                        {player.playerName}
                      </span>
                      <span className="font-mono text-xs text-stone-300 tabular-nums shrink-0">
                        {player.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-12">
      {/* Header Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">
            QR Web-App · Zero App Download Required
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111614]">
            Player Queue, Brackets &amp; Commuter Wallet
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setWallTvMode(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#121A17] hover:bg-stone-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Open Wall TV Board</span>
        </button>
      </div>

      {/* Row 1: QR Table Join + Digital Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Digital Queue Form + QR Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#111614] mb-1">
              Put Your Name on the Waitlist
            </h2>
            <p className="text-sm text-stone-600 mb-5">
              Prevent arguments over who is next. Get a WhatsApp or SMS ping when your table
              opens.
            </p>

            <form onSubmit={handleQueueSubmit} className="space-y-4">
              <div>
                <label htmlFor="q-alias" className="block text-xs font-medium text-stone-700 mb-1.5">
                  Your Name or Nickname
                </label>
                <input
                  id="q-alias"
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="e.g. Sammy (King'eero)"
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="q-table" className="block text-xs font-medium text-stone-700 mb-1.5">
                    Table Preference
                  </label>
                  <select
                    id="q-table"
                    value={tablePref}
                    onChange={(e) => setTablePref(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#136F48]"
                  >
                    <option value={0}>Any Open Table</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.tableNumber}>
                        Table {t.tableNumber}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Alert Channel
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setNotifyChannel('whatsapp')}
                      className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        notifyChannel === 'whatsapp'
                          ? 'bg-white text-[#111614] shadow-xs'
                          : 'text-stone-600'
                      }`}
                    >
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifyChannel('sms')}
                      className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        notifyChannel === 'sms'
                          ? 'bg-white text-[#111614] shadow-xs'
                          : 'text-stone-600'
                      }`}
                    >
                      SMS
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Join Next Up Board
              </button>

              {queueMessage && (
                <p className="text-xs font-medium text-[#136F48]">{queueMessage}</p>
              )}
            </form>
          </div>

          {/* Real Scannable QR Code Card */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 flex items-center gap-5">
            <div className="p-2.5 bg-white border border-stone-200 rounded-xl shrink-0">
              <QRCodeSVG value={qrUrl} size={96} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-stone-500 mb-1">Wall &amp; Table QR Sticker</p>
              <h3 className="font-display text-base font-semibold text-[#111614] mb-2">
                Table {qrTableNum} Instant Portal
              </h3>
              <select
                aria-label="Select table for QR code"
                value={qrTableNum}
                onChange={(e) => setQrTableNum(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    QR for Table {t.tableNumber} ({t.switchHardwareId})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Live Next Up Board */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111614]">
                Live &quot;Next Up&quot; Board
              </h2>
              <p className="text-xs text-stone-500">
                {activeQueue.length} waiting · Grab a cold drink at the counter while in queue
              </p>
            </div>
            <span className="text-xs font-mono text-[#136F48] tabular-nums">
              {tables.filter((t) => t.status === 'open').length} open now
            </span>
          </div>

          {activeQueue.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-stone-300 rounded-xl">
              <p className="text-sm font-medium text-stone-700 mb-1">No waitlist right now</p>
              <p className="text-xs text-stone-500">
                Add your name on the left or walk straight onto an open table.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-200">
              {activeQueue.map((entry, index) => (
                <div
                  key={entry.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono text-sm font-semibold text-[#136F48] tabular-nums w-6">
                      0{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111614] truncate">
                        {entry.playerAlias}
                      </p>
                      <p className="text-xs text-stone-500">
                        {entry.tablePreference === 0
                          ? 'Any Table'
                          : `Table ${entry.tablePreference}`}{' '}
                        · {entry.notifyChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} ·{' '}
                        {entry.createdLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {entry.status === 'waiting' && (
                      <button
                        type="button"
                        onClick={() => onUpdateQueueStatus(entry.id, 'called')}
                        className="px-3 py-1.5 text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 rounded-lg cursor-pointer"
                      >
                        Ping Next
                      </button>
                    )}
                    {entry.status === 'called' && (
                      <span className="text-xs font-medium text-amber-700 mr-1">
                        Pinged · Turn Ready
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateQueueStatus(entry.id, 'seated')}
                      className="px-3 py-1.5 text-xs font-medium bg-stone-100 hover:bg-stone-200 text-[#111614] rounded-lg cursor-pointer"
                    >
                      Seated
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateQueueStatus(entry.id, 'cancelled')}
                      className="px-2.5 py-1.5 text-xs text-stone-500 hover:text-red-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Tournaments + King of Kamuti-ini Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Knockout Bracket */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-medium text-stone-500 mb-1">
                Weekend Knockout Bracket · Race to 3 Frames
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#111614]">
                Saturday Kamuti-ini Open
              </h2>
            </div>
            <span className="text-xs font-mono text-stone-600 tabular-nums">
              Entry KES 300 · Winner Pot KES 2,000
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {tournament.map((match) => (
              <div
                key={match.id}
                className="p-4 bg-[#F7F7F5] border border-stone-200 rounded-xl flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500 mb-3">
                    <span className="font-medium text-stone-700">
                      {match.roundName} #{match.matchOrder}
                    </span>
                    <span
                      className={
                        match.status === 'live'
                          ? 'text-amber-700 font-medium'
                          : match.status === 'finished'
                          ? 'text-[#136F48] font-medium'
                          : 'text-stone-500'
                      }
                    >
                      {match.status === 'live'
                        ? 'Live on Table 6'
                        : match.status === 'finished'
                        ? 'Completed'
                        : 'Upcoming'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          match.winner === match.playerA
                            ? 'font-semibold text-[#136F48]'
                            : 'text-[#111614]'
                        }`}
                      >
                        {match.playerA}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {match.scoreA}
                        </span>
                        {match.status !== 'finished' && (
                          <button
                            type="button"
                            onClick={() => onAdvanceMatch(match.id, 'A')}
                            className="px-2 py-0.5 text-xs bg-white border border-stone-300 hover:border-[#136F48] rounded cursor-pointer"
                          >
                            +1
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          match.winner === match.playerB
                            ? 'font-semibold text-[#136F48]'
                            : 'text-[#111614]'
                        }`}
                      >
                        {match.playerB}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {match.scoreB}
                        </span>
                        {match.status !== 'finished' && (
                          <button
                            type="button"
                            onClick={() => onAdvanceMatch(match.id, 'B')}
                            className="px-2 py-0.5 text-xs bg-white border border-stone-300 hover:border-[#136F48] rounded cursor-pointer"
                          >
                            +1
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {match.winner && (
                  <p className="mt-3 pt-2 border-t border-stone-200 text-xs text-[#136F48] font-medium">
                    Winner: {match.winner}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* M-Pesa Tournament Registration */}
          <form
            onSubmit={handleTournamentSubmit}
            className="pt-5 border-t border-stone-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
          >
            <div className="flex-1">
              <label htmlFor="t-name" className="block text-xs font-medium text-stone-700 mb-1">
                Enter Open Bracket Slot (KES 300 M-Pesa)
              </label>
              <input
                id="t-name"
                type="text"
                value={tournName}
                onChange={(e) => setTournName(e.target.value)}
                placeholder="Player name (e.g. Kelvin N.)"
                maxLength={50}
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
              />
            </div>
            <div className="w-full sm:w-44">
              <label htmlFor="t-phone" className="block text-xs font-medium text-stone-700 mb-1">
                M-Pesa Number
              </label>
              <input
                id="t-phone"
                type="tel"
                value={tournPhone}
                onChange={(e) => setTournPhone(e.target.value)}
                placeholder="0722..."
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pay &amp; Register
            </button>
          </form>
          {tournReceipt && (
            <p className="mt-2 text-xs font-medium text-[#136F48]">
              Bracket slot confirmed via M-Pesa Ref {tournReceipt}.
            </p>
          )}
        </div>

        {/* King of Kamuti-ini Leaderboard */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-xs font-medium text-stone-500 mb-1">Monthly Rankings</p>
              <h2 className="font-display text-2xl font-semibold text-[#111614]">
                King of Kamuti-ini
              </h2>
            </div>
            <Trophy className="w-5 h-5 text-amber-600 shrink-0" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-xs text-stone-500">
                  <th className="py-2 pr-2 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Player</th>
                  <th className="py-2 px-2 font-medium text-right">W/G</th>
                  <th className="py-2 pl-2 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {leaderboard.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-2 font-mono text-xs font-semibold text-stone-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#111614]">{row.playerName}</p>
                      <p className="text-xs text-stone-500">{row.neighborhood}</p>
                    </td>
                    <td className="py-3 px-2 font-mono text-xs text-stone-600 text-right tabular-nums">
                      {row.wins}/{row.gamesPlayed}
                    </td>
                    <td className="py-3 pl-2 font-mono font-semibold text-[#111614] text-right tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 3: Off-Peak & Commuter Loyalty Wallet */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#136F48] mb-1">
            Play 10 Games, Get 1 Free · Beat-the-Traffic Passes
          </p>
          <h2 className="font-display text-2xl font-bold text-[#111614] mb-2">
            Commuter &amp; Student Loyalty Wallet
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed mb-4">
            Every game paid via your M-Pesa number automatically stamps your card. Current promo:{' '}
            <span className="font-medium text-[#111614]">{promo.label}</span> (KES{' '}
            {promo.perGameKes}/game or KES {promo.hourlyKes}/hr).
          </p>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-[#F7F7F5] rounded-lg border border-stone-200">
              <p className="font-semibold text-[#111614]">11:00 AM – 4:00 PM</p>
              <p className="text-stone-600 mt-0.5">UoN Kabete Student Rate · KES 40/game</p>
            </div>
            <div className="p-3 bg-[#F7F7F5] rounded-lg border border-stone-200">
              <p className="font-semibold text-[#111614]">5:00 PM – 7:00 PM</p>
              <p className="text-stone-600 mt-0.5">Westlands Traffic Pass · KES 250/hr</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#F7F7F5] border border-stone-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <p className="text-xs text-stone-500">
                Wallet · Phone ending {activeWallet?.phoneLast4 ?? '4190'}
              </p>
              <h3 className="font-display text-lg font-semibold text-[#111614]">
                {activeWallet?.playerName ?? 'Kamuti-ini Regular'}
              </h3>
            </div>
            <div className="text-right">
              <p className="font-mono text-xl font-bold text-[#136F48] tabular-nums">
                {(activeWallet?.gamesPaidCount ?? 8) % 10} / 10
              </p>
              <p className="text-xs text-stone-500">
                {activeWallet?.freeGamesAvailable ?? 1} free game(s) ready
              </p>
            </div>
          </div>

          {/* 10-Stamp Visual Grid */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 mb-5">
            {Array.from({ length: 10 }).map((_, idx) => {
              const filled = idx < ((activeWallet?.gamesPaidCount ?? 8) % 10);
              return (
                <div
                  key={idx}
                  className={`h-10 rounded-lg flex items-center justify-center font-mono text-xs font-semibold tabular-nums border ${
                    filled
                      ? 'bg-[#136F48] text-white border-[#136F48]'
                      : 'bg-white text-stone-400 border-stone-300'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              aria-label="Loyalty player name"
              value={loyaltyName}
              onChange={(e) => setLoyaltyName(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg w-40"
              placeholder="Player name"
            />
            <input
              type="tel"
              aria-label="Loyalty phone number"
              value={loyaltyPhone}
              onChange={(e) => setLoyaltyPhone(e.target.value)}
              className="px-3 py-2 text-xs font-mono bg-white border border-stone-300 rounded-lg w-32"
              placeholder="0722..."
            />
            <button
              type="button"
              onClick={() => onStampLoyalty(loyaltyName, loyaltyPhone)}
              className="px-4 py-2 bg-[#111614] hover:bg-stone-800 text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Log Paid Game (+1 Stamp)
            </button>
            {activeWallet && activeWallet.freeGamesAvailable > 0 && (
              <button
                type="button"
                onClick={() => onRedeemFreeGame(activeWallet.id)}
                className="px-4 py-2 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Redeem 1 Free Game
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
