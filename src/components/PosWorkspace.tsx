import { useMemo, useState } from 'react';
import type {
  DeliveryOrder,
  DiningTable,
  FoodWillOrder,
  MenuCategory,
  MenuItem,
  OrderMode,
  StoreStatus,
  TakeawayOrder,
} from '../types/pos';
import { calcTableTotal, formatElapsed, formatINR, formatMinutesAgo } from '../utils/format';

interface PosWorkspaceProps {
  tables: DiningTable[];
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
  menu: MenuItem[];
  onAddMenuItem: (item: MenuItem) => void;
  foodwillOrders: FoodWillOrder[];
  onAcceptFoodWill: (orderId: string) => void;
  onRejectFoodWill: (orderId: string) => void;
  takeawayOrders: TakeawayOrder[];
  onCreateTakeaway: (customerName: string, phone: string) => void;
  onAdvanceTakeaway: (orderId: string) => void;
  deliveryOrders: DeliveryOrder[];
  onAdvanceDelivery: (orderId: string) => void;
  orderMode: OrderMode;
  onSelectOrderMode: (mode: OrderMode) => void;
  storeStatus: StoreStatus;
  onCycleStoreStatus: () => void;
  onOpenMergeModal: () => void;
  onRestockItem: (menuItemId: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  now: number;
}

const ORDER_MODES: Array<{ id: OrderMode; label: string; icon: string }> = [
  { id: 'dine-in', label: 'Dine-In', icon: 'table_restaurant' },
  { id: 'takeaway', label: 'Takeaway', icon: 'shopping_bag' },
  { id: 'delivery', label: 'Delivery', icon: 'two_wheeler' },
  { id: 'foodwill', label: 'FoodWill', icon: 'storefront' },
];

const CATEGORIES: Array<{ id: MenuCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'starters', label: 'Starters' },
  { id: 'mains', label: 'Mains' },
  { id: 'breads', label: 'Breads' },
  { id: 'beverages', label: 'Drinks' },
  { id: 'desserts', label: 'Desserts' },
];

