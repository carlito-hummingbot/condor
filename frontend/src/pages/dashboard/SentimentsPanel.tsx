/**
 * Dashboard > Sentiments, as graphics instead of four text cards: the readings
 * a crypto desk actually looks at, drawn from `sentimentData` with inline SVG.
 * Nothing is fetched and nothing refreshes; every card is marked sample data,
 * and the numbers are written out beside each drawing so colour is never the
 * only signal.
 */
import type { ReactNode } from "react";

import { Gauge, Sparkline } from "./charts";
import {
  ALTCOIN_SEASON,
  DERIVATIVES,
  DOMINANCE,
  ETF_FLOWS,
  FEAR_GREED,
  STABLECOINS,
} from "./sentimentData";

const UP = "var(--color-green)";
const DOWN = "var(--color-red)";
const GRID = "var(--color-border)";
const MUTED = "var(--color-text-muted)";
const GOLD = "hsl(45 93% 47%)";

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <article className="min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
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
    <svg viewBox={`0 0 ${W} ${H}`} className="h-2.5 w-full" aria-hidden="true">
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

/** Two horizontal bars, one per side, so 182 against 96 is one glance. */
function LiquidationBars({ longUsdM, shortUsdM }: { longUsdM: number; shortUsdM: number }) {
  const max = Math.max(longUsdM, shortUsdM);
  const row = (label: string, usdM: number, color: string) => (
    <div className="flex items-center gap-2">
      <span className="w-[34px] shrink-0 text-[12px] text-[var(--color-text-muted)]">{label}</span>
      <span className="h-2 min-w-0 flex-1 rounded-full bg-[var(--color-text-muted)]/15">
        <span className="block h-2 rounded-full" style={{ width: `${(usdM / max) * 100}%`, background: color }} />
      </span>
      <span className="w-[46px] shrink-0 text-right text-[12px] tabular-nums">${usdM}M</span>
    </div>
  );
  return (
    <div
      className="mt-1 space-y-1.5"
      role="img"
      aria-label={`Liquidations in 24 hours: ${longUsdM} million dollars long, ${shortUsdM} million short`}
    >
      {row("Long", longUsdM, DOWN)}
      {row("Short", shortUsdM, UP)}
    </div>
  );
}

const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export function SentimentsPanel() {
  const fundingUp = DERIVATIVES.fundingPct >= 0;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      <Card title="Fear & Greed" aside={<span className="normal-case">Alternative.me</span>}>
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

      <Card title="Altcoin Season" aside={<span className="normal-case">top 50 vs BTC · {ALTCOIN_SEASON.window}</span>}>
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

      <Card title="Dominance" aside={<span className="normal-case">share of market cap</span>}>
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

      <Card title="Derivatives" aside={<span className="normal-case">perpetuals · 24h</span>}>
        <div className="grid grid-cols-3 gap-3">
          <div className="min-w-0">
            <div className="text-[11.5px] uppercase tracking-wide text-[var(--color-text-muted)]">Funding</div>
            <div
              className={`mt-0.5 text-[17px] font-bold tabular-nums ${fundingUp ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}`}
            >
              {fundingUp ? "+" : ""}
              {DERIVATIVES.fundingPct.toFixed(4)}%
            </div>
            <div className="text-[11.5px] text-[var(--color-text-muted)]">
              {fundingUp ? "longs pay" : "shorts pay"} · 8h
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] uppercase tracking-wide text-[var(--color-text-muted)]">Long/short</div>
            <div className="mt-0.5 text-[17px] font-bold tabular-nums">{DERIVATIVES.longShortRatio.toFixed(2)}</div>
            <div className="text-[11.5px] text-[var(--color-text-muted)]">accounts, majors</div>
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] uppercase tracking-wide text-[var(--color-text-muted)]">Open interest</div>
            <div className="mt-0.5 text-[17px] font-bold tabular-nums">${DERIVATIVES.openInterestUsdB}B</div>
            <div className="text-[11.5px] text-[var(--color-text-muted)]">BTC perp</div>
          </div>
        </div>
        <div className="mt-3 border-t border-[var(--color-border)] pt-2">
          <div className="mb-1 text-[11.5px] uppercase tracking-wide text-[var(--color-text-muted)]">
            Liquidated in 24h
          </div>
          <LiquidationBars longUsdM={DERIVATIVES.liqLongUsdM} shortUsdM={DERIVATIVES.liqShortUsdM} />
        </div>
      </Card>

      <Card
        title="Bitcoin ETF flows"
        aside={<span className="normal-case">net ${ETF_FLOWS.totalUsdM.toLocaleString("en-US")}M · 14d</span>}
      >
        <FlowBars days={ETF_FLOWS.days} />
        <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
          Daily net flow into US spot Bitcoin ETFs, millions of dollars. Green in, red out.
        </p>
      </Card>

      <Card title="Stablecoin supply" aside={<span className="normal-case">all chains</span>}>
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
