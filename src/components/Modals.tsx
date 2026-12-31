import { useState } from 'react';
import type { DiningTable, MenuCategory, MenuItem, SettledBill, TicketItem } from '../types/pos';
import { formatINR } from '../utils/format';

interface ThermalReceiptModalProps {
  bill: Omit<SettledBill, 'id'> | null;
  onClose: () => void;
}

export function ThermalReceiptModal({ bill, onClose }: ThermalReceiptModalProps) {
  if (!bill) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="80mm thermal receipt preview"
    >
      <div className="w-full max-w-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            80mm Thermal Receipt
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-4 overflow-y-auto bg-light-surface-container-low dark:bg-dark-surface-container flex justify-center">
          <div
            id="thermal-receipt-print-area"
            className="w-[302px] bg-white text-neutral-900 p-4 rounded-sm border border-neutral-200 font-mono text-[11px] leading-relaxed"
          >
            <div className="text-center border-b border-dashed border-neutral-400 pb-2 mb-2">
              <p className="font-bold text-[14px] tracking-tight">SPICE &amp; EMBER BISTRO</p>
              <p>100ft Road, Indiranagar, Bengaluru</p>
              <p>GSTIN: 29AABCS1429B1Z5</p>
              <p>Ph: +91 80 4123 8899</p>
            </div>
            <div className="flex justify-between text-[11px] mb-1">
              <span>Bill: {bill.invoiceNo}</span>
              <span>{bill.sourceLabel}</span>
            </div>
            <div className="flex justify-between text-[11px] border-b border-dashed border-neutral-400 pb-2 mb-2">
              <span>{new Date(bill.settledAt).toLocaleDateString('en-IN')}</span>
              <span>Cashier: Aarav</span>
            </div>
            {bill.customerName && (
              <p className="mb-2">Guest: {bill.customerName}</p>
            )}
            <div className="flex justify-between font-bold border-b border-neutral-300 pb-1 mb-1">
              <span className="flex-1">ITEM</span>
              <span className="w-8 text-center">QTY</span>
              <span className="w-16 text-right">AMT</span>
            </div>
            <div className="flex flex-col gap-1 border-b border-dashed border-neutral-400 pb-2 mb-2">
              {bill.items.map((item) => (
                <div key={item.id} className="flex justify-between tabular-nums">
                  <span className="flex-1 pr-2 truncate">{item.name}</span>
                  <span className="w-8 text-center">{item.qty}</span>
                  <span className="w-16 text-right">{formatINR(item.unitPrice * item.qty)}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-0.5 tabular-nums border-b border-dashed border-neutral-400 pb-2 mb-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(bill.subtotal)}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between">
                  <span>Loyalty Discount</span>
                  <span>−{formatINR(bill.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>CGST @ 2.5%</span>
                <span>{formatINR(bill.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST @ 2.5%</span>
                <span>{formatINR(bill.sgst)}</span>
              </div>
              <div className="flex justify-between font-bold text-[13px] pt-1 border-t border-neutral-300 mt-1">
                <span>TOTAL</span>
                <span>{formatINR(bill.grandTotal)}</span>
              </div>
            </div>
            <div className="flex justify-between mb-2">
              <span>Mode: {bill.paymentMethod}</span>
              <span>Shift #14</span>
            </div>
            <p className="text-center text-[10px] text-neutral-600">
              Thank you for dining with us!
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              print
            </span>
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}

interface MergeShiftModalProps {
  open: boolean;
  tables: DiningTable[];
  defaultFromId: string;
  onClose: () => void;
  onMergeOrShift: (fromId: string, toId: string) => void;
}

export function MergeShiftModal({
  open,
  tables,
  defaultFromId,
  onClose,
  onMergeOrShift,
}: MergeShiftModalProps) {
  const occupied = tables.filter((t) => t.status !== 'available' && t.items.length > 0);
  const [fromId, setFromId] = useState(
    occupied.find((t) => t.id === defaultFromId)?.id ?? occupied[0]?.id ?? ''
  );
  const targets = tables.filter((t) => t.id !== fromId);
  const [toId, setToId] = useState(
    targets.find((t) => t.status === 'available')?.id ?? targets[0]?.id ?? ''
  );

  if (!open) return null;

  const targetTable = tables.find((t) => t.id === toId);
  const isMerge = targetTable && targetTable.items.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Merge or shift table"
    >
      <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Merge / Shift Table
          </h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="w-8 h-8 flex items-center justify-center">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {occupied.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            There are no active occupied tables to shift or merge.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Source Table (active order)
              </span>
              <select
                value={fromId}
                onChange={(e) => {
                  const next = e.target.value;
                  setFromId(next);
                  if (toId === next) {
                    const fallback = tables.find((t) => t.id !== next);
                    if (fallback) setToId(fallback.id);
                  }
                }}
                className="min-h-[42px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                {occupied.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} ({t.items.length} items • {t.status})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Destination Table
              </span>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="min-h-[42px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              >
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} ({t.status === 'available' ? 'Available • Shift' : `${t.items.length} items • Merge`})
                  </option>
                ))}
              </select>
            </label>

            <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isMerge
                ? `All items from ${fromId} will be combined into ${toId}. ${fromId} will become Available.`
                : `Active order on ${fromId} will move to ${toId}. ${fromId} will become Available.`}
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!fromId || !toId || fromId === toId}
            onClick={() => {
              onMergeOrShift(fromId, toId);
              onClose();
            }}
            className="min-h-[42px] px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
          >
            {isMerge ? 'Merge Tables' : 'Shift Order'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CustomerModalProps {
  open: boolean;
  table: DiningTable;
  onClose: () => void;
  onSave: (updates: {
    guests: number;
    waiter: string;
    orderNote: string;
    customerName: string;
    customerPhone: string;
    points: number;
  }) => void;
}

export function CustomerModal({ open, table, onClose, onSave }: CustomerModalProps) {
  const [guests, setGuests] = useState(table.guests || 2);
  const [waiter, setWaiter] = useState(table.waiter || 'Riya');
  const [orderNote, setOrderNote] = useState(table.orderNote || '');
  const [customerName, setCustomerName] = useState(table.customer?.name || '');
  const [customerPhone, setCustomerPhone] = useState(table.customer?.phone || '');
  const [points, setPoints] = useState(table.customer?.points ?? 150);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit guest and customer details"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ guests, waiter, orderNote, customerName, customerPhone, points });
          onClose();
        }}
        className="w-full max-w-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Table {table.id} Details
          </h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="w-8 h-8 flex items-center justify-center">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Guests
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={guests}
              onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Waiter
            </span>
            <select
              value={waiter}
              onChange={(e) => setWaiter(e.target.value)}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <option value="Riya">Riya</option>
              <option value="Kabir">Kabir</option>
              <option value="Meera">Meera</option>
              <option value="QR Self-Order">QR Self-Order</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Customer Name (optional)
          </span>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Phone
            </span>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98201 •••42"
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Loyalty Points
            </span>
            <input
              type="number"
              min={0}
              value={points}
              onChange={(e) => setPoints(Math.max(0, Number(e.target.value) || 0))}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Table / Order Note
          </span>
          <input
            type="text"
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            placeholder="e.g. Birthday table, less spicy"
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            Save Details
          </button>
        </div>
      </form>
    </div>
  );
}

