/**
 * Dashboard > News, as cards rather than one long list: the headlines from the
 * desks a crypto trader reads, the fast feed beside them, the two calendars
 * that move a book (the Fed's own, and token unlocks), and a thin strip of
 * large transfers.
 *
 * Every item carries its outlet, and every link leaves for the real site in a
 * new tab. The headlines, dates and amounts are sample data from `newsData`:
 * nothing is fetched, nothing refreshes, and the sample badge on the tab says
 * so.
 */
import type { ReactNode } from "react";

import {
  CALENDAR,
  FLASH,
  FOMC_PAGE,
  HEADLINES,
  SOURCES,
  UNLOCKS,
  WHALES,
  sourceOf,
  type SourceId,
} from "./newsData";

const CHIP =
  "inline-flex shrink-0 items-center gap-1.5 rounded-[5px] bg-[var(--color-text-muted)]/12 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[var(--color-text)]";
const LINK =
  "border-b border-[var(--color-primary)]/45 text-[var(--color-text)] no-underline hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]";
const ARROW = "text-[var(--color-text-muted)] no-underline hover:text-[var(--color-primary)]";

function Card({
  title,
  aside,
  className = "",
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      data-dash-card=""
      className={`min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5 ${className}`}
    >
      <h3 className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-2 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {title}
        {aside}
      </h3>
      {children}
    </article>
  );
}

/** A small, coloured outlet label; the dot is the only colour, the text stays
 *  legible in both themes. */
function SourceChip({ id }: { id: SourceId }) {
  const source = sourceOf(id);
  return (
    <span className={CHIP}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: source.color }} />
      {source.name}
    </span>
  );
}

/** A link that leaves Condor: always a new tab, never a window.opener handle. */
function Out({ href, className = LINK, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export function NewsPanel() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
      <Card
        title="Headlines"
        aside={<span className="normal-case">CoinDesk · Cointelegraph · The Block · Blockworks</span>}
        className="md:col-span-2 xl:col-span-4"
      >
        <ul className="m-0 list-none p-0">
          {HEADLINES.map((item, i) => (
            <li
              key={item.id}
              className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 py-2 ${i === 0 ? "pt-0.5" : "border-t border-[var(--color-border)]"}`}
            >
              <SourceChip id={item.source} />
              <Out href={sourceOf(item.source).href} className={`${LINK} min-w-0 flex-1 text-[13.5px] leading-snug`}>
                {item.headline}
              </Out>
              <span className="text-[11.5px] tabular-nums text-[var(--color-text-muted)]">{item.ago}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[11.5px] text-[var(--color-text-muted)]">
          Sample headlines; each one opens its outlet's front page.
        </p>
      </Card>

      <Card
        title="Real-time"
        aside={<span className="normal-case">Tree News · CryptoPanic</span>}
        className="md:col-span-2 xl:col-span-2"
      >
        <ul className="m-0 list-none p-0">
          {FLASH.map((item, i) => (
            <li key={item.id} className={`py-2 ${i === 0 ? "pt-0.5" : "border-t border-[var(--color-border)]"}`}>
              <div className="flex items-baseline justify-between gap-2">
                <SourceChip id={item.source} />
                <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">{item.ago}</span>
              </div>
              <Out href={sourceOf(item.source).href} className={`${LINK} mt-1 block text-[12.5px] leading-snug`}>
                {item.text}
              </Out>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[11.5px] text-[var(--color-text-muted)]">
          Fast feeds repeat each other; check a flash against the exchange or the filing.
        </p>
      </Card>

      <Card
        title="Market calendar"
        aside={<span className="normal-case">Federal Reserve</span>}
        className="md:col-span-1 xl:col-span-3"
      >
        <ul className="m-0 list-none p-0">
          {CALENDAR.map((event, i) => (
            <li
              key={event.id}
              className={`flex items-start gap-3 py-2 ${i === 0 ? "pt-0.5" : "border-t border-[var(--color-border)]"}`}
            >
              <span className="flex w-9 shrink-0 flex-col items-center rounded-md bg-[var(--color-primary)]/10 py-1 leading-none">
                <span className="text-[15px] font-bold text-[var(--color-primary)]">{event.day}</span>
                <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                  {event.month}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium leading-snug text-[var(--color-text)]">{event.title}</span>
                <span className="block text-[11.5px] leading-snug text-[var(--color-text-muted)]">{event.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <Out href={FOMC_PAGE} className={`${ARROW} mt-1 inline-block text-[11.5px]`}>
          Fed FOMC calendar ↗
        </Out>
      </Card>

      <Card
        title="Token unlocks"
        aside={<span className="normal-case">Tokenomist · CryptoRank</span>}
        className="md:col-span-1 xl:col-span-3"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <caption className="sr-only">
              Sample upcoming token unlocks: token, date, rough value in dollars, share of circulating supply and
              where the entry comes from.
            </caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                {["Token", "Date", "Value", "Supply", "Source"].map((head, i) => (
                  <th
                    key={head}
                    scope="col"
                    className={`px-1.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] ${
                      i === 0 || i === 1 ? "text-left" : "text-right"
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {UNLOCKS.map((unlock) => (
                <tr key={unlock.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="whitespace-nowrap px-1.5 py-2 text-[12.5px] font-medium">{unlock.symbol}</td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-[12px] text-[var(--color-text-muted)]">
                    {unlock.date}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right text-[12.5px] tabular-nums">
                    ${unlock.usdM}M
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right text-[12px] tabular-nums text-[var(--color-text-muted)]">
                    {unlock.supplyPct.toFixed(1)}%
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right">
                    <Out href={sourceOf(unlock.source).href} className={`${ARROW} text-[11.5px]`}>
                      {sourceOf(unlock.source).name} ↗
                    </Out>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[11.5px] text-[var(--color-text-muted)]">
          Sample entries: dates and values are invented, the trackers are real.
        </p>
      </Card>

      <Card
        title="Large transfers"
        aside={<span className="normal-case">Whale Alert</span>}
        className="md:col-span-2 xl:col-span-6"
      >
        <ul className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-2 p-0 sm:grid-cols-3">
          {WHALES.map((move) => (
            <li key={move.id} className="min-w-0">
              <Out href={SOURCES.whale.href} className={`${LINK} text-[13px] font-medium`}>
                {move.amount} <span className="text-[var(--color-text-muted)]">({move.usd})</span>
              </Out>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-[var(--color-text-muted)]">
                {move.route} · {move.ago}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
