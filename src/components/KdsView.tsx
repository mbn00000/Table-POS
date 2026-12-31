import { useMemo, useState } from 'react';
import type { KotStatus, KotTicket } from '../types/pos';
import { formatElapsed } from '../utils/format';

interface KdsViewProps {
  tickets: KotTicket[];
  onAdvanceTicket: (ticketId: string, nextStatus: KotStatus) => void;
  now: number;
}

const LANES: Array<{ status: Exclude<KotStatus, 'served'>; title: string; badgeClass: string }> = [
  { status: 'new', title: 'New Orders', badgeClass: 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container' },
  { status: 'preparing', title: 'Preparing', badgeClass: 'bg-status-occupied-bg text-on-status-occupied-bg' },
  { status: 'ready', title: 'Ready for Pass', badgeClass: 'bg-status-available-bg text-on-status-available-bg' },
];

export function KdsView({ tickets, onAdvanceTicket, now }: KdsViewProps) {
  const [channelFilter, setChannelFilter] = useState<'all' | KotTicket['channel']>('all');

  const activeTickets = useMemo(() => {
    return tickets.filter(
      (t) => t.status !== 'served' && (channelFilter === 'all' || t.channel === channelFilter)
    );
  }, [tickets, channelFilter]);

  return (
    <main className="flex-1 flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:pb-gutter-lg min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Kitchen Display (KDS)
          </h1>
          <p className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Spice &amp; Ember Bistro • {activeTickets.length} Active Tickets
          </p>
        </div>

        <div className="overflow-x-auto">
          <div className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            {(['all', 'Dine-In', 'FoodWill', 'Takeaway', 'Delivery'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`min-h-[38px] px-gutter-md rounded-sm font-label text-label-md whitespace-nowrap transition-colors ${
                  channelFilter === ch
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {ch === 'all' ? 'All Channels' : ch}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        {LANES.map((lane) => {
          const laneTickets = activeTickets.filter((t) => t.status === lane.status);
          return (
            <section
              key={lane.status}
              className="flex flex-col gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {lane.title}
                </h2>
                <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-md tabular-nums ${lane.badgeClass}`}>
                  {laneTickets.length}
                </span>
              </div>

              {laneTickets.length === 0 ? (
                <div className="p-gutter-lg text-center rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
                  No tickets in this stage.
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {laneTickets.map((ticket) => {
                    const elapsedMin = Math.floor((now - ticket.createdAt) / 60000);
                    const isUrgent = elapsedMin >= 15 && ticket.status !== 'ready';
                    return (
                      <article
                        key={ticket.id}
                        className={`p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border flex flex-col gap-gutter-sm ${
                          ticket.channel === 'FoodWill'
                            ? 'border-foodwill'
                            : isUrgent
                            ? 'border-light-error dark:border-dark-error'
                            : 'border-light-outline-variant dark:border-dark-outline-variant'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
                          <div>
                            <div className="flex items-center gap-gutter-sm">
                              <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                                KOT #{ticket.kotNumber}
                              </span>
                              <span
                                className={`font-label text-label-sm ${
                                  ticket.channel === 'FoodWill'
                                    ? 'text-foodwill'
                                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                }`}
                              >
                                {ticket.channel}
                              </span>
                            </div>
                            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {ticket.sourceLabel}
                            </h3>
                          </div>
                          <span
                            className={`font-mono text-mono-md tabular-nums ${
                              isUrgent
                                ? 'text-light-error dark:text-dark-error'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {formatElapsed(ticket.createdAt, now)}
                          </span>
                        </div>

                        <ul className="flex flex-col gap-1.5">
                          {ticket.items.map((item, idx) => (
                            <li key={idx} className="flex items-start justify-between gap-2 text-body-md">
                              <div className="flex items-start gap-2 min-w-0">
                                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                                  {item.qty}×
                                </span>
                                <div className="min-w-0">
                                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight">
                                    {item.name}
                                  </p>
                                  {(item.variant || item.note) && (
                                    <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                      {[item.variant, item.note].filter(Boolean).join(' • ')}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>

                        <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant gap-2">
                          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {ticket.waiterOrRider}
                          </span>
                          {ticket.status === 'new' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceTicket(ticket.id, 'preparing')}
                              className="min-h-[38px] px-gutter-md rounded-sm bg-status-occupied text-on-status-occupied font-label text-label-md hover:opacity-90 whitespace-nowrap"
                            >
                              Start Prep
                            </button>
                          )}
                          {ticket.status === 'preparing' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceTicket(ticket.id, 'ready')}
                              className="min-h-[38px] px-gutter-md rounded-sm bg-status-available text-on-status-available font-label text-label-md hover:opacity-90 whitespace-nowrap"
                            >
                              Mark Ready
                            </button>
                          )}
                          {ticket.status === 'ready' && (
                            <button
                              type="button"
                              onClick={() => onAdvanceTicket(ticket.id, 'served')}
                              className="min-h-[38px] px-gutter-md rounded-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap"
                            >
                              Bump / Served
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
