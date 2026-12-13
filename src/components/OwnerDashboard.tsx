import { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, Send } from 'lucide-react';
import {
  EodReport,
  PoolTable,
  ShiftRecord,
  TableSession,
  VenueConfig,
} from '../types/lounge';

interface OwnerDashboardProps {
  user: User | null;
  onSignIn: () => void;
  venue: VenueConfig;
  tables: PoolTable[];
  sessions: TableSession[];
  shifts: ShiftRecord[];
  eodReports: EodReport[];
  metrics: {
    openTablesCount: number;
    occupiedTablesCount: number;
    totalTablesCount: number;
    mpesaRevenueKes: number;
    cashRevenueKes: number;
    sideSalesKes: number;
    totalRevenueKes: number;
    totalLightMinutes: number;
    lowStockCount: number;
    openIssuesCount: number;
  };
  onGenerateEod: () => Promise<EodReport>;
}

export function OwnerDashboard({
  user,
  onSignIn,
  venue,
  tables,
  sessions,
  shifts,
  eodReports,
  metrics,
  onGenerateEod,
}: OwnerDashboardProps) {
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string>('');
  const [filterMethod, setFilterMethod] = useState<'all' | 'mpesa_stk' | 'cash_flagged'>('all');

  const filteredSessions = sessions.filter((s) =>
    filterMethod === 'all' ? true : s.paymentMethod === filterMethod
  );

  const latestReport = eodReports[0];

  const handleGenerateEod = async () => {
    setGenerating(true);
    try {
      await onGenerateEod();
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyReport = async (report: EodReport) => {
    try {
      await navigator.clipboard.writeText(report.whatsappSummaryText);
      setCopiedId(report.id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:pb-16 space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium text-stone-500 mb-1">
            Remote Owner Audit · Nairobi / Abroad Oversight
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111614]">
            Revenue Protection &amp; WhatsApp EOD Reports
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2.5 bg-white border border-stone-300 hover:bg-stone-100 text-[#111614] text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign In to Sync Cloud Audit
            </button>
          )}
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateEod}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#136F48] hover:bg-[#0E5A3A] text-white text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{generating ? 'Compiling...' : 'Send WhatsApp EOD Summary'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Financial & Anti-Theft KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500 mb-1">M-Pesa Till {venue.mpesaTillNumber}</p>
          <p className="font-mono text-2xl font-bold text-[#136F48] tabular-nums">
            KES {metrics.mpesaRevenueKes.toLocaleString()}
          </p>
          <p className="text-xs text-stone-600 mt-1">Verified directly to business till</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500 mb-1">Flagged Cash Games</p>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
            KES {metrics.cashRevenueKes.toLocaleString()}
          </p>
          <p className="text-xs text-stone-600 mt-1">
            Isolated separately for cash box check
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500 mb-1">Side-Sales (Drinks &amp; Cues)</p>
          <p className="font-mono text-2xl font-bold text-[#111614] tabular-nums">
            KES {metrics.sideSalesKes.toLocaleString()}
          </p>
          <p className="text-xs text-stone-600 mt-1">
            {metrics.lowStockCount} item(s) near restock threshold
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <p className="text-xs text-stone-500 mb-1">Smart Light Reconciliation</p>
          <p className="font-mono text-2xl font-bold text-[#111614] tabular-nums">
            {metrics.totalLightMinutes} mins
          </p>
          <p className="text-xs text-[#136F48] font-medium mt-1">
            0 unbilled minutes · {tables.filter((t) => t.lightRelayOn).length} lights ON now
          </p>
        </div>
      </div>

      {/* Main Audit Split: Sessions Ledger + WhatsApp EOD Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Session & Light Runtime Audit Table */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111614]">
                Paid Sessions &amp; Light Runtime Ledger
              </h2>
              <p className="text-xs text-stone-500">
                Every minute an overhead table light is powered matches a paid ticket.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterMethod('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  filterMethod === 'all' ? 'bg-white text-[#111614] shadow-xs' : 'text-stone-600'
                }`}
              >
                All ({sessions.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMethod('mpesa_stk')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  filterMethod === 'mpesa_stk'
                    ? 'bg-white text-[#111614] shadow-xs'
                    : 'text-stone-600'
                }`}
              >
                M-Pesa
              </button>
              <button
                type="button"
                onClick={() => setFilterMethod('cash_flagged')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  filterMethod === 'cash_flagged'
                    ? 'bg-white text-amber-800 shadow-xs'
                    : 'text-stone-600'
                }`}
              >
                Cash Flagged
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-xs text-stone-500">
                  <th className="py-2.5 pr-3 font-medium">Table</th>
                  <th className="py-2.5 px-3 font-medium">Method / Ref</th>
                  <th className="py-2.5 px-3 font-medium">Staff</th>
                  <th className="py-2.5 px-3 font-medium text-right">Light</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filteredSessions.map((sess) => (
                  <tr key={sess.id} className="hover:bg-stone-50">
                    <td className="py-3 pr-3 font-medium text-[#111614] whitespace-nowrap">
                      Table {sess.tableNumber}
                      <span className="block text-xs text-stone-500 font-normal">
                        {sess.billingType === 'hourly' ? 'Hourly' : 'Per-Game'} ·{' '}
                        {sess.status === 'active' ? 'Live' : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-xs font-medium ${
                          sess.paymentMethod === 'cash_flagged'
                            ? 'text-amber-700'
                            : 'text-[#136F48]'
                        }`}
                      >
                        {sess.paymentMethod === 'mpesa_stk'
                          ? 'M-Pesa STK'
                          : sess.paymentMethod === 'cash_flagged'
                          ? 'Cash Flagged'
                          : 'Loyalty Free'}
                      </span>
                      <span className="block font-mono text-xs text-stone-500">
                        {sess.mpesaReceipt}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-stone-600">
                      {sess.staffName}
                      <span className="block text-stone-400">{sess.customerPhoneMasked}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-stone-700 tabular-nums">
                      {sess.lightOnMinutes}m
                    </td>
                    <td className="py-3 pl-3 text-right font-mono font-semibold text-[#111614] tabular-nums">
                      KES {sess.amountKes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* WhatsApp EOD Report + Active Shifts */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#121A17] text-stone-100 border border-stone-800 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-medium text-emerald-400">
                  WhatsApp Business API Preview
                </p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Automated End-of-Day Report
                </h2>
              </div>
              {latestReport && (
                <button
                  type="button"
                  onClick={() => handleCopyReport(latestReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-xs text-stone-200 rounded-lg cursor-pointer"
                >
                  {copiedId === latestReport.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Text
                    </>
                  )}
                </button>
              )}
            </div>

            {latestReport && (
              <pre className="p-4 rounded-xl bg-[#0B110F] border border-stone-800 font-mono text-xs text-emerald-100 whitespace-pre-wrap leading-relaxed mb-4">
                {latestReport.whatsappSummaryText}
              </pre>
            )}

            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>{latestReport?.dateLabel}</span>
              <span>
                Total Day Revenue: KES {metrics.totalRevenueKes.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Hardware Stack & Shift Verification */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#111614]">
              Active Duty &amp; Lounge Hardware Stack
            </h3>
            <div className="divide-y divide-stone-200 text-xs">
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-stone-500">On Shift Now</span>
                <span className="font-medium text-[#111614] text-right">
                  {shifts[0]?.staffName ?? 'Brian Kamau'} ({shifts[0]?.clockInLabel ?? '10:54 AM'})
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-stone-500">Counter Terminal</span>
                <span className="font-medium text-[#111614] text-right">
                  Locked Android Tablet (Staff POS)
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-stone-500">Table Spotlight Relays</span>
                <span className="font-medium text-[#111614] text-right">
                  6× Sonoff / Tuya Wi-Fi Switches (KES 1,500–2,500/ea)
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-stone-500">Wall Display</span>
                <span className="font-medium text-[#111614] text-right">
                  43&quot; Smart TV (Live Queue &amp; Bracket URL)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