interface ItemNoteModalProps {
  item: TicketItem | null;
  onClose: () => void;
  onSave: (itemId: string, variant: string, note: string) => void;
  onRemove: (itemId: string) => void;
}

export function ItemNoteModal({ item, onClose, onSave, onRemove }: ItemNoteModalProps) {
  const [variant, setVariant] = useState(item?.variant || '');
  const [note, setNote] = useState(item?.note || '');

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit item note"
    >
      <div className="w-full max-w-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {item.name}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="w-8 h-8 flex items-center justify-center">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Variant / Portion
          </span>
          <input
            type="text"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Kitchen Instruction
          </span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Less spicy, no onion"
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => {
              onRemove(item.id);
              onClose();
            }}
            className="min-h-[40px] px-3 rounded-md text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container font-label text-label-md"
          >
            Remove
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(item.id, variant, note);
                onClose();
              }}
              className="min-h-[40px] px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AddDishModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (dish: Omit<MenuItem, 'id'>) => void;
}

export function AddDishModal({ open, onClose, onAdd }: AddDishModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Exclude<MenuCategory, 'all'>>('mains');
  const [price, setPrice] = useState(290);
  const [variant, setVariant] = useState('Regular');
  const [subtitle, setSubtitle] = useState('Chef Special');
  const [isVeg, setIsVeg] = useState(true);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add new menu dish"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onAdd({
            name: name.trim(),
            category,
            price: Math.max(10, price),
            variant: variant.trim() || 'Regular',
            subtitle: subtitle.trim() || 'Kitchen Fresh',
            isVeg,
            inStock: true,
            foodwillSynced: true,
          });
          setName('');
          onClose();
        }}
        className="w-full max-w-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Add Menu Dish
          </h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="w-8 h-8 flex items-center justify-center">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Dish Name
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Malai Kofta"
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Category
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Exclude<MenuCategory, 'all'>)}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <option value="starters">Starters</option>
              <option value="mains">Mains</option>
              <option value="breads">Breads</option>
              <option value="beverages">Drinks</option>
              <option value="desserts">Desserts</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Price (₹)
            </span>
            <input
              type="number"
              min={10}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value) || 0)}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Portion / Variant
            </span>
            <input
              type="text"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Dietary
            </span>
            <div className="grid grid-cols-2 gap-1 min-h-[40px]">
              <button
                type="button"
                onClick={() => setIsVeg(true)}
                className={`rounded-sm border font-label text-label-md ${
                  isVeg
                    ? 'bg-status-available-bg border-status-available text-on-status-available-bg'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                Veg
              </button>
              <button
                type="button"
                onClick={() => setIsVeg(false)}
                className={`rounded-sm border font-label text-label-md ${
                  !isVeg
                    ? 'bg-light-error-container border-light-error text-light-on-error-container'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                Non-Veg
              </button>
            </div>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Short Description
          </span>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
          >
            Add Dish
          </button>
        </div>
      </form>
    </div>
  );
}
