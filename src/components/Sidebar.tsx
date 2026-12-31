import type { NavTab } from '../types/pos';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  kdsBadgeCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: string }> = [
  { id: 'pos', label: 'POS', icon: 'table_restaurant' },
  { id: 'kds', label: 'KDS', icon: 'skillet' },
  { id: 'menu', label: 'Menu', icon: 'qr_code_2' },
  { id: 'stock', label: 'Stock', icon: 'inventory_2' },
  { id: 'reports', label: 'Reports', icon: 'bar_chart' },
];

export function Sidebar({ activeTab, onSelectTab, kdsBadgeCount, isDark, onToggleTheme }: SidebarProps) {
  return (
    <>
      {/* Slim Left Navigation Rail (Desktop/Tablet) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-20 shrink-0 min-h-screen sticky top-0 h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-r border-light-outline-variant dark:border-dark-outline-variant items-center justify-between py-gutter-lg px-gutter-sm z-20">
        <div className="flex flex-col items-center gap-gutter-xl w-full">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onSelectTab('pos')}
            aria-label="TablePOS Home"
            className="w-11 h-11 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined material-symbols-filled text-headline-md" aria-hidden="true">
              point_of_sale
            </span>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary modules" className="flex flex-col items-center gap-gutter-sm w-full">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative w-full py-gutter-sm px-gutter-xs rounded-md flex flex-col items-center gap-gutter-xs transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isActive
                      ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-lg ${isActive ? 'material-symbols-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-md text-center whitespace-nowrap">{item.label}</span>
                  {item.id === 'kds' && kdsBadgeCount > 0 && (
                    <span
                      role="status"
                      aria-label={`${kdsBadgeCount} active kitchen tickets`}
                      className="absolute top-1 right-2 inline-flex items-center justify-center min-w-[20px] h-[20px] px-gutter-xs rounded-full bg-foodwill text-on-foodwill tabular-nums"
                    >
                      <span className="font-label text-label-md">{kdsBadgeCount}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Controls */}
        <div className="flex flex-col items-center gap-gutter-md w-full">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          <div className="flex flex-col items-center gap-gutter-xs" title="Offline-first cache synced">
            <span role="status" aria-label="Sync active" className="inline-block w-2 h-2 rounded-full bg-foodwill" />
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Synced
            </span>
          </div>

          <div
            className="w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center select-none"
            title="Aarav • Cashier"
          >
            <span className="font-label text-label-md">AK</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-5 py-gutter-xs"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center py-gutter-xs ${
                isActive
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span
                className={`material-symbols-outlined text-title-lg ${isActive ? 'material-symbols-filled' : ''}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="font-label text-label-md whitespace-nowrap">{item.label}</span>
              {item.id === 'kds' && kdsBadgeCount > 0 && (
                <span className="absolute top-0.5 right-3 inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-foodwill text-on-foodwill font-label text-label-sm tabular-nums">
                  {kdsBadgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
