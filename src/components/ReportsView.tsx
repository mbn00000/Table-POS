import { useMemo, useState } from 'react';
import type { PaymentMethod, SettledBill } from '../types/pos';
import { formatINR, formatTimeShort } from '../utils/format';

interface ReportsViewProps {
  bills: SettledBill[];
  onViewReceipt: (bill: SettledBill) => void;
  onResetDemo: () => void;
}

export function ReportsView({ bills, onViewReceipt, onResetDemo }: ReportsViewProps) {
  const [search, setSearch] = useState('');

  const metrics = useMemo(() => {
    const revenue = bills.reduce((sum, b) => sum + b.grandTotal, 0);
    const gst = bills.reduce((sum, b) => sum + b.cgst + b.sgst, 0);
    const avg = bills.length > 0 ? revenue / bills.length : 0;

    const byPayment: Record<PaymentMethod, number> = { UPI: 0, Cash: 0, Card: 0, Split: 0 };
    bills.forEach((b) => {
      byPayment[b.paymentMethod] += b.grandTotal;
    });

    const byChannel: Record<SettledBill['channel'], number> = {
      'Dine-In': 0,
      FoodWill: 0,
      Takeaway: 0,
      Delivery: 0,
    };
    bills.forEach((b) => {
      byChannel[b.channel] += b.grandTotal;
    });

    return { revenue, gst, avg, byPayment, byChannel };
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter(
      (b) =>
        !q ||
        b.invoiceNo.toLowerCase().includes(q) ||
        b.sourceLabel.toLowerCase().includes(q) ||
        (b.customerName?.toLowerCase().includes(q) ?? false)
    );
  }, [bills, search]);

  const handleExportCsv = () => {
    const headers = ['Invoice', 'Source', 'Channel', 'Customer', 'Subtotal', 'Discount', 'CGST', 'SGST', 'Total', 'Payment'];
    const rows = bills.map((b) => [
      b.invoiceNo,
      b.sourceLabel,
      b.channel,
      b.customerName ?? '',
      b.subtotal,
      b.discount,
      b.cgst,
      b.sgst,
      b.grandTotal,
      b.paymentMethod,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tablepos-shift-14-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="flex-1 flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:pb-gutter-lg min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Shift #14 Reports &amp; GST
          </h1>
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Spice &amp; Ember Bistro • Live settlement ledger
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onResetDemo}
            className="min-h-[42px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error font-label text-label-md whitespace-nowrap"
          >
            Reset Shift Data
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-gutter-xs min-h-[42px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              download
            </span>
            Export CSV
          </button>
        </div>
      </header>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Shift Revenue
          </span>
          <span className="font-display text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
            {formatINR(metrics.revenue)}
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Settled Bills
          </span>
          <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {bills.length}
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Avg Order Value
          </span>
          <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatINR(metrics.avg)}
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            GST Collected (5%)
          </span>
          <span className="font-display text-headline-lg text-foodwill tabular-nums">
            {formatINR(metrics.gst)}
          </span>
        </div>
      </section>

      {/* Breakdown Bars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Payment Mode Split
          </h2>
          {(['UPI', 'Card', 'Cash', 'Split'] as PaymentMethod[]).map((mode) => {
            const val = metrics.byPayment[mode];
            const pct = metrics.revenue > 0 ? Math.round((val / metrics.revenue) * 100) : 0;
            return (
              <div key={mode} className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md tabular-nums">
                  <span>{mode}</span>
                  <span>
                    {formatINR(val)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Channel Mix
          </h2>
          {(['Dine-In', 'FoodWill', 'Takeaway', 'Delivery'] as SettledBill['channel'][]).map((ch) => {
            const val = metrics.byChannel[ch];
            const pct = metrics.revenue > 0 ? Math.round((val / metrics.revenue) * 100) : 0;
            return (
              <div key={ch} className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md tabular-nums">
                  <span>{ch}</span>
                  <span>
                    {formatINR(val)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ch === 'FoodWill' ? 'bg-foodwill' : 'bg-status-billed'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Settled Invoices Table */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Settled Invoices
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice, table, or customer..."
            className="sm:w-72 min-h-[40px] px-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Invoice</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Source</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Channel</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Time</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Payment</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Total</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.map((bill) => (
                <tr
                  key={bill.id}
                  className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60"
                >
                  <td className="py-3 px-4 font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                    {bill.invoiceNo}
                  </td>
                  <td className="py-3 px-4 font-title text-title-md">
                    {bill.sourceLabel}
                    {bill.customerName ? ` • ${bill.customerName}` : ''}
                  </td>
                  <td className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {bill.channel}
                  </td>
                  <td className="py-3 px-4 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {formatTimeShort(bill.settledAt)}
                  </td>
                  <td className="py-3 px-4 font-label text-label-md">{bill.paymentMethod}</td>
                  <td className="py-3 px-4 text-right font-mono text-mono-md tabular-nums">
                    {formatINR(bill.grandTotal)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(bill)}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
                    >
                      View 80mm
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
