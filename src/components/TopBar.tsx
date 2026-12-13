import { User } from 'firebase/auth';
import { AppSection } from '../types/lounge';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onQuickReserve: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'lounge', label: 'Lounge' },
  { id: 'player', label: 'Player Portal' },
  { id: 'pos', label: 'Staff POS' },
  { id: 'owner', label: 'Owner Control' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onQuickReserve,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F7F7F5]/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean text wordmark */}
          <button
            type="button"
            onClick={() => onSelectSection('lounge')}
            className="font-display text-lg font-bold tracking-tight text-[#111614] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#136F48]"
          >
            Kamuti-ini Cue Lounge
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#136F48] ${
                    isActive
                      ? 'border-[#136F48] text-[#111614]'
                      : 'border-transparent text-stone-600 hover:text-[#111614]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {activeSection === 'lounge' && !user ? (
              <button
                type="button"
                onClick={onQuickReserve}
                className="px-4 py-2 text-sm font-medium text-white bg-[#136F48] hover:bg-[#0E5A3A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reserve Table
              </button>
            ) : user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 text-sm font-medium text-[#111614] bg-white border border-stone-300 hover:bg-stone-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[180px] truncate"
                title={`Signed in as ${user.email ?? 'User'} — click to sign out`}
              >
                Sign Out · {user.displayName?.split(' ')[0] || 'Account'}
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="px-4 py-2 text-sm font-medium text-white bg-[#136F48] hover:bg-[#0E5A3A] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {authLoading ? 'Signing in...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb Nav (<= 15% mobile height combined with compact top bar) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-4 h-14"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex items-center justify-center text-xs font-medium whitespace-nowrap px-1 cursor-pointer ${
                isActive ? 'text-[#136F48] font-semibold bg-[#136F48]/5' : 'text-stone-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
