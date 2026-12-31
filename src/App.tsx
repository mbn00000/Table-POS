import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KdsView } from './components/KdsView';
import { MenuView } from './components/MenuView';
import {
  AddDishModal,
  CustomerModal,
  ItemNoteModal,
  MergeShiftModal,
  ThermalReceiptModal,
} from './components/Modals';
import { PosWorkspace } from './components/PosWorkspace';
import { ReportsView } from './components/ReportsView';
import { Sidebar } from './components/Sidebar';
import { StockView } from './components/StockView';
import { TicketDock } from './components/TicketDock';
import { createInitialPosState } from './data/seedData';
import type {
  KotStatus,
  MenuItem,
  NavTab,
  OrderMode,
  PaymentMethod,
  PosState,
  SettledBill,
  SplitAmounts,
  StoreStatus,
  TicketItem,
} from './types/pos';
import { calcBillTotals, formatINR } from './utils/format';

const STORAGE_KEY = 'tablepos_state_v1';
const THEME_KEY = 'tablepos_theme_v1';

function loadInitialState(): PosState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PosState;
      if (parsed && Array.isArray(parsed.tables) && Array.isArray(parsed.menu)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors and fall back to seed state
  }
  return createInitialPosState();
}

export default function App() {
  const [state, setState] = useState<PosState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('pos');
  const [orderMode, setOrderMode] = useState<OrderMode>('dine-in');
  const [selectedTableId, setSelectedTableId] = useState<string>('T-04');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [now, setNow] = useState<number>(() => Date.now());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Modals
  const [receiptPreview, setReceiptPreview] = useState<Omit<SettledBill, 'id'> | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TicketItem | null>(null);
  const [addDishOpen, setAddDishOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedTable = useMemo(
    () => state.tables.find((t) => t.id === selectedTableId) ?? state.tables[0],
    [state.tables, selectedTableId]
  );

  const kdsBadgeCount = useMemo(() => {
    const activeKds = state.kdsTickets.filter((t) => t.status === 'new' || t.status === 'preparing').length;
    const pendingFw = state.foodwillOrders.filter((o) => o.status === 'pending').length;
    return activeKds + pendingFw;
  }, [state.kdsTickets, state.foodwillOrders]);

  const handleCycleStoreStatus = () => {
    const order: StoreStatus[] = ['Open', 'Busy', 'Closed'];
    setState((prev) => {
      const next = order[(order.indexOf(prev.storeStatus) + 1) % order.length];
      showToast(`Synced store status to FoodWill: ${next}`);
      return { ...prev, storeStatus: next };
    });
  };

  const handleAddMenuItem = (dish: MenuItem) => {
    setState((prev) => {
      const tables = prev.tables.map((t) => {
        if (t.id !== selectedTable.id) return t;
        const existing = t.items.find((i) => i.menuItemId === dish.id && !i.note);
        const items = existing
          ? t.items.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + 1 } : i))
          : [
              ...t.items,
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                menuItemId: dish.id,
                name: dish.name,
                unitPrice: dish.price,
                qty: 1,
                variant: dish.variant,
              },
            ];
        return {
          ...t,
          status: t.status === 'available' ? 'occupied' : t.status,
          guests: t.guests > 0 ? t.guests : 2,
          startedAt: t.startedAt ?? Date.now(),
          items,
        };
      });
      return { ...prev, tables };
    });
    showToast(`Added ${dish.name} to Table ${selectedTable.id}`);
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    setState((prev) => {
      const tables = prev.tables.map((t) => {
        if (t.id !== selectedTable.id) return t;
        const items = t.items
          .map((i) => (i.id === itemId ? { ...i, qty: i.qty + delta } : i))
          .filter((i) => i.qty > 0);
        const nextStatus = items.length === 0 ? 'available' : t.status;
        return {
          ...t,
          items,
          status: nextStatus,
          ...(items.length === 0 ? { guests: 0, startedAt: undefined, kotNumber: undefined } : {}),
        };
      });
      return { ...prev, tables };
    });
  };

  const handleSaveItemNote = (itemId: string, variant: string, note: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id !== selectedTable.id
          ? t
          : {
              ...t,
              items: t.items.map((i) => (i.id === itemId ? { ...i, variant, note: note || undefined } : i)),
            }
      ),
    }));
    showToast('Updated item note');
  };

  const handleRemoveItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => {
        if (t.id !== selectedTable.id) return t;
        const items = t.items.filter((i) => i.id !== itemId);
        return {
          ...t,
          items,
          status: items.length === 0 ? 'available' : t.status,
        };
      }),
    }));
    showToast('Removed item from ticket');
  };

  const handleToggleRedeem = () => {
    setState((prev) => {
      const tables = prev.tables.map((t) => {
        if (t.id !== selectedTable.id || !t.customer) return t;
        const currently = t.customer.redeemedPoints;
        if (currently > 0) {
          showToast('Loyalty discount removed');
          return { ...t, customer: { ...t.customer, redeemedPoints: 0 } };
        }
        const subtotal = t.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
        const redeemable = Math.min(t.customer.points, Math.min(200, Math.floor(subtotal * 0.25)));
        if (redeemable <= 0) {
          showToast('Add items before redeeming points');
          return t;
        }
        showToast(`Applied ₹${redeemable} loyalty discount`);
        return { ...t, customer: { ...t.customer, redeemedPoints: redeemable } };
      });
      return { ...prev, tables };
    });
  };

  const handleChangePaymentMethod = (method: PaymentMethod) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === selectedTable.id ? { ...t, paymentMethod: method } : t)),
    }));
  };

  const handleSendKot = () => {
    if (selectedTable.items.length === 0) return;
    setState((prev) => {
      const kotNum = prev.nextKotNumber;
      const newTicket = {
        id: `kds-${kotNum}-${Date.now()}`,
        kotNumber: kotNum,
        sourceLabel: `Table ${selectedTable.id}`,
        channel: 'Dine-In' as const,
        waiterOrRider: selectedTable.waiter,
        items: selectedTable.items.map((i) => ({
          name: i.name,
          qty: i.qty,
          variant: i.variant,
          note: i.note,
        })),
        status: 'new' as KotStatus,
        createdAt: Date.now(),
      };
      const tables = prev.tables.map((t) =>
        t.id === selectedTable.id
          ? {
              ...t,
              status: t.status === 'billed' ? ('billed' as const) : ('occupied' as const),
              kotNumber: kotNum,
              startedAt: t.startedAt ?? Date.now(),
            }
          : t
      );
      showToast(`KOT #${kotNum} fired to Kitchen Display (KDS)`);
      return {
        ...prev,
        nextKotNumber: kotNum + 1,
        tables,
        kdsTickets: [newTicket, ...prev.kdsTickets],
      };
    });
  };

  const handlePrintThermal = () => {
    if (selectedTable.items.length === 0) return;
    const totals = calcBillTotals(selectedTable.items, selectedTable.customer?.redeemedPoints ?? 0);
    setReceiptPreview({
      invoiceNo: `PRO-${state.nextInvoiceNumber}`,
      sourceLabel: `Table ${selectedTable.id}`,
      channel: 'Dine-In',
      customerName: selectedTable.customer?.name,
      guests: selectedTable.guests,
      waiter: selectedTable.waiter,
      kotNumber: selectedTable.kotNumber,
      items: selectedTable.items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      cgst: totals.cgst,
      sgst: totals.sgst,
      grandTotal: totals.grandTotal,
      paymentMethod: selectedTable.paymentMethod,
      settledAt: Date.now(),
    });
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === selectedTable.id ? { ...t, status: 'billed' } : t
      ),
    }));
  };

  const handleSettleBill = (splitAmounts?: SplitAmounts) => {
    if (selectedTable.items.length === 0) return;
    const totals = calcBillTotals(selectedTable.items, selectedTable.customer?.redeemedPoints ?? 0);
    const invoiceNo = `INV-${state.nextInvoiceNumber}`;
    const settledAt = Date.now();

    const settledBill: SettledBill = {
      id: `bill-${state.nextInvoiceNumber}-${settledAt}`,
      invoiceNo,
      sourceLabel: `Table ${selectedTable.id}`,
      channel: 'Dine-In',
      customerName: selectedTable.customer?.name,
      guests: selectedTable.guests,
      waiter: selectedTable.waiter,
      kotNumber: selectedTable.kotNumber,
      items: selectedTable.items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      cgst: totals.cgst,
      sgst: totals.sgst,
      grandTotal: totals.grandTotal,
      paymentMethod: selectedTable.paymentMethod,
      splitAmounts,
      settledAt,
    };

    setState((prev) => {
      // Auto-deduct inventory based on item recipes
      const stockMap = new Map(prev.stock.map((s) => [s.id, { ...s }]));
      const newLogs = [...prev.stockLogs];
      const menuMap = new Map(prev.menu.map((m) => [m.id, m]));

      selectedTable.items.forEach((line) => {
        const dish = menuMap.get(line.menuItemId);
        if (!dish?.recipe) return;
        dish.recipe.forEach((ing) => {
          const st = stockMap.get(ing.stockId);
          if (!st) return;
          const deduction = Number((ing.qty * line.qty).toFixed(3));
          st.qty = Math.max(0, Number((st.qty - deduction).toFixed(3)));
          st.lastUpdated = settledAt;
          newLogs.unshift({
            id: `sl-${settledAt}-${Math.random().toString(36).slice(2, 6)}`,
            stockName: st.name,
            delta: -deduction,
            unit: st.unit,
            reason: `${invoiceNo} (${selectedTable.id})`,
            timestamp: settledAt,
          });
        });
      });

      const tables = prev.tables.map((t) =>
        t.id === selectedTable.id
          ? {
              ...t,
              status: 'available' as const,
              guests: 0,
              startedAt: undefined,
              kotNumber: undefined,
              customer: undefined,
              orderNote: undefined,
              isQrOrder: false,
              items: [],
              paymentMethod: 'UPI' as PaymentMethod,
            }
          : t
      );

      return {
        ...prev,
        nextInvoiceNumber: prev.nextInvoiceNumber + 1,
        tables,
        stock: Array.from(stockMap.values()),
        stockLogs: newLogs.slice(0, 40),
        settledBills: [settledBill, ...prev.settledBills],
      };
    });

    setReceiptPreview(settledBill);
    showToast(`Bill ${invoiceNo} (${formatINR(totals.grandTotal)}) settled & inventory auto-deducted`);
  };

  const handleAcceptFoodWill = (orderId: string) => {
    setState((prev) => {
      const target = prev.foodwillOrders.find((o) => o.id === orderId);
      if (!target || target.status !== 'pending') return prev;
      const kotNum = prev.nextKotNumber;
      const nowTs = Date.now();
      const newKds = {
        id: `kds-fw-${kotNum}`,
        kotNumber: kotNum,
        sourceLabel: `${target.orderCode} (${target.customerName})`,
        channel: 'FoodWill' as const,
        waiterOrRider: target.riderName ?? 'Pickup',
        items: target.items.map((i) => ({ name: i.name, qty: i.qty })),
        status: 'new' as KotStatus,
        createdAt: nowTs,
      };
      const bill: SettledBill = {
        id: `bill-fw-${prev.nextInvoiceNumber}`,
        invoiceNo: `INV-${prev.nextInvoiceNumber}`,
        sourceLabel: target.orderCode,
        channel: 'FoodWill',
        customerName: target.customerName,
        kotNumber: kotNum,
        items: target.items.map((i, idx) => ({
          id: `fwi-${idx}`,
          menuItemId: '',
          name: i.name,
          unitPrice: i.price,
          qty: i.qty,
          variant: 'FoodWill',
        })),
        subtotal: Math.round(target.total / 1.05),
        discount: 0,
        cgst: Math.floor((target.total - Math.round(target.total / 1.05)) / 2),
        sgst: target.total - Math.round(target.total / 1.05) - Math.floor((target.total - Math.round(target.total / 1.05)) / 2),
        grandTotal: target.total,
        paymentMethod: 'UPI',
        settledAt: nowTs,
      };
      showToast(`Order ${target.orderCode} accepted & KOT #${kotNum} sent to Kitchen`);
      return {
        ...prev,
        nextKotNumber: kotNum + 1,
        nextInvoiceNumber: prev.nextInvoiceNumber + 1,
        foodwillOrders: prev.foodwillOrders.map((o) =>
          o.id === orderId ? { ...o, status: 'accepted', kotNumber: kotNum } : o
        ),
        kdsTickets: [newKds, ...prev.kdsTickets],
        settledBills: [bill, ...prev.settledBills],
      };
    });
  };

  const handleRejectFoodWill = (orderId: string) => {
    setState((prev) => {
      const target = prev.foodwillOrders.find((o) => o.id === orderId);
      if (target) showToast(`Order ${target.orderCode} declined on FoodWill`);
      return {
        ...prev,
        foodwillOrders: prev.foodwillOrders.map((o) =>
          o.id === orderId ? { ...o, status: 'rejected' } : o
        ),
      };
    });
  };

  const handleCreateTakeaway = (customerName: string, phone: string) => {
    setState((prev) => {
      const num = 42 + prev.takeawayOrders.length;
      const newOrder = {
        id: `tk-${Date.now()}`,
        token: `TK-${num}`,
        customerName,
        phone,
        status: 'preparing' as const,
        createdAt: Date.now(),
        paymentMethod: 'UPI' as PaymentMethod,
        items: [],
      };
      showToast(`Created takeaway token ${newOrder.token} for ${customerName}`);
      return { ...prev, takeawayOrders: [newOrder, ...prev.takeawayOrders] };
    });
  };

  const handleAdvanceTakeaway = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      takeawayOrders: prev.takeawayOrders.map((o) => {
        if (o.id !== orderId) return o;
        const next = o.status === 'preparing' ? 'ready' : 'picked-up';
        showToast(`${o.token} marked ${next === 'ready' ? 'Ready for pickup' : 'Picked up'}`);
        return { ...o, status: next };
      }),
    }));
  };

  const handleAdvanceDelivery = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      deliveryOrders: prev.deliveryOrders.map((o) => {
        if (o.id !== orderId) return o;
        const next = o.status === 'preparing' ? 'dispatched' : 'delivered';
        showToast(`${o.orderCode} marked ${next === 'dispatched' ? 'Out for delivery' : 'Delivered'}`);
        return { ...o, status: next };
      }),
    }));
  };

  const handleMergeOrShift = (fromId: string, toId: string) => {
    setState((prev) => {
      const from = prev.tables.find((t) => t.id === fromId);
      const to = prev.tables.find((t) => t.id === toId);
      if (!from || !to) return prev;
      const mergedItems = [...to.items];
      from.items.forEach((fi) => {
        const existing = mergedItems.find((ti) => ti.menuItemId === fi.menuItemId && !ti.note && !fi.note);
        if (existing) existing.qty += fi.qty;
        else mergedItems.push({ ...fi });
      });
      const tables = prev.tables.map((t) => {
        if (t.id === fromId) {
          return {
            ...t,
            status: 'available' as const,
            guests: 0,
            startedAt: undefined,
            kotNumber: undefined,
            customer: undefined,
            orderNote: undefined,
            items: [],
          };
        }
        if (t.id === toId) {
          return {
            ...t,
            status: t.status === 'available' ? from.status : t.status,
            guests: t.guests + from.guests,
            startedAt: t.startedAt ?? from.startedAt ?? Date.now(),
            kotNumber: t.kotNumber ?? from.kotNumber,
            customer: t.customer ?? from.customer,
            items: mergedItems,
          };
        }
        return t;
      });
      showToast(`${fromId} moved to ${toId}`);
      return { ...prev, tables };
    });
    setSelectedTableId(toId);
  };

  const handleSaveCustomerDetails = (updates: {
    guests: number;
    waiter: string;
    orderNote: string;
    customerName: string;
    customerPhone: string;
    points: number;
  }) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id !== selectedTable.id
          ? t
          : {
              ...t,
              guests: updates.guests,
              waiter: updates.waiter,
              orderNote: updates.orderNote || undefined,
              customer: updates.customerName.trim()
                ? {
                    name: updates.customerName.trim(),
                    phone: updates.customerPhone.trim() || '+91 ••••• •••••',
                    points: updates.points,
                    redeemedPoints: t.customer?.redeemedPoints ?? 0,
                  }
                : undefined,
            }
      ),
    }));
    showToast(`Updated Table ${selectedTable.id} details`);
  };

  const handleAdvanceKds = (ticketId: string, nextStatus: KotStatus) => {
    setState((prev) => ({
      ...prev,
      kdsTickets: prev.kdsTickets.map((t) => (t.id === ticketId ? { ...t, status: nextStatus } : t)),
    }));
    showToast(nextStatus === 'served' ? 'Ticket bumped from Kitchen Display' : `Ticket moved to ${nextStatus}`);
  };

  const handleToggleMenuStock = (id: string) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) => {
        if (m.id !== id) return m;
        const nextStock = !m.inStock;
        showToast(`${m.name} marked ${nextStock ? 'In Stock & FoodWill On' : 'Out of Stock'}`);
        return { ...m, inStock: nextStock, foodwillSynced: nextStock ? m.foodwillSynced : false };
      }),
    }));
  };

  const handleToggleFoodWill = (id: string) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) => {
        if (m.id !== id) return m;
        const next = !m.foodwillSynced;
        showToast(`${m.name} ${next ? 'synced to' : 'paused on'} FoodWill`);
        return { ...m, foodwillSynced: next };
      }),
    }));
  };

  const handleUpdateMenuPrice = (id: string, price: number) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) => (m.id === id ? { ...m, price } : m)),
    }));
    showToast(`Updated price to ${formatINR(price)}`);
  };

  const handleAddDish = (dish: Omit<MenuItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      menu: [{ ...dish, id: `m-${Date.now()}` }, ...prev.menu],
    }));
    showToast(`Added ${dish.name} to Menu`);
  };

  const handleRestock = (stockId: string, addQty: number) => {
    const ts = Date.now();
    setState((prev) => {
      const target = prev.stock.find((s) => s.id === stockId);
      if (!target) return prev;
      showToast(`Restocked ${target.name} (+${addQty} ${target.unit})`);
      return {
        ...prev,
        stock: prev.stock.map((s) =>
          s.id === stockId ? { ...s, qty: Number((s.qty + addQty).toFixed(2)), lastUpdated: ts } : s
        ),
        stockLogs: [
          {
            id: `sl-${ts}`,
            stockName: target.name,
            delta: addQty,
            unit: target.unit,
            reason: 'Manual Restock',
            timestamp: ts,
          },
          ...prev.stockLogs,
        ].slice(0, 40),
      };
    });
  };

  const handleResetDemo = () => {
    const fresh = createInitialPosState();
    setState(fresh);
    setSelectedTableId('T-04');
    showToast('Shift #14 data reset to initial state');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        kdsBadgeCount={kdsBadgeCount}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      {activeTab === 'pos' && (
        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 min-w-0">
          <PosWorkspace
            tables={state.tables}
            selectedTableId={selectedTable.id}
            onSelectTable={setSelectedTableId}
            menu={state.menu}
            onAddMenuItem={handleAddMenuItem}
            foodwillOrders={state.foodwillOrders}
            onAcceptFoodWill={handleAcceptFoodWill}
            onRejectFoodWill={handleRejectFoodWill}
            takeawayOrders={state.takeawayOrders}
            onCreateTakeaway={handleCreateTakeaway}
            onAdvanceTakeaway={handleAdvanceTakeaway}
            deliveryOrders={state.deliveryOrders}
            onAdvanceDelivery={handleAdvanceDelivery}
            orderMode={orderMode}
            onSelectOrderMode={setOrderMode}
            storeStatus={state.storeStatus}
            onCycleStoreStatus={handleCycleStoreStatus}
            onOpenMergeModal={() => setMergeOpen(true)}
            onRestockItem={handleToggleMenuStock}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            now={now}
          />
          <TicketDock
            table={selectedTable}
            onUpdateQty={handleUpdateQty}
            onToggleRedeem={handleToggleRedeem}
            onChangePaymentMethod={handleChangePaymentMethod}
            onSendKot={handleSendKot}
            onPrintThermal={handlePrintThermal}
            onSettleBill={handleSettleBill}
            onOpenCustomerModal={() => setCustomerOpen(true)}
            onOpenItemNoteModal={(item) => setEditingItem(item)}
          />
        </div>
      )}

      {activeTab === 'kds' && (
        <KdsView tickets={state.kdsTickets} onAdvanceTicket={handleAdvanceKds} now={now} />
      )}

      {activeTab === 'menu' && (
        <MenuView
          menu={state.menu}
          onToggleStock={handleToggleMenuStock}
          onToggleFoodWill={handleToggleFoodWill}
          onUpdatePrice={handleUpdateMenuPrice}
          onOpenAddDish={() => setAddDishOpen(true)}
        />
      )}

      {activeTab === 'stock' && (
        <StockView stock={state.stock} logs={state.stockLogs} onRestock={handleRestock} />
      )}

      {activeTab === 'reports' && (
        <ReportsView
          bills={state.settledBills}
          onViewReceipt={(bill) => setReceiptPreview(bill)}
          onResetDemo={handleResetDemo}
        />
      )}

      {/* Modals */}
      <ThermalReceiptModal bill={receiptPreview} onClose={() => setReceiptPreview(null)} />
      <MergeShiftModal
        key={`merge-${selectedTable.id}-${mergeOpen ? 'open' : 'closed'}`}
        open={mergeOpen}
        tables={state.tables}
        defaultFromId={selectedTable.id}
        onClose={() => setMergeOpen(false)}
        onMergeOrShift={handleMergeOrShift}
      />
      <CustomerModal
        key={`customer-${selectedTable.id}-${customerOpen ? 'open' : 'closed'}`}
        open={customerOpen}
        table={selectedTable}
        onClose={() => setCustomerOpen(false)}
        onSave={handleSaveCustomerDetails}
      />
      <ItemNoteModal
        key={`item-note-${editingItem?.id ?? 'none'}`}
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleSaveItemNote}
        onRemove={handleRemoveItem}
      />
      <AddDishModal open={addDishOpen} onClose={() => setAddDishOpen(false)} onAdd={handleAddDish} />

      {/* Live Action Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 px-gutter-lg py-gutter-md rounded-full bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface font-label text-label-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