export function PosWorkspace({
  tables,
  selectedTableId,
  onSelectTable,
  menu,
  onAddMenuItem,
  foodwillOrders,
  onAcceptFoodWill,
  onRejectFoodWill,
  takeawayOrders,
  onCreateTakeaway,
  onAdvanceTakeaway,
  deliveryOrders,
  onAdvanceDelivery,
  orderMode,
  onSelectOrderMode,
  storeStatus,
  onCycleStoreStatus,
  onOpenMergeModal,
  onRestockItem,
  isDark,
  onToggleTheme,
  now,
}: PosWorkspaceProps) {
  const [category, setCategory] = useState<MenuCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newTakeawayName, setNewTakeawayName] = useState('');
  const [newTakeawayPhone, setNewTakeawayPhone] = useState('');

  const pendingFoodWill = useMemo(
    () => foodwillOrders.filter((o) => o.status === 'pending'),
    [foodwillOrders]
  );

  const tableCounts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let billed = 0;
    tables.forEach((t) => {
      if (t.status === 'available') available += 1;
      else if (t.status === 'occupied') occupied += 1;
      else billed += 1;
    });
    return { available, occupied, billed };
  }, [tables]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const catMatch = category === 'all' || item.category === category;
      const searchMatch =
        !q || item.name.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [menu, category, searchQuery]);

  const storeStatusStyles =
    storeStatus === 'Open'
      ? 'bg-foodwill-container text-on-foodwill-container border-foodwill'
      : storeStatus === 'Busy'
      ? 'bg-status-occupied-bg text-on-status-occupied-bg border-status-occupied'
      : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-light-error dark:border-dark-error';

  const storeDotColor =
    storeStatus === 'Open'
      ? 'bg-foodwill'
      : storeStatus === 'Busy'
      ? 'bg-status-occupied'
      : 'bg-light-error dark:bg-dark-error';

  const handleTakeawaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTakeawayName.trim();
    if (!trimmed) return;
    onCreateTakeaway(trimmed, newTakeawayPhone.trim() || '+91 ••••• •••••');
    setNewTakeawayName('');
    setNewTakeawayPhone('');
  };

  return (
    <main className="lg:col-span-8 flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:pb-gutter-lg min-w-0">
      {/* Top Mode Switcher & FoodWill Store Sync Bar */}
      <header className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm shrink-0">
            <div className="lg:hidden w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                point_of_sale
              </span>
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                TablePOS
              </h1>
              <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                Spice &amp; Ember Bistro • Shift #14
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onCycleStoreStatus}
              title="Click to cycle FoodWill store availability"
              className={`inline-flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-md border font-label transition-colors duration-state-change hover:opacity-90 ${storeStatusStyles}`}
            >
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${storeDotColor}`} aria-hidden="true" />
              <span className="font-label text-label-lg whitespace-nowrap">FoodWill: {storeStatus}</span>
            </button>

            {/* Mobile Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="lg:hidden inline-flex items-center justify-center w-[44px] h-[44px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
          </div>
        </div>

        {/* Order Mode Switcher */}
        <div className="overflow-x-auto">
          <div
            role="tablist"
            aria-label="Order channels"
            className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {ORDER_MODES.map((m) => {
              const isSelected = orderMode === m.id;
              const isFoodWill = m.id === 'foodwill';
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectOrderMode(m.id)}
                  className={`inline-flex items-center gap-gutter-sm min-h-[44px] px-gutter-md rounded-sm font-label whitespace-nowrap transition-colors duration-state-change ${
                    isSelected
                      ? isFoodWill
                        ? 'bg-foodwill text-on-foodwill'
                        : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : isFoodWill
                      ? 'text-foodwill hover:bg-foodwill-container/40'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {m.icon}
                  </span>
                  <span className="font-label text-label-lg">{m.label}</span>
                  {isFoodWill && pendingFoodWill.length > 0 && (
                    <span
                      className={`font-label text-label-md px-gutter-sm py-0.5 rounded-full tabular-nums ${
                        isSelected
                          ? 'bg-on-foodwill/20 text-on-foodwill'
                          : 'bg-foodwill-container text-on-foodwill-container'
                      }`}
                    >
                      {pendingFoodWill.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Live FoodWill Incoming Order Alert Strip */}
      {pendingFoodWill.length > 0 && (
        <section
          aria-label="Incoming FoodWill order"
          className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-foodwill flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
        >
          <div className="flex items-start md:items-center gap-gutter-md min-w-0">
            <div className="w-11 h-11 rounded-md bg-foodwill-container text-on-foodwill-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                notifications_active
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-mono text-mono-md text-foodwill tabular-nums">
                  {pendingFoodWill[0].orderCode}
                </span>
                <span className="px-gutter-sm py-0.5 rounded-full bg-foodwill-container text-on-foodwill-container font-label text-label-md">
                  {pendingFoodWill[0].channel}
                </span>
                <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatElapsed(pendingFoodWill[0].createdAt, now)} elapsed
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {pendingFoodWill[0].summary} •{' '}
                <strong className="font-semibold">{formatINR(pendingFoodWill[0].total)}</strong> (
                {pendingFoodWill[0].paidLabel})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => onRejectFoodWill(pendingFoodWill[0].id)}
              className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-error dark:text-dark-error font-label hover:bg-light-error-container dark:hover:bg-dark-error-container transition-colors duration-state-change whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Reject</span>
            </button>
            <button
              type="button"
              onClick={() => onAcceptFoodWill(pendingFoodWill[0].id)}
              className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg rounded-md bg-foodwill text-on-foodwill font-label hover:opacity-90 active:scale-[0.98] transition-all duration-state-change whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-lg">Accept &amp; Print KOT</span>
            </button>
          </div>
        </section>
      )}

      {/* Channel-Specific Active Floor / Queue Section */}
      {orderMode === 'dine-in' && (
        <section aria-labelledby="floor-heading" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <h2
                id="floor-heading"
                className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Main Dining Floor
              </h2>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-status-available-bg text-on-status-available-bg font-label text-label-md tabular-nums">
                  {tableCounts.available} Available
                </span>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-status-occupied-bg text-on-status-occupied-bg font-label text-label-md tabular-nums">
                  {tableCounts.occupied} Occupied
                </span>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-status-billed-bg text-on-status-billed-bg font-label text-label-md tabular-nums">
                  {tableCounts.billed} Bill Printed
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenMergeModal}
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                swap_horiz
              </span>
              <span className="font-label text-label-lg">Merge / Shift</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 gap-gutter-md items-stretch">
            {tables.map((table) => {
              const isSelected = table.id === selectedTableId;
              const total = calcTableTotal(table.items);
              const tileBase =
                table.status === 'available'
                  ? 'bg-status-available-bg border-status-available text-on-status-available-bg'
                  : table.status === 'occupied'
                  ? 'bg-status-occupied-bg border-status-occupied text-on-status-occupied-bg'
                  : 'bg-status-billed-bg border-status-billed text-on-status-billed-bg';

              const selectedRing = isSelected
                ? 'border-2 !border-light-primary dark:!border-dark-primary ring-2 ring-light-primary/20 dark:ring-dark-primary/25'
                : 'border';

              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => onSelectTable(table.id)}
                  aria-pressed={isSelected}
                  className={`h-full min-h-[78px] p-gutter-md rounded-md flex flex-col justify-between gap-gutter-xs text-left hover:opacity-90 active:scale-[0.98] transition-all duration-state-change ${tileBase} ${selectedRing}`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className="font-headline text-title-md tabular-nums">{table.id}</span>
                    <span className="font-label text-label-md tabular-nums whitespace-nowrap">
                      {table.status === 'available'
                        ? `${table.seats} Seats`
                        : table.status === 'billed'
                        ? `${table.guests}G • Bill`
                        : table.isQrOrder
                        ? `QR • ${table.guests}G`
                        : `${table.guests}G • ${formatMinutesAgo(table.startedAt, now)}`}
                    </span>
                  </div>
                  {table.status === 'available' ? (
                    <span className="font-label text-label-md">Available</span>
                  ) : (
                    <span className="font-mono text-mono-md tabular-nums">{formatINR(total)}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {orderMode === 'takeaway' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Takeaway Counter Queue
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {takeawayOrders.filter((o) => o.status !== 'picked-up').length} Active Tokens
            </span>
          </div>

          <form
            onSubmit={handleTakeawaySubmit}
            className="flex flex-col sm:flex-row gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <input
              type="text"
              value={newTakeawayName}
              onChange={(e) => setNewTakeawayName(e.target.value)}
              placeholder="Customer name for new token..."
              className="flex-1 min-h-[42px] px-gutter-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
            <input
              type="text"
              value={newTakeawayPhone}
              onChange={(e) => setNewTakeawayPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="sm:w-44 min-h-[42px] px-gutter-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
            <button
              type="submit"
              className="min-h-[42px] px-gutter-lg rounded-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg whitespace-nowrap hover:opacity-90"
            >
              + New Token
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {takeawayOrders
              .filter((o) => o.status !== 'picked-up')
              .map((order) => (
                <div
                  key={order.id}
                  className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                          {order.token}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {formatElapsed(order.createdAt, now)}
                        </span>
                      </div>
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {order.customerName}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {order.items.length > 0
                          ? order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')
                          : 'Waiting for items'}
                      </p>
                    </div>
                    <span
                      className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${
                        order.status === 'ready'
                          ? 'bg-status-available-bg text-on-status-available-bg'
                          : 'bg-status-occupied-bg text-on-status-occupied-bg'
                      }`}
                    >
                      {order.status === 'ready' ? 'Ready' : 'Preparing'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="font-mono text-mono-md tabular-nums">
                      {formatINR(calcTableTotal(order.items))}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdvanceTakeaway(order.id)}
                      className="min-h-[36px] px-gutter-md rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-label text-label-md hover:opacity-85 whitespace-nowrap"
                    >
                      {order.status === 'preparing' ? 'Mark Ready' : 'Complete Pickup'}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {orderMode === 'delivery' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Direct Delivery Orders
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {deliveryOrders.filter((o) => o.status !== 'delivered').length} Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {deliveryOrders
              .filter((o) => o.status !== 'delivered')
              .map((order) => (
                <div
                  key={order.id}
                  className="p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                          {order.orderCode}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {formatElapsed(order.createdAt, now)}
                        </span>
                      </div>
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {order.customerName}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {order.address} • Rider: {order.riderName}
                      </p>
                    </div>
                    <span
                      className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${
                        order.status === 'dispatched'
                          ? 'bg-status-billed-bg text-on-status-billed-bg'
                          : 'bg-status-occupied-bg text-on-status-occupied-bg'
                      }`}
                    >
                      {order.status === 'dispatched' ? 'Out for Delivery' : 'Preparing'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="font-mono text-mono-md tabular-nums">
                      {formatINR(calcTableTotal(order.items))}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdvanceDelivery(order.id)}
                      className="min-h-[36px] px-gutter-md rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-label text-label-md hover:opacity-85 whitespace-nowrap"
                    >
                      {order.status === 'preparing' ? 'Dispatch Rider' : 'Mark Delivered'}
                    </button>
                  </div>
                </div>
              ))}
            {deliveryOrders.filter((o) => o.status !== 'delivered').length === 0 && (
              <div className="sm:col-span-2 p-gutter-xl text-center rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
                All direct delivery orders have been completed.
              </div>
            )}
          </div>
        </section>
      )}

      {orderMode === 'foodwill' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              FoodWill Live Feed
            </h2>
            <span className="font-label text-label-md text-foodwill tabular-nums">
              {pendingFoodWill.length} Pending •{' '}
              {foodwillOrders.filter((o) => o.status === 'accepted').length} In Kitchen
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {foodwillOrders.map((order) => (
              <div
                key={order.id}
                className={`p-gutter-md rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low ${
                  order.status === 'pending'
                    ? 'border-foodwill'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-mono text-mono-md text-foodwill tabular-nums">
                      {order.orderCode}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {order.channel} • {order.customerName}
                    </span>
                    <span
                      className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md capitalize ${
                        order.status === 'pending'
                          ? 'bg-foodwill-container text-on-foodwill-container'
                          : order.status === 'accepted'
                          ? 'bg-status-occupied-bg text-on-status-occupied-bg'
                          : order.status === 'rejected'
                          ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                          : 'bg-status-available-bg text-on-status-available-bg'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {order.summary} • <strong>{formatINR(order.total)}</strong> ({order.paidLabel})
                  </p>
                  {order.riderName && (
                    <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Rider: {order.riderName}
                      {order.kotNumber ? ` • KOT #${order.kotNumber}` : ''}
                    </p>
                  )}
                </div>

                {order.status === 'pending' && (
                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <button
                      type="button"
                      onClick={() => onRejectFoodWill(order.id)}
                      className="min-h-[40px] px-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container text-light-error dark:text-dark-error font-label text-label-md hover:bg-light-error-container dark:hover:bg-dark-error-container"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onAcceptFoodWill(order.id)}
                      className="min-h-[40px] px-gutter-md rounded-md bg-foodwill text-on-foodwill font-label text-label-md hover:opacity-90 whitespace-nowrap"
                    >
                      Accept &amp; KOT
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Touch Menu Grid */}
      <section aria-labelledby="menu-heading" className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <h2
              id="menu-heading"
              className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap"
            >
              Quick Menu
            </h2>
            <div className="relative flex-1 sm:w-48">
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish..."
                aria-label="Search menu dishes"
                className="w-full min-h-[38px] pl-9 pr-3 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="overflow-x-auto">
            <div
              role="tablist"
              aria-label="Menu categories"
              className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
            >
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-10 px-gutter-md rounded-sm font-label whitespace-nowrap transition-colors duration-state-change ${
                      active
                        ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-md">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
          {filteredMenu.map((item) => {
            if (!item.inStock) {
              return (
                <div
                  key={item.id}
                  className="h-full p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-gutter-sm w-full">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                          item.isVeg ? 'border-status-available' : 'border-light-error'
                        }`}
                        aria-label={item.isVeg ? 'Veg' : 'Non-Veg'}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.isVeg ? 'bg-status-available' : 'bg-light-error'
                          }`}
                        />
                      </span>
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface line-through truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                      {formatINR(item.price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="px-gutter-sm py-0.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md whitespace-nowrap">
                      Out of Stock • FoodWill Off
                    </span>
                    <button
                      type="button"
                      onClick={() => onRestockItem(item.id)}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      Enable
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onAddMenuItem(item)}
                className="h-full p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary active:scale-[0.98] transition-all duration-state-change text-left flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-gutter-sm w-full">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                        item.isVeg ? 'border-status-available' : 'border-light-error'
                      }`}
                      aria-label={item.isVeg ? 'Veg' : 'Non-Veg'}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          item.isVeg ? 'bg-status-available' : 'bg-light-error'
                        }`}
                      />
                    </span>
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                    {formatINR(item.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between w-full gap-2">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.subtitle}
                  </span>
                  <span
                    className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0"
                    aria-hidden="true"
                  >
                    add_circle
                  </span>
                </div>
              </button>
            );
          })}
          {filteredMenu.length === 0 && (
            <div className="sm:col-span-2 xl:col-span-3 p-gutter-xl text-center rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No dishes match &ldquo;{searchQuery}&rdquo;.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
