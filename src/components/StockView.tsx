import { useMemo, useState } from 'react';
import type { StockItem, StockLog } from '../types/pos';
import { formatTimeShort } from '../utils/format';

interface StockViewProps {
  stock: StockItem[];
  logs: StockLog[];
  onRestock: (stockId: string, addQty: number) => void;
}

export function StockView({ stock, logs, onRestock }: StockViewProps) {
  const [filter, setFilter] = useState<'all' | 'low' | 'oos'>('all');

  const counts = useMemo(() => {
    const oos = stock.filter((s) => s.qty <= 0).length;
    const low = stock.filter((s) => s.qty > 0 && s.qty <= s.reorderLevel).length;
    return { total: stock.length, low, oos };
  }, [stock]);

  const filtered = useMemo(() => {
    return stock.filter((item) => {
      if (filter === 'oos') return item.qty <= 0;
      if (filter === 'low') return item.qty > 0 && item.qty <= item.reorderLevel;
      return true;
    });
  }, [stock, filter]);

  return (
    <main className="flex-1 flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:pb-gutter-lg min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Inventory &amp; Auto-Deduction
          </h1>
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {counts.total} Tracked Ingredients • {counts.low} Low Stock • {counts.oos} Out of Stock
          </p>
        </div>

        <div className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[38px] px-gutter-md rounded-sm font-label text-label-md whitespace-nowrap ${
              filter === 'all'
                ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            All ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setFilter('low')}
            className={`min-h-[38px] px-gutter-md rounded-sm font-label text-label-md whitespace-nowrap ${
              filter === 'low'
                ? 'bg-status-occupied-bg text-on-status-occupied-bg'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Low ({counts.low})
          </button>
          <button
            type="button"
            onClick={() => setFilter('oos')}
            className={`min-h-[38px] px-gutter-md rounded-sm font-label text-label-md whitespace-nowrap ${
              filter === 'oos'
                ? 'bg-light-error-container text-light-on-error-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Depleted ({counts.oos})
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        <div className="xl:col-span-8 overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Ingredient</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Current</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Reorder At</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">Status</th>
                <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const isOos = item.qty <= 0;
                const isLow = !isOos && item.qty <= item.reorderLevel;
                const addAmount = item.unit === 'L' ? 2 : 5;
                return (
                  <tr
                    key={item.id}
                    className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <td className="py-3 px-4">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {item.name}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.category}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-mono-md tabular-nums">
                      {item.qty.toFixed(2)} {item.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {item.reorderLevel.toFixed(1)} {item.unit}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-gutter-sm py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${
                          isOos
                            ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                            : isLow
                            ? 'bg-status-occupied-bg text-on-status-occupied-bg'
                            : 'bg-status-available-bg text-on-status-available-bg'
                        }`}
                      >
                        {isOos ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onRestock(item.id, addAmount)}
                        className="min-h-[34px] px-gutter-md rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-label text-label-md hover:opacity-85 whitespace-nowrap"
                      >
                        +{addAmount} {item.unit}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside className="xl:col-span-4 p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Deduction &amp; Restock Log
          </h2>
          <div className="flex flex-col gap-gutter-sm max-h-[420px] overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {log.stockName}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {log.reason} • {formatTimeShort(log.timestamp)}
                  </p>
                </div>
                <span
                  className={`font-mono text-mono-md tabular-nums shrink-0 ${
                    log.delta < 0
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-status-available'
                  }`}
                >
                  {log.delta > 0 ? '+' : ''}
                  {log.delta.toFixed(2)} {log.unit}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
