import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoungeWebsite } from './components/LoungeWebsite';
import { OwnerDashboard } from './components/OwnerDashboard';
import { PlayerPortal } from './components/PlayerPortal';
import { StaffPos } from './components/StaffPos';
import { TopBar } from './components/TopBar';
import { useLoungeStore } from './hooks/useLoungeStore';
import { AppSection } from './types/lounge';

function LoungeAppShell() {
  const [activeSection, setActiveSection] = useState<AppSection>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const portal = params.get('portal');
      if (portal === 'player') return 'player';
      if (portal === 'pos') return 'pos';
      if (portal === 'owner') return 'owner';
    }
    return 'lounge';
  });

  const store = useLoungeStore();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSection]);

  const handleQuickReserve = () => {
    setActiveSection('lounge');
    setTimeout(() => {
      document.getElementById('reserve-table')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#111614]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        user={store.user}
        authLoading={store.authLoading}
        onSignIn={store.signInWithGoogle}
        onSignOut={store.signOutUser}
        onQuickReserve={handleQuickReserve}
      />

      {store.syncNotice && (
        <div className="bg-emerald-950 text-emerald-100 text-xs px-4 py-2 text-center">
          {store.syncNotice}
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'lounge' && (
          <LoungeWebsite
            venue={store.venue}
            tables={store.tables}
            openTablesCount={store.metrics.openTablesCount}
            reservations={store.reservations}
            onCreateReservation={store.createReservation}
            onOpenPlayerPortal={() => setActiveSection('player')}
          />
        )}

        {activeSection === 'player' && (
          <PlayerPortal
            tables={store.tables}
            queue={store.queue}
            tournament={store.tournament}
            leaderboard={store.leaderboard}
            loyaltyWallets={store.loyaltyWallets}
            onJoinQueue={store.joinDigitalQueue}
            onUpdateQueueStatus={store.updateQueueStatus}
            onAdvanceMatch={store.advanceTournamentMatch}
            onJoinTournament={store.joinTournamentSlot}
            onStampLoyalty={store.stampLoyaltyCard}
            onRedeemFreeGame={store.redeemFreeLoyaltyGame}
          />
        )}

        {activeSection === 'pos' && (
          <StaffPos
            user={store.user}
            cloudSynced={store.cloudSynced}
            onSignIn={store.signInWithGoogle}
            venue={store.venue}
            tables={store.tables}
            shifts={store.shifts}
            inventory={store.inventory}
            maintenance={store.maintenance}
            onStartSession={store.startPaidSession}
            onEndSession={store.endTableSession}
            onSellInventory={store.sellInventoryItem}
            onRestockInventory={store.restockInventoryItem}
            onClockIn={store.clockInStaff}
            onSubmitMaintenance={store.submitMaintenanceLog}
            onResolveMaintenance={store.resolveMaintenanceLog}
          />
        )}

        {activeSection === 'owner' && (
          <OwnerDashboard
            user={store.user}
            onSignIn={store.signInWithGoogle}
            venue={store.venue}
            tables={store.tables}
            sessions={store.sessions}
            shifts={store.shifts}
            eodReports={store.eodReports}
            metrics={store.metrics}
            onGenerateEod={store.generateWhatsappEodReport}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <div>
            <p className="font-display text-sm font-semibold text-[#111614]">
              Kamuti-ini Cue Lounge
            </p>
            <p className="mt-0.5">
              Kamuti-ini Stage, Lower Kabete Road · Routes 118 &amp; 103 · Open Daily 10:00 AM – 11:30 PM
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveSection('lounge')}
              className="hover:text-[#111614] cursor-pointer"
            >
              Lounge
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('player')}
              className="hover:text-[#111614] cursor-pointer"
            >
              QR Queue &amp; Brackets
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('pos')}
              className="hover:text-[#111614] cursor-pointer"
            >
              Staff POS
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('owner')}
              className="hover:text-[#111614] cursor-pointer"
            >
              Owner Control
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoungeAppShell />
    </ErrorBoundary>
  );
}
