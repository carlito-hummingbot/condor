/**
 * Dashboard > Sentiments, as graphics instead of four text cards: the readings
 * a crypto desk actually looks at, drawn from `sentimentData` with inline SVG.
 * Nothing is fetched and nothing refreshes; every card is marked sample data,
 * and the numbers are written out beside each drawing so colour is never the
 * only signal.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Gauge, Sparkline } from "./charts";
import { heatmapTiles } from "./heatmap";
import {
  ALTCOIN_SEASON,
  CRYPTO_MCAP,
  DOMINANCE,
  ETF_FLOWS,
  FEAR_GREED,
  FUNDING,
  HEATMAP,
  LIQUIDATIONS,
  LONG_SHORT,
  STABLECOINS,
} from "./sentimentData";

const UP = "var(--color-green)";
const DOWN = "var(--color-red)";
const GRID = "var(--color-border)";
const MUTED = "var(--color-text-muted)";
const GOLD = "hsl(45 93% 47%)";

function Card({
  title,
  aside,
  className = "",
  children,
}: {
  title: string;
  aside?: ReactNode;
  /** Where the card sits in the six-column grid the panel lays out. */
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

/** The headline reading of a card: one big number and what it means. */
function Reading({ value, unit, label, tone }: { value: string; unit?: string; label: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-1">
        <span className={`text-[26px] font-bold leading-none tracking-tight ${tone ?? ""}`}>{value}</span>
        {unit ? <span className="text-[12.5px] text-[var(--color-text-muted)]">{unit}</span> : null}
      </div>
      <div className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">{label}</div>
    </div>
  );
}

/**
 * A 0–100 scale with a marked line: the Altcoin Season index and where the
 * altseason cut (75) sits. The fill stops before the mark, so the gap between
 * "where we are" and "altseason" is the point of the drawing.
 */
