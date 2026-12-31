import { useEffect, useState } from 'react';
import type { DiningTable, PaymentMethod, SplitAmounts, TicketItem } from '../types/pos';
import { calcBillTotals, formatINR } from '../utils/format';

interface TicketDockProps {
  table: DiningTable;
  onUpdateQty: (itemId: string, delta: number) => void;
  onToggleRedeem: () => void;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  onSendKot: () => void;
  onPrintThermal: () => void;
  onSettleBill: (splitAmounts?: SplitAmounts) => void;
  onOpenCustomerModal: () => void;
  onOpenItemNoteModal: (item: TicketItem) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Card', 'Split'];

export function TicketDock({
  table,
  onUpdateQty,
  onToggleRedeem,
  onChangePaymentMethod,
  onSendKot,
  onPrintThermal,
  onSettleBill,
  onOpenCustomerModal,
  onOpenItemNoteModal,
}: TicketDockProps) {
  const redeemedPoints = table.customer?.redeemedPoints ?? 0;
  const totals = calcBillTotals(table.items, redeemedPoints);
  const [splitCash, setSplitCash] = useState(0);
  const [splitUpi, setSplitUpi] = useState(0);
  const [splitCard, setSplitCard] = useState(0);

  useEffect(() => {
    const half = Math.floor(totals.grandTotal / 2);
    setSplitUpi(half);
    setSplitCash(totals.grandTotal - half);
    setSplitCard(0);
  }, [table.id, totals.grandTotal]);

  const splitSum = splitCash + splitUpi + splitCard;
  const splitBalanced = splitSum === totals.grandTotal;
  const canSettle =
    table.items.length > 0 && (table.paymentMethod !== 'Split' || splitBalanced);

  const handleSettleClick = () => {
    if (!canSettle) return;
    if (table.paymentMethod === 'Split') {
      onSettleBill({ cash: splitCash, upi: splitUpi, card: splitCard });
    } else {
      onSettleBill();
    }
  };

  return (
    <aside
      aria-label="Active order ticket"
      className="lg:col-span-4 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t lg:border-t-0 lg:border-l border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg pb-24 lg:pb-gutter-lg flex flex-col justify-between gap-gutter-lg overflow-y-auto"
    >
      {/* Ticket Header & Customer CRM Pill */}
      <div className="flex flex-col gap-gutter-md min-h-0">
        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="min-w-0">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Table {table.id}
              </h2>
              {table.kotNumber && (
                <span className="px-gutter-sm py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-mono text-mono-md tabular-nums whitespace-nowrap">
                  KOT #{table.kotNumber}
                </span>
              )}
            </div>
            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
              {table.status === 'available' && table.items.length === 0
                ? `New Dine-In Order • ${table.seats} Seats • Tap dishes to add`
                : `Dine-In • ${table.guests || 2} Guests • Waiter: ${table.waiter}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCustomerModal}
            aria-label="Add guest or note"
            title="Edit guests, waiter, customer & notes"
            className="inline-flex items-center justify-center w-[44px] h-[44px] shrink-0 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              person_add
            </span>
          </button>
        </div>

        {/* Customer CRM & Loyalty */}
        {table.customer ? (
          <div className="p-gutter-sm px-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span
                className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                loyalty
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  {table.customer.name}
                </p>
                <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                  {table.customer.phone} • {table.customer.points} pts
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleRedeem}
              disabled={table.items.length === 0 && redeemedPoints === 0}
              className={`px-gutter-sm py-gutter-xs rounded-sm border font-label text-label-md whitespace-nowrap transition-colors disabled:opacity-50 ${
                redeemedPoints > 0
                  ? 'bg-foodwill-container border-foodwill text-on-foodwill-container'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:opacity-85'
              }`}
            >
              {redeemedPoints > 0 ? `−${formatINR(redeemedPoints)}` : 'Redeem'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenCustomerModal}
            className="p-gutter-sm px-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm text-left hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
          >
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              >
                loyalty
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Attach customer for loyalty points
              </span>
            </div>
            <span className="font-label text-label-md text-light-primary dark:text-dark-primary whitespace-nowrap">
              + Link
            </span>
          </button>
        )}

        {table.orderNote && (
          <div className="px-gutter-md py-gutter-xs rounded-sm bg-status-occupied-bg text-on-status-occupied-bg font-label text-label-md">
            Note: {table.orderNote}
          </div>
        )}

        {/* Line Items */}
        <div className="flex flex-col gap-gutter-sm">
          {table.items.length === 0 ? (
            <div className="py-10 px-gutter-md text-center rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              >
                restaurant_menu
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No items yet. Tap dishes from Quick Menu to build this ticket.
              </p>
            </div>
          ) : (
            table.items.map((item) => (
              <div
                key={item.id}
                className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm"
              >
                <button
                  type="button"
                  onClick={() => onOpenItemNoteModal(item)}
                  className="flex flex-col gap-gutter-xs min-w-0 text-left hover:opacity-80 transition-opacity"
                  title="Tap to edit variant or kitchen note"
                >
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {item.name}
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {item.variant}
                    {item.note ? ` • ${item.note}` : ''}
                  </span>
                </button>
                <div className="flex items-center gap-gutter-md shrink-0">
                  <div className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container rounded-sm border border-light-outline-variant dark:border-dark-outline-variant p-0.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, -1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <span className="font-mono text-mono-md px-gutter-xs tabular-nums min-w-[20px] text-center">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.id, 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface w-16 text-right tabular-nums">
                    {formatINR(item.unitPrice * item.qty)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Bill Totals, Split Payment & KOT Actions */}
      <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-body text-body-md">Subtotal</span>
            <span className="font-mono text-mono-md tabular-nums">{formatINR(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex items-center justify-between text-foodwill">
              <span className="font-body text-body-md">Loyalty Discount</span>
              <span className="font-mono text-mono-md tabular-nums">−{formatINR(totals.discount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-body text-body-md">CGST (2.5%) + SGST (2.5%)</span>
            <span className="font-mono text-mono-md tabular-nums">{formatINR(totals.totalTax)}</span>
          </div>
          <div className="flex items-center justify-between pt-gutter-xs">
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Grand Total
            </span>
            <span className="font-display text-display-lg-mobile lg:text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
              {formatINR(totals.grandTotal)}
            </span>
          </div>
        </div>

        {/* Split Payment Selector */}
        <div className="grid grid-cols-4 gap-gutter-xs" role="group" aria-label="Payment method">
          {PAYMENT_METHODS.map((method) => {
            const active = table.paymentMethod === method;
            return (
              <button
                key={method}
                type="button"
                onClick={() => onChangePaymentMethod(method)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-sm border font-label text-label-md transition-colors duration-state-change ${
                  active
                    ? 'bg-light-surface-container dark:bg-dark-surface-container border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {method}
              </button>
            );
          })}
        </div>

        {/* Inline Split Calculator */}
        {table.paymentMethod === 'Split' && table.items.length > 0 && (
          <div className="p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
            <div className="grid grid-cols-3 gap-gutter-xs">
              <label className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  UPI (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  value={splitUpi}
                  onChange={(e) => setSplitUpi(Math.max(0, Number(e.target.value) || 0))}
                  className="px-2 py-1 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cash (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  value={splitCash}
                  onChange={(e) => setSplitCash(Math.max(0, Number(e.target.value) || 0))}
                  className="px-2 py-1 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Card (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  value={splitCard}
                  onChange={(e) => setSplitCard(Math.max(0, Number(e.target.value) || 0))}
                  className="px-2 py-1 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md tabular-nums"
                />
              </label>
            </div>
            <p
              className={`font-label text-label-sm tabular-nums ${
                splitBalanced ? 'text-foodwill' : 'text-light-error dark:text-dark-error'
              }`}
            >
              {splitBalanced
                ? `Split balanced (${formatINR(splitSum)})`
                : `Remaining: ${formatINR(totals.grandTotal - splitSum)}`}
            </p>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="grid grid-cols-12 gap-gutter-sm">
          <button
            type="button"
            onClick={onSendKot}
            disabled={table.items.length === 0}
            className="col-span-5 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change disabled:opacity-50 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              receipt_long
            </span>
            <span className="font-label text-label-lg">Send KOT</span>
          </button>

          <button
            type="button"
            onClick={onPrintThermal}
            disabled={table.items.length === 0}
            aria-label="Preview 80mm thermal receipt"
            title="Preview 80mm thermal receipt"
            className="col-span-2 inline-flex items-center justify-center min-h-[48px] rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              print
            </span>
          </button>

          <button
            type="button"
            onClick={handleSettleClick}
            disabled={!canSettle}
            className="col-span-5 inline-flex items-center justify-center min-h-[48px] px-gutter-md rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label hover:bg-light-primary-container active:scale-[0.98] transition-all duration-state-change disabled:opacity-50"
          >
            <span className="font-label text-label-lg tabular-nums whitespace-nowrap">
              Settle {formatINR(totals.grandTotal)}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
