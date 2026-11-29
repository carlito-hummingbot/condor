/**
 * Dashboard > Portfolio, drawn rather than tabulated: what the account is
 * worth over a period, how the money is split between coins, and the holdings
 * behind both. Sample data from `portfolioData`; nothing is fetched, nothing
 * refreshes, and the numbers are written beside each drawing so colour is never
 * the only signal.
 */
import { useState, type ReactNode } from "react";

import {
  HOLDINGS,
  PERIODS,
  PERPS_VALUE,
  PORTFOLIO_TOTAL,
  SPOT_VALUE,
  allocationPct,
  periodChange,
  series,
  signedPct,
  usd,
  type PeriodId,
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
  const [periodId, setPeriodId] = useState<PeriodId>("7D");
  const period = PERIODS.find((p) => p.id === periodId) ?? PERIODS[0];
  const values = series(period);
  const change = periodChange(values);
  const perpsPct = Math.round((PERPS_VALUE / PORTFOLIO_TOTAL) * 100);
  const topThree = HOLDINGS.slice(0, 3).reduce((sum, h) => sum + allocationPct(h.value), 0);

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
      <Card
        title="Portfolio value"
        aside={<span className="normal-case">Sample holdings</span>}
        className="md:col-span-2 xl:col-span-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <div className="text-[34px] font-bold leading-none tracking-tight">{usd(PORTFOLIO_TOTAL)}</div>
            <div className={`mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[13px] font-semibold ${change.usd >= 0 ? UP : DOWN}`}>
              <span aria-hidden="true">{change.usd >= 0 ? "▲" : "▼"}</span>
              <span>{usd(Math.abs(change.usd))}</span>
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

        <ValueChart values={values} start={period.start} end={period.end} period={period.id} />
        <p className="sr-only">
          Portfolio value over {period.id}: from {usd(values[0])} to {usd(values[values.length - 1])}, a change of{" "}
          {signedPct(change.pct)}.
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-text-muted)]">
          <span>
            <span className="font-semibold text-[var(--color-text)]">{usd(SPOT_VALUE)}</span> spot
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <span className="font-semibold text-[var(--color-text)]">{usd(PERPS_VALUE)}</span> perps
          </span>
          <span aria-hidden="true">·</span>
          <span>{HOLDINGS.length} assets</span>
        </div>
        <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-[var(--color-text-muted)]/15" aria-hidden="true">
          <span className="h-full bg-[var(--color-primary)]" style={{ width: `${100 - perpsPct}%` }} />
          <span className="h-full bg-[var(--color-text-muted)]/45" style={{ width: `${perpsPct}%` }} />
        </div>
      </Card>

      <Card title="Allocation" className="md:col-span-1 xl:col-span-2">
        <div className="flex items-center gap-4">
          <Donut />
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
          Share of the {usd(PORTFOLIO_TOTAL)} total by value, largest first.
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
        </dl>
      </Card>

      <Card title="Your assets" className="md:col-span-1 xl:col-span-4">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <caption className="sr-only">
              Holdings: asset, units held, dollar value, share of the portfolio and 24-hour change. A gain is
              green with a plus sign, a loss red with a minus sign.
            </caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                {["Asset", "Holdings", "Value", "Allocation", "24h"].map((head, i) => (
                  <th
                    key={head}
                    scope="col"
                    className={`px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] ${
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
                  <td className="whitespace-nowrap px-2 py-2">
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
                  <td className="hidden whitespace-nowrap px-2 py-2 text-right text-[12.5px] tabular-nums text-[var(--color-text-muted)] sm:table-cell">
                    {h.qty.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right text-[12.5px] tabular-nums text-[var(--color-text)]">
                    {usd(h.value)}
                  </td>
                  <td className="hidden px-2 py-2 sm:table-cell">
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
                    className={`whitespace-nowrap px-2 py-2 text-right text-[12.5px] font-semibold tabular-nums ${
                      h.change24h === 0 ? "text-[var(--color-text-muted)]" : h.change24h > 0 ? UP : DOWN
                    }`}
                  >
                    {h.change24h === 0 ? (
                      "flat"
                    ) : (
                      <>
                        <span aria-hidden="true">{h.change24h > 0 ? "▲" : "▼"}</span> {signedPct(h.change24h)}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/** The hero line: a gold area under the value, with its own axis labels. */
function ValueChart({
  values,
  start,
  end,
  period,
}: {
  values: readonly number[];
  start: string;
  end: string;
  period: string;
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
      aria-label={`Portfolio value over ${period} (sample data)`}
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
            {usd(t)}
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

/** Value by coin: one arc per holding, sized by its share, with the total in
 *  the middle so the drawing says what it is a share of. */
function Donut() {
  const R = 56;
  const C = 2 * Math.PI * R;
  // Each slice starts where the ones before it end: the arcs are drawn as
  // dashes on one circle, so the offsets are cumulative lengths.
  const offsets = HOLDINGS.map((_, i) =>
    HOLDINGS.slice(0, i).reduce((sum, h) => sum + (h.value / PORTFOLIO_TOTAL) * C, 0),
  );
  return (
    <div className="relative h-[132px] w-[132px] shrink-0">
      <svg
        viewBox="0 0 132 132"
        className="h-full w-full"
        role="img"
        aria-label={`Allocation by value: ${HOLDINGS.map(
          (h) => `${h.symbol} ${allocationPct(h.value).toFixed(1)}%`,
        ).join(", ")}`}
      >
        <circle cx="66" cy="66" r={R} fill="none" stroke="var(--color-border)" strokeWidth="16" opacity="0.5" />
        {HOLDINGS.map((h, i) => {
          const len = (h.value / PORTFOLIO_TOTAL) * C;
          const drawn = Math.max(0, len - 2);
          return (
            <circle
              key={h.symbol}
              cx="66"
              cy="66"
              r={R}
              fill="none"
              stroke={h.color}
              strokeWidth="16"
              strokeDasharray={`${drawn} ${C - drawn}`}
              strokeDashoffset={-offsets[i]}
              transform="rotate(-90 66 66)"
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[15px] font-bold leading-none tracking-tight">{usd(PORTFOLIO_TOTAL)}</span>
        <span className="mt-0.5 text-[10.5px] uppercase tracking-wider text-[var(--color-text-muted)]">total</span>
      </div>
    </div>
  );
}