function ThresholdBar({ value, threshold }: { value: number; threshold: number }) {
  const W = 300;
  const H = 30;
  const left = 2;
  const right = 2;
  const barY = 8;
  const barH = 8;
  const x = (v: number) => left + (v / 100) * (W - left - right);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Altcoin season index ${value} out of 100; altseason starts at ${threshold}`}
    >
      <rect x={left} y={barY} width={W - left - right} height={barH} rx="4" fill={GRID} />
      <rect x={left} y={barY} width={x(value) - left} height={barH} rx="4" fill={GOLD} />
      <line x1={x(threshold)} x2={x(threshold)} y1={barY - 5} y2={barY + barH + 5} stroke="var(--color-text)" strokeWidth="1.5" strokeDasharray="2 2" />
      <text x={x(threshold)} y={H} textAnchor="middle" fontSize="10.5" fill={MUTED}>
        {threshold} altseason
      </text>
      <text x={left} y={H} textAnchor="start" fontSize="10.5" fill={MUTED}>
        0
      </text>
      <text x={W - right} y={H} textAnchor="end" fontSize="10.5" fill={MUTED}>
        100
      </text>
    </svg>
  );
}

/** One bar split into the shares of the market: BTC, ETH, the rest. */
function StackedBar({ parts }: { parts: readonly { name: string; share: number; color: string }[] }) {
  const W = 300;
  const H = 12;
  // Each segment starts where the shares before it end.
  const offsets = parts.map((_, i) => (parts.slice(0, i).reduce((sum, p) => sum + p.share, 0) / 100) * W);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-2.5 w-full" preserveAspectRatio="none" aria-hidden="true">
      {parts.map((p, i) => (
        <rect
          key={p.name}
          x={offsets[i]}
          y="0"
          width={(p.share / 100) * W}
          height={H}
          fill={p.color}
          rx="2"
        />
      ))}
    </svg>
  );
}

/** Daily net flows: green above the zero line for money in, red below for out. */
function FlowBars({ days }: { days: readonly { day: string; usdM: number }[] }) {
  const W = 420;
  const H = 108;
  const left = 30;
  const right = 4;
  const top = 8;
  const bottom = 20;
  const hi = Math.max(...days.map((d) => d.usdM), 0);
  const lo = Math.min(...days.map((d) => d.usdM), 0);
  const y = (v: number) => top + ((hi - v) / (hi - lo || 1)) * (H - top - bottom);
  const slot = (W - left - right) / days.length;
  const bw = slot * 0.6;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Bitcoin ETF daily net flows, last ${days.length} days, millions of dollars`}
    >
      <line x1={left} x2={W - right} y1={y(0)} y2={y(0)} stroke={MUTED} strokeWidth="1" opacity="0.6" />
      <text x={left - 4} y={y(0) + 3.5} textAnchor="end" fontSize="10" fill={MUTED}>
        0
      </text>
      {days.map((d, i) => {
        const x = left + i * slot + (slot - bw) / 2;
        return (
          <rect
            key={d.day}
            x={x}
            y={d.usdM >= 0 ? y(d.usdM) : y(0)}
            width={bw}
            height={Math.abs(y(d.usdM) - y(0))}
            rx="1.5"
            fill={d.usdM >= 0 ? UP : DOWN}
          />
        );
      })}
      {days.map((d, i) =>
        i % 3 === 0 ? (
          <text key={d.day} x={left + i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize="10" fill={MUTED}>
            {d.day.split(" ")[0]}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/**
 * The coin heatmap: each coin's tile sized by market cap and tinted by its 24h
 * move, so a glance shows whether the market is up and which names lead it.
 * Tints are capped well below the text colour's contrast, and every tile also
 * carries its symbol and signed percentage, so colour is never the only signal.
 */
function Heatmap() {
  // A phone-width map can only carry the biggest names legibly, so it shows the
  // top eight; the same colours, legend and tooltips apply.
  const box = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 480));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const coins = narrow ? HEATMAP.slice(0, 8) : HEATMAP;
  const tiles = heatmapTiles(coins);
  const biggest = [...coins].sort((a, b) => b.change24h - a.change24h)[0];
  const worst = [...coins].sort((a, b) => a.change24h - b.change24h)[0];
  const tint = (change: number) => {
    const strength = 12 + Math.min(Math.abs(change) / 8, 1) * 40;
    const base = change >= 0 ? UP : DOWN;
    return `color-mix(in srgb, ${base} ${strength.toFixed(0)}%, var(--color-surface))`;
  };
  return (
    <>
      <div
        ref={box}
        className="relative h-[260px] w-full overflow-hidden rounded-lg sm:h-[360px]"
        role="img"
        aria-label={`Coin heatmap of ${coins.length} coins by market cap, coloured by 24 hour change. Best ${biggest.sym} ${biggest.change24h} percent, worst ${worst.sym} ${worst.change24h} percent.`}
      >
        {tiles.map((t) => (
          <div
            key={t.sym}
            className="absolute p-[2px]"
            style={{
              left: `${t.x * 100}%`,
              top: `${t.y * 100}%`,
              width: `${t.w * 100}%`,
              height: `${t.h * 100}%`,
            }}
          >
            {/* A short tile loses the second line, a sliver its number too: the
                tooltip still names it, and the legend names the best and worst. */}
            <div
              className="flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[3px] px-px"
              style={{ background: tint(t.change24h) }}
              title={`${t.sym} ${t.change24h >= 0 ? "+" : ""}${t.change24h.toFixed(1)}% · $${t.mcapB}B`}
            >
              <span
                className={`truncate font-bold leading-none ${t.h >= 0.11 ? "text-[11.5px] sm:text-[13px]" : "text-[9.5px]"}`}
              >
                {t.sym}
              </span>
              {t.h >= 0.11 ? (
                <span className="truncate text-[10.5px] leading-tight tabular-nums sm:text-[12px] mt-0.5">
                  {t.change24h >= 0 ? "+" : ""}
                  {t.change24h.toFixed(1)}%
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: DOWN }} /> down
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: UP }} /> up
        </span>
        <span>tile size = market cap</span>
        <span>
          best {biggest.sym} <b className="text-[var(--color-green-strong)]">+{biggest.change24h}%</b> · worst{" "}
          {worst.sym} <b className="text-[var(--color-red)]">{worst.change24h}%</b>
        </span>
      </div>
    </>
  );
}

/**
 * Funding at a glance: the current rate on a scale from "shorts pay" through
 * zero to "longs pay", with the last seven settlements under it. Positive is
 * green and negative red, and both are written out as signed numbers.
 */
function FundingScale() {
  const W = 300;
  const H = 34;
  const x = (v: number) => ((v + FUNDING.range) / (FUNDING.range * 2)) * W;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Funding rate ${FUNDING.pct} percent per 8 hours, ${FUNDING.pct >= 0 ? "longs pay shorts" : "shorts pay longs"}`}
    >
      <rect x="0" y="8" width={W / 2} height="8" rx="4" fill={DOWN} opacity="0.35" />
      <rect x={W / 2} y="8" width={W / 2} height="8" rx="4" fill={UP} opacity="0.35" />
      <line x1={x(0)} x2={x(0)} y1="4" y2="20" stroke={MUTED} strokeWidth="1.5" />
      <circle cx={x(FUNDING.pct)} cy="12" r="5.5" fill="var(--color-text)" />
      <text x="0" y={H - 2} fontSize="10.5" fill={MUTED}>
        −{FUNDING.range}%
      </text>
      <text x={W} y={H - 2} textAnchor="end" fontSize="10.5" fill={MUTED}>
        +{FUNDING.range}%
      </text>
      <text x={W / 2} y={H - 2} textAnchor="middle" fontSize="10.5" fill={MUTED}>
        0
      </text>
    </svg>
  );
}

/**
 * Total market cap over a month: a filled line with three value gridlines, so a
 * glance says whether the whole market is climbing. Gold, like the Portfolio
 * hero, because it is the one card here about the market rather than a coin.
 */
function MarketCapChart({ values, days }: { values: readonly number[]; days: readonly string[] }) {
  const W = 300;
  const H = 108;
  const left = 30;
  const right = 4;
  const top = 8;
  const bottom = 16;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const x = (i: number) => left + (i / (values.length - 1)) * (W - left - right);
  const y = (v: number) => top + ((max - v) / (max - min || 1)) * (H - top - bottom);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1)},${H - bottom} L${left},${H - bottom} Z`;
  const ticks = [max, (max + min) / 2, min];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-2 h-auto w-full"
      role="img"
      aria-label={`Total crypto market cap over ${values.length} days: ${min} to ${max} trillion dollars, now ${values[values.length - 1]}`}
    >
      <defs>
        <linearGradient id="sentiments-mcap-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={GOLD} stopOpacity="0.28" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
          <text x={left - 4} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill={MUTED}>
            ${t.toFixed(1)}T
          </text>
        </g>
      ))}
      <path d={area} fill="url(#sentiments-mcap-fill)" />
      <path d={line} fill="none" stroke={GOLD} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {days.map((label, i) => (
        <text
          key={label}
          x={left + (i / (days.length - 1)) * (W - left - right)}
          y={H - 4}
          textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}
          fontSize="9.5"
          fill={MUTED}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}

/** The last seven funding settlements: green days the longs paid, red the shorts. */
function FundingDays() {
  const values = FUNDING.history;
  const max = Math.max(...values.map(Math.abs));
  return (
    <div className="mt-1 flex items-end gap-1" aria-hidden="true">
      {values.map((v, i) => (
        <div key={FUNDING.days[i]} className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
          <span
            className="w-full rounded-[2px]"
            style={{
              height: `${Math.max(3, (Math.abs(v) / max) * 26)}px`,
              background: v >= 0 ? UP : DOWN,
            }}
          />
          <span className="text-[10px] text-[var(--color-text-muted)]">{FUNDING.days[i]}</span>
        </div>
      ))}
    </div>
  );
}

/** Longs against shorts as one split bar, with the ratio beside it. */
function LongShortSplit() {
  return (
    <>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full"
        role="img"
        aria-label={`Long ${LONG_SHORT.longPct} percent, short ${LONG_SHORT.shortPct} percent, a ratio of ${LONG_SHORT.ratio}`}
      >
        <span className="h-full" style={{ width: `${LONG_SHORT.longPct}%`, background: UP }} />
        <span className="h-full" style={{ width: `${LONG_SHORT.shortPct}%`, background: DOWN }} />
      </div>
      <div className="mt-1 flex justify-between text-[11.5px]">
        <span>
          Long <b className="tabular-nums">{LONG_SHORT.longPct}%</b>
        </span>
        <span className="text-[var(--color-text-muted)]">ratio {LONG_SHORT.ratio.toFixed(2)}</span>
        <span>
          Short <b className="tabular-nums">{LONG_SHORT.shortPct}%</b>
        </span>
      </div>
    </>
  );
}

/** 24 hours of liquidations: one bar per side, and the last seven days under it. */
function LiquidationGraphic() {
  const max = Math.max(LIQUIDATIONS.longUsdM, LIQUIDATIONS.shortUsdM);
  const row = (label: string, usdM: number, color: string) => (
    <div className="flex items-center gap-2">
      <span className="w-[38px] shrink-0 text-[12px] text-[var(--color-text-muted)]">{label}</span>
      <span className="h-3.5 min-w-0 flex-1 rounded-full bg-[var(--color-text-muted)]/15">
        <span className="block h-3.5 rounded-full" style={{ width: `${(usdM / max) * 100}%`, background: color }} />
      </span>
      <span className="w-[54px] shrink-0 text-right text-[12.5px] font-semibold tabular-nums">${usdM}M</span>
    </div>
  );
  const dayMax = Math.max(...LIQUIDATIONS.history);
  return (
    <>
      <div
        className="space-y-1.5"
        role="img"
        aria-label={`Liquidated in 24 hours: ${LIQUIDATIONS.longUsdM} million dollars long, ${LIQUIDATIONS.shortUsdM} million short, ${LIQUIDATIONS.longUsdM + LIQUIDATIONS.shortUsdM} million in total`}
      >
        {row("Long", LIQUIDATIONS.longUsdM, DOWN)}
        {row("Short", LIQUIDATIONS.shortUsdM, UP)}
      </div>
      <div className="mt-2 flex items-end gap-1" aria-hidden="true">
        {LIQUIDATIONS.history.map((v, i) => (
          <div key={LIQUIDATIONS.days[i]} className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
            <span
              className="w-full rounded-[2px]"
              style={{
                height: `${Math.max(3, (v / dayMax) * 26)}px`,
                background: i === LIQUIDATIONS.history.length - 1 ? "var(--color-text-muted)" : GRID,
              }}
            />
            <span className="text-[10px] text-[var(--color-text-muted)]">{LIQUIDATIONS.days[i]}</span>
          </div>
        ))}
      </div>
    </>
  );
}

const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export function SentimentsPanel() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
      {/* The market at a glance, across the top, then mood, then the trader's own
          numbers, then the money coming in. */}
      <Card
        title="Coin heatmap"
        aside={<span className="normal-case">24h change · market cap</span>}
        className="md:col-span-2 xl:col-span-6"
      >
        <Heatmap />
      </Card>

      <Card
        title="Fear & Greed"
        aside={<span className="normal-case">Alternative.me</span>}
        className="xl:col-span-3"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Reading
            value={String(FEAR_GREED.value)}
            unit="/ 100"
            label={FEAR_GREED.label}
            tone={FEAR_GREED.value < 25 ? "text-[var(--color-red)]" : ""}
          />
          <Gauge value={FEAR_GREED.value} />
        </div>
        <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
          Yesterday {FEAR_GREED.yesterday} · last week {FEAR_GREED.lastWeek}
        </p>
      </Card>

      <Card
        title="Altcoin Season"
        aside={<span className="normal-case">top 50 vs BTC · {ALTCOIN_SEASON.window}</span>}
        className="xl:col-span-3"
      >
        <div className="mb-2 flex items-baseline gap-2">
          <Reading
            value={String(ALTCOIN_SEASON.value)}
            unit="/ 100"
            label={ALTCOIN_SEASON.value >= ALTCOIN_SEASON.altseason ? "Altseason" : "Bitcoin season"}
          />
        </div>
        <ThresholdBar value={ALTCOIN_SEASON.value} threshold={ALTCOIN_SEASON.altseason} />
        <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
          {ALTCOIN_SEASON.value} of the top coins beat Bitcoin over {ALTCOIN_SEASON.window}. Above{" "}
          {ALTCOIN_SEASON.altseason} is altseason.
        </p>
      </Card>

      <Card
        title="Dominance"
        aside={<span className="normal-case">share of market cap</span>}
        className="md:col-span-2 xl:col-span-6"
      >
        <div className="flex items-center justify-between gap-3">
          {/* The two shares in one column, so they can be compared by eye. */}
          <div className="space-y-2">
            <div className="flex items-baseline gap-2">
              <span className="w-[30px] text-[13px] font-semibold">BTC</span>
              <span className="text-[19px] font-bold leading-none tabular-nums">{pct(DOMINANCE.btc)}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="w-[30px] text-[13px] font-semibold">ETH</span>
              <span className="text-[19px] font-bold leading-none tabular-nums">{pct(DOMINANCE.eth)}</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <Sparkline values={DOMINANCE.btcTrend} />
            <span className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">BTC.D · 14 days</span>
          </div>
        </div>
        <div className="mt-2.5">
          <StackedBar
            parts={[
              { name: "BTC", share: DOMINANCE.btc, color: GOLD },
              { name: "ETH", share: DOMINANCE.eth, color: "hsl(220 70% 60%)" },
              { name: "Others", share: DOMINANCE.others, color: "var(--color-text-muted)" },
            ]}
          />
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-[var(--color-text-muted)]">
            <span>BTC {pct(DOMINANCE.btc)}</span>
            <span>ETH {pct(DOMINANCE.eth)}</span>
            <span>Others {pct(DOMINANCE.others)}</span>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-[var(--color-text-muted)]">
          Total market cap ${DOMINANCE.mcapUsdT.toFixed(2)}T ·{" "}
          <span className="text-[var(--color-red)]">{pct(DOMINANCE.mcapChangePct)}</span> in 24h
        </p>
      </Card>

      <Card
        title="Funding"
        aside={<span className="normal-case">perpetuals · 8h</span>}
        className="xl:col-span-2"
      >
        <Reading
          value={`${FUNDING.pct >= 0 ? "+" : ""}${FUNDING.pct.toFixed(4)}%`}
          label={FUNDING.pct >= 0 ? "longs pay shorts" : "shorts pay longs"}
          tone={FUNDING.pct >= 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}
        />
        <div className="mt-2">
          <FundingScale />
          <div className="mt-1 flex justify-between text-[11.5px] text-[var(--color-text-muted)]">
            <span>shorts pay</span>
            <span>longs pay</span>
          </div>
          <FundingDays />
          <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
            7 settlements · open interest ${FUNDING.openInterestUsdB}B
          </p>
        </div>
      </Card>

      <Card
        title="Long/short"
        aside={<span className="normal-case">accounts · majors</span>}
        className="xl:col-span-2"
      >
        <Reading
          value={LONG_SHORT.ratio.toFixed(2)}
          label="longs for every short"
          tone="text-[var(--color-green-strong)]"
        />
        <div className="mt-2">
          <LongShortSplit />
          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="flex flex-col items-start">
              <Sparkline values={LONG_SHORT.trend} />
              <span className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">ratio · 7 days</span>
            </div>
            <p className="text-right text-[11.5px] text-[var(--color-text-muted)]">
              Momentum, or a crowd to fade.
            </p>
          </div>
        </div>
      </Card>

      <Card
        title="24h liquidations"
        aside={<span className="normal-case">perps · all venues</span>}
        className="md:col-span-2 xl:col-span-2"
      >
        <Reading
          value={`$${LIQUIDATIONS.longUsdM + LIQUIDATIONS.shortUsdM}M`}
          label="forced out in 24 hours"
        />
        <div className="mt-2">
          <LiquidationGraphic />
          <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
            Longs {Math.round((LIQUIDATIONS.longUsdM / (LIQUIDATIONS.longUsdM + LIQUIDATIONS.shortUsdM)) * 100)}% of
            it · 7 days shown, today darkest
          </p>
        </div>
      </Card>

      <Card
        title="Bitcoin ETF flows"
        aside={<span className="normal-case">net ${ETF_FLOWS.totalUsdM.toLocaleString("en-US")}M · 14d</span>}
        className="xl:col-span-2"
      >
        <FlowBars days={ETF_FLOWS.days} />
        <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
          Daily net flow into US spot Bitcoin ETFs, millions of dollars. Green in, red out.
        </p>
      </Card>

      <Card
        title="Crypto market cap"
        aside={<span className="normal-case">30 days · all coins</span>}
        className="md:col-span-2 xl:col-span-2"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Reading value={`$${CRYPTO_MCAP.totalUsdT.toFixed(2)}T`} label="Total, all coins" />
          <span className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
            <b className="tabular-nums text-[var(--color-red)]">
              {pct(CRYPTO_MCAP.change24hPct)} 24h
            </b>
            <span className="text-[var(--color-text-muted)]">
              <b className="tabular-nums text-[var(--color-green-strong)]">
                +{CRYPTO_MCAP.change30dPct.toFixed(1)}%
              </b>{" "}
              30d
            </span>
          </span>
        </div>
        <MarketCapChart values={CRYPTO_MCAP.trend} days={CRYPTO_MCAP.days} />
        <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
          The whole market, not one coin: up {CRYPTO_MCAP.change30dPct.toFixed(1)}% over the month, down{" "}
          {Math.abs(CRYPTO_MCAP.change24hPct).toFixed(1)}% today.
        </p>
      </Card>

      <Card
        title="Stablecoin supply"
        aside={<span className="normal-case">all chains</span>}
        className="md:col-span-2 xl:col-span-2"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <Reading
              value={`$${STABLECOINS.supplyUsdB.toFixed(1)}B`}
              label={`${STABLECOINS.changePct7d >= 0 ? "+" : ""}${STABLECOINS.changePct7d.toFixed(1)}% in 7 days`}
              tone=""
            />
          </div>
          <div className="flex flex-col items-end">
            <Sparkline values={STABLECOINS.trend} />
            <span className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">12 days</span>
          </div>
        </div>
        <div className="mt-2.5 space-y-1">
          {STABLECOINS.top.map((c) => (
            <div key={c.name} className="flex items-baseline justify-between gap-2 text-[12px]">
              <span className="text-[var(--color-text-muted)]">{c.name}</span>
              <span className="tabular-nums">{c.share}% of supply</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
