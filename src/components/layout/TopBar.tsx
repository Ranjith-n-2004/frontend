import React from 'react';
import { ChevronRight, LogIn, Menu, Moon, Sun, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UI_BUTTON_PRIMARY } from '../../theme/tokens';
import { NAV_ITEMS } from './Sidebar';

export const TopBar: React.FC = () => {
  const {
    activeModule,
    navigate,
    user,
    preferences,
    updatePreferences,
    setMobileMenuOpen,
  } = useApp();

  const currentItem = NAV_ITEMS.find((item) => item.id === activeModule);

  return (
    <header className="sticky top-0 z-30 h-14 bg-[var(--bg-card)] border-b border-[var(--border-color)] px-4 lg:px-6 flex items-center justify-between gap-4 transition-colors duration-150">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
          >
            Green Fleet
          </button>
          {currentItem && currentItem.id !== 'dashboard' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#7B8996] shrink-0" aria-hidden="true" />
              <span className="text-[var(--text-secondary)] hidden sm:inline whitespace-nowrap shrink-0">
                {currentItem.group}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#7B8996] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {currentItem.label}
              </span>
            </>
          )}
          {currentItem?.id === 'dashboard' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#7B8996] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                Dashboard
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() =>
            updatePreferences({
              theme: preferences.theme === 'dark' ? 'light' : 'dark',
            })
          }
          aria-label={
            preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          }
          title={preferences.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {preferences.theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-[#D99024]" aria-hidden="true" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#176B87]" aria-hidden="true" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-4 h-4 text-[#27AE60]" aria-hidden="true" />
            <span>{user.fullName || user.username}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('login')}
            className={UI_BUTTON_PRIMARY}
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
