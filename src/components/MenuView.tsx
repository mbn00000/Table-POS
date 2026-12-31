import { useMemo, useState } from 'react';
import type { MenuCategory, MenuItem } from '../types/pos';
import { formatINR } from '../utils/format';

interface MenuViewProps {
  menu: MenuItem[];
  onToggleStock: (id: string) => void;
  onToggleFoodWill: (id: string) => void;
  onUpdatePrice: (id: string, price: number) => void;
  onOpenAddDish: () => void;
}

const CATS: Array<{ id: MenuCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'starters', label: 'Starters' },
  { id: 'mains', label: 'Mains' },
  { id: 'breads', label: 'Breads' },
  { id: 'beverages', label: 'Drinks' },
  { id: 'desserts', label: 'Desserts' },
];

export function MenuView({
  menu,
  onToggleStock,
  onToggleFoodWill,
  onUpdatePrice,
  onOpenAddDish,
}: MenuViewProps) {
  const [category, setCategory] = useState<MenuCategory>('all');
  const [query, setQuery] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter((item) => {
      const catOk = category === 'all' || item.category === category;
      const qOk = !q || item.name.toLowerCase().includes(q) || item.category.includes(q);
      return catOk && qOk;
    });
  }, [menu, category, query]);

  const stats = useMemo(() => {
    const inStock = menu.filter((m) => m.inStock).length;
    const synced = menu.filter((m) => m.foodwillSynced && m.inStock).length;
    return { total: menu.length, inStock, oos: menu.length - inStock, synced };
  }, [menu]);

  return (
    <main className="flex-1 flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:pb-gutter-lg min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Menu &amp; FoodWill Sync
          </h1>
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {stats.inStock} In Stock • {stats.oos} Out of Stock • {stats.synced} Live on FoodWill
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddDish}
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            add
          </span>
          Add Dish
        </button>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="overflow-x-auto">
          <div className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            {CATS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[38px] px-gutter-md rounded-sm font-label text-label-md whitespace-nowrap ${
                  category === cat.id
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search menu items..."
          className="sm:w-64 min-h-[42px] px-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Dish</th>
              <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Category</th>
              <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Price</th>
              <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">Availability</th>
              <th className="py-3 px-4 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">FoodWill Sync</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const isEditing = editingPriceId === item.id;
              return (
                <tr
                  key={item.id}
                  className="border-b last:border-b-0 border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                          item.isVeg ? 'border-status-available' : 'border-light-error'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.isVeg ? 'bg-status-available' : 'bg-light-error'
                          }`}
                        />
                      </span>
                      <div>
                        <p className={`font-title text-title-md text-light-on-surface dark:text-dark-on-surface ${!item.inStock ? 'line-through opacity-70' : ''}`}>
                          {item.name}
                        </p>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.variant} • {item.subtitle}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-label text-label-md capitalize text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.category}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const next = Math.max(10, Number(priceDraft) || item.price);
                          onUpdatePrice(item.id, next);
                          setEditingPriceId(null);
                        }}
                        className="inline-flex items-center gap-1"
                      >
                        <input
                          type="number"
                          min={10}
                          autoFocus
                          value={priceDraft}
                          onChange={(e) => setPriceDraft(e.target.value)}
                          onBlur={() => setEditingPriceId(null)}
                          className="w-20 px-2 py-1 rounded-sm border border-light-primary dark:border-dark-primary bg-light-surface-container-lowest dark:bg-dark-surface-container font-mono text-mono-md text-right tabular-nums"
                        />
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPriceId(item.id);
                          setPriceDraft(String(item.price));
                        }}
                        title="Click to edit price"
                        className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums hover:underline"
                      >
                        {formatINR(item.price)}
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onToggleStock(item.id)}
                      className={`min-h-[34px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors ${
                        item.inStock
                          ? 'bg-status-available-bg text-on-status-available-bg'
                          : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                      }`}
                    >
                      {item.inStock ? 'In Stock' : 'Out of Stock'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      disabled={!item.inStock}
                      onClick={() => onToggleFoodWill(item.id)}
                      className={`min-h-[34px] px-gutter-md rounded-full font-label text-label-md whitespace-nowrap transition-colors disabled:opacity-40 ${
                        item.foodwillSynced && item.inStock
                          ? 'bg-foodwill-container text-on-foodwill-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {item.foodwillSynced && item.inStock ? 'Synced' : 'Paused'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
