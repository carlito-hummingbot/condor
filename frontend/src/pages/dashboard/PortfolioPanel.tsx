/**
 * Dashboard > Portfolio, drawn rather than tabulated: what the account is
 * worth over a period, how the money is split between coins, and the holdings
 * behind both. Sample data from `portfolioData`; nothing is fetched, nothing
 * refreshes, and the numbers are written beside each drawing so colour is never
 * the only signal.
 */
import { useState, type ReactNode } from "react";

import { balanceText, useHideBalances } from "./balances";
import { Money } from "./Money";

import {
  EXCHANGES,
  HOLDINGS,
  PERIODS,
  PERPS_VALUE,
  PORTFOLIO_TOTAL,
  SPOT_VALUE,
  allocationPct,
  periodChange,
  priceLabel,
  series,
  signedPct,
  usd,
  venuePct,
  type PeriodId,
  type VenueSlice,
} from "./portfolioData";

const UP = "text-[var(--color-green)]";
const DOWN = "text-[var(--color-red)]";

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

export function PortfolioPanel() {
  // Holdings, values and totals are balances; unit prices and percentages are
  // not, so they stay readable while the rest is masked.
  const hideBalances = useHideBalances();
  const [periodId, setPeriodId] = useState<PeriodId>("7D");
  const period = PERIODS.find((p) => p.id === periodId) ?? PERIODS[0];
  const values = series(period);
  const change = periodChange(values);
  const perpsPct = Math.round((PERPS_VALUE / PORTFOLIO_TOTAL) * 100);
  const topThree = HOLDINGS.slice(0, 3).reduce((sum, h) => sum + allocationPct(h.value), 0);
  const largestVenue = EXCHANGES.reduce((big, v) => (v.total > big.total ? v : big), EXCHANGES[0]);

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
      <Card
        title="Portfolio value"
        aside={<span className="normal-case">Sample holdings</span>}
        className="md:col-span-2 xl:col-span-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <div className="text-[34px] font-bold leading-none tracking-tight">
              <Money>{usd(PORTFOLIO_TOTAL)}</Money>
            </div>
            <div className={`mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[13px] font-semibold ${change.usd >= 0 ? UP : DOWN}`}>
              <span aria-hidden="true">{change.usd >= 0 ? "▲" : "▼"}</span>
              <span>
                <Money>{usd(Math.abs(change.usd))}</Money>
              </span>
              <span>{signedPct(change.pct)}</span>
              <span className="font-normal text-[var(--color-text-muted)]">
                over {period.id.toLowerCase()}
              </span>
            </div>
          </div>
          <div role="group" aria-label="Chart period" className="flex gap-1">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === periodId}
                onClick={() => setPeriodId(p.id)}
                className={
                  p.id === periodId
                    ? "h-7 rounded-md border border-[var(--color-primary)]/55 bg-[var(--color-primary)]/12 px-2.5 text-[12px] font-semibold text-[var(--color-primary)]"
                    : "h-7 rounded-md border border-[var(--color-border)] px-2.5 text-[12px] text-[var(--color-text-muted)] hover:border-[var(--color-border-hover)] hover:text-[var(--color-text)]"
                }
              >
                {p.id}
              </button>
            ))}
          </div>
        </div>

        <ValueChart
          values={values}
          start={period.start}
          end={period.end}
          period={period.id}
          hideMoney={hideBalances}
        />
        <p className="sr-only">
          Portfolio value over {period.id}: from {balanceText(usd(values[0]), hideBalances)} to{" "}
          {balanceText(usd(values[values.length - 1]), hideBalances)}, a change of {signedPct(change.pct)}.
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-text-muted)]">
          <span>
            <span className="font-semibold text-[var(--color-text)]">
              <Money>{usd(SPOT_VALUE)}</Money>
            </span>{" "}
            spot
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="font-semibold text-[var(--color-text)]">
              <Money>{usd(PERPS_VALUE)}</Money>
            </span>{" "}
            perps
          </span>
          <span aria-hidden="true">·</span>
          <span>{HOLDINGS.length} assets</span>
        </div>
        <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-[var(--color-text-muted)]/15" aria-hidden="true">
          <span className="h-full bg-[var(--color-primary)]" style={{ width: `${100 - perpsPct}%` }} />
          <span className="h-full bg-[var(--color-text-muted)]/45" style={{ width: `${perpsPct}%` }} />
        </div>
      </Card>

      <Card title="Overall Allocation" className="md:col-span-1 xl:col-span-2">
        <div className="flex items-center gap-4">
          <Donut slices={HOLDINGS} total={PORTFOLIO_TOTAL} caption="total" />
          <ul className="min-w-0 flex-1 list-none p-0 text-[12.5px]">
            {HOLDINGS.map((h) => (
              <li key={h.symbol} className="flex items-baseline gap-2 py-[3px]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: h.color }}
                />
                <span className="min-w-[38px] font-medium text-[var(--color-text)]">{h.symbol}</span>
                <span className="ml-auto tabular-nums text-[var(--color-text-muted)]">
                  {allocationPct(h.value).toFixed(1)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-[var(--color-text-muted)]">
          Share of the {balanceText(usd(PORTFOLIO_TOTAL), hideBalances)} total by value, largest first.
        </p>
        <dl className="mt-2 space-y-1 border-t border-[var(--color-border)] pt-2 text-[12px]">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-text-muted)]">Top three</dt>
            <dd className="font-medium tabular-nums">
              {topThree.toFixed(1)}% · {HOLDINGS.slice(0, 3).map((h) => h.symbol).join(", ")}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-text-muted)]">Up in 24h</dt>
            <dd className="font-medium tabular-nums">
              {HOLDINGS.filter((h) => h.change24h > 0).length} of {HOLDINGS.length}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-text-muted)]">Largest venue</dt>
            <dd className="font-medium tabular-nums">
              {largestVenue.name} {((largestVenue.total / PORTFOLIO_TOTAL) * 100).toFixed(1)}%
            </dd>
          </div>
        </dl>
      </Card>

      <Card title="Your assets" className="md:col-span-1 xl:col-span-4">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <caption className="sr-only">
              Holdings: asset, price per unit, units held, dollar value, share of the portfolio and 24-hour
              change. A gain is green with a plus sign, a loss red with a minus sign.
            </caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                {["Asset", "Price", "Holdings", "Value", "Allocation", "24h"].map((head, i) => (
                  <th
                    key={head}
                    scope="col"
                    className={`px-1.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] sm:px-2 ${
                      i === 0 ? "text-left" : "text-right"
                    } ${head === "Holdings" || head === "Allocation" ? "hidden sm:table-cell" : ""}`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOLDINGS.map((h) => (
                <tr key={h.symbol} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="whitespace-nowrap px-1.5 py-2 sm:px-2">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 items-center justify-center rounded-md text-[9.5px] font-bold"
                        style={{ backgroundColor: `color-mix(in srgb, ${h.color} 22%, transparent)`, color: h.color }}
                      >
                        {h.symbol.slice(0, 3)}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium leading-tight text-[var(--color-text)]">
                          {h.name}
                        </span>
                        <span className="hidden text-[11px] leading-tight text-[var(--color-text-muted)] sm:block">
                          {h.symbol}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right text-[12.5px] tabular-nums text-[var(--color-text-muted)] sm:px-2">
                    {priceLabel(h.price)}
                  </td>
                  <td className="hidden whitespace-nowrap px-1.5 py-2 text-right text-[12.5px] tabular-nums text-[var(--color-text-muted)] sm:table-cell sm:px-2">
                    {h.qty.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right text-[12.5px] tabular-nums text-[var(--color-text)] sm:px-2">
                    <Money>{usd(h.value)}</Money>
                  </td>
                  <td className="hidden px-1.5 py-2 sm:table-cell sm:px-2">
                    <span className="flex items-center justify-end gap-2">
                      <span aria-hidden="true" className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-[var(--color-text-muted)]/15 sm:block">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${allocationPct(h.value)}%`, backgroundColor: h.color }}
                        />
                      </span>
                      <span className="w-11 text-right text-[12.5px] tabular-nums text-[var(--color-text-muted)]">
                        {allocationPct(h.value).toFixed(1)}%
                      </span>
                    </span>
                  </td>
                  <td
                    className={`whitespace-nowrap px-1.5 py-2 text-right text-[12.5px] font-semibold tabular-nums sm:px-2 ${
                      h.change24h === 0 ? "text-[var(--color-text-muted)]" : h.change24h > 0 ? UP : DOWN
                    }`}
                  >
                    {h.change24h === 0 ? (
                      "flat"
                    ) : (
                      <>
                        <span aria-hidden="true" className="hidden sm:inline">
                          {h.change24h > 0 ? "▲" : "▼"}
                        </span>{" "}
                        {signedPct(h.change24h)}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {EXCHANGES.map((venue) => (
        <Card
          key={venue.id}
          title={venue.name}
          aside={<span className="normal-case">Sample venue</span>}
          className="md:col-span-1 xl:col-span-2"
        >
          <div className="flex items-center gap-3">
            <Donut slices={venue.slices} total={venue.total} caption={venue.name} size="sm" />
            <ul className="min-w-0 flex-1 list-none p-0 text-[12px]">
              {venue.slices.map((slice) => (
                <li key={slice.symbol} className="flex items-baseline gap-2 py-[2px]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="min-w-[34px] font-medium text-[var(--color-text)]">{slice.symbol}</span>
                  <span className="ml-auto tabular-nums text-[var(--color-text-muted)]">
                    {venuePct(venue, slice.value).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-[var(--color-text-muted)]">
            {balanceText(usd(venue.total), hideBalances)} on {venue.name},{" "}
            {((venue.total / PORTFOLIO_TOTAL) * 100).toFixed(1)}% of the portfolio.
          </p>
        </Card>
      ))}
    </div>
  );
}

/** The hero line: a gold area under the value, with its own axis labels. */
function ValueChart({
  values,
  start,
  end,
  period,
  hideMoney = false,
}: {
  values: readonly number[];
  start: string;
  end: string;
  period: string;
  /** Balances are hidden: the value axis reads the mask, not the dollars. */
  hideMoney?: boolean;
}) {
  const W = 620;
  const H = 176;
  const left = 54;
  const top = 14;
  const bottom = 26;
  const hi = Math.max(...values);
  const lo = Math.min(...values);
  const span = hi - lo || 1;
  const x = (i: number) => left + (i / (values.length - 1)) * (W - left - 2);
  const y = (v: number) => top + ((hi - v) / span) * (H - top - bottom);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1).toFixed(1)},${H - bottom} L${left},${H - bottom} Z`;
  const ticks = [hi, (hi + lo) / 2, lo];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 h-auto w-full"
      role="img"
      aria-label={
        hideMoney ? `Portfolio value over ${period}, amounts hidden` : `Portfolio value over ${period}`
      }
    >
      <defs>
        <linearGradient id="portfolio-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} y1={y(t)} x2={W} y2={y(t)} stroke="var(--color-border)" strokeWidth="1" strokeDasharray="3 4" />
          <text
            x="0"
            y={y(t) + 3.5}
            fontSize="10"
            fill="var(--color-text-muted)"
            className="hidden sm:block"
          >
            {hideMoney ? "$ ••••" : usd(t)}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#portfolio-area)" />
      <path d={line} fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <text x={left} y={H - 8} fontSize="10" fill="var(--color-text-muted)" className="hidden sm:block">
        {start}
      </text>
      <text x={W} y={H - 8} fontSize="10" fill="var(--color-text-muted)" textAnchor="end" className="hidden sm:block">
        {end}
      </text>
    </svg>
  );
}

/** Value by coin: one arc per slice, sized by its share of `total`, with the
 *  total in the middle so the drawing says what it is a share of. The overall
 *  card passes the whole portfolio, an exchange card its own holdings. */
function Donut({
  slices,
  total,
  caption,
  size = "md",
}: {
  slices: readonly VenueSlice[];
  total: number;
  caption: string;
  size?: "md" | "sm";
}) {
  const box = size === "sm" ? 104 : 132;
  const centre = box / 2;
  const R = size === "sm" ? 43 : 56;
  const C = 2 * Math.PI * R;
  // Each slice starts where the ones before it end: the arcs are drawn as
  // dashes on one circle, so the offsets are cumulative lengths.
  const offsets = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + (s.value / total) * C, 0));
  return (
    <div className={`relative shrink-0 ${size === "sm" ? "h-[104px] w-[104px]" : "h-[132px] w-[132px]"}`}>
      <svg
        viewBox={`0 0 ${box} ${box}`}
        className="h-full w-full"
        role="img"
        aria-label={`Allocation by value: ${slices
          .map((s) => `${s.symbol} ${((s.value / total) * 100).toFixed(1)}%`)
          .join(", ")}`}
      >
        <circle
          cx={centre}
          cy={centre}
          r={R}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="16"
          opacity="0.5"
        />
        {slices.map((slice, i) => {
          const len = (slice.value / total) * C;
          const drawn = Math.max(0, len - 2);
          return (
            <circle
              key={slice.symbol}
              cx={centre}
              cy={centre}
              r={R}
              fill="none"
              stroke={slice.color}
              strokeWidth="16"
              strokeDasharray={`${drawn} ${C - drawn}`}
              strokeDashoffset={-offsets[i]}
              transform={`rotate(-90 ${centre} ${centre})`}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-bold leading-none tracking-tight ${size === "sm" ? "text-[12.5px]" : "text-[15px]"}`}>
          <Money>{usd(total)}</Money>
        </span>
        <span className="mt-0.5 max-w-[92px] truncate text-[9.5px] uppercase tracking-wider text-[var(--color-text-muted)]">
          {caption}
        </span>
      </div>
    </div>
  );
}
