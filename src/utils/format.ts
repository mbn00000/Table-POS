import type { TicketItem } from '../types/pos';

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function formatElapsed(createdAt: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - createdAt) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesAgo(startedAt: number | undefined, now: number): string {
  if (!startedAt) return '0m';
  const mins = Math.max(1, Math.floor((now - startedAt) / 60000));
  return `${mins}m`;
}

export function formatTimeShort(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface BillTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  totalTax: number;
  grandTotal: number;
}

export function calcBillTotals(items: TicketItem[], discountPoints = 0): BillTotals {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const discount = Math.min(subtotal, Math.max(0, discountPoints));
  const taxableAmount = Math.max(0, subtotal - discount);
  const totalTax = Math.round(taxableAmount * 0.05);
  const cgst = Math.floor(totalTax / 2);
  const sgst = totalTax - cgst;
  const grandTotal = taxableAmount + totalTax;
  return { subtotal, discount, taxableAmount, cgst, sgst, totalTax, grandTotal };
}

export function calcTableTotal(items: TicketItem[]): number {
  return calcBillTotals(items).grandTotal;
}
