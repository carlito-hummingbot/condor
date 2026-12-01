/**
 * Number body for Live Bots cards on Dashboard home and Learn.
 * Layout follows strategyType: Market Making, LP, Directional (+ Win rate /
 * Max DD), or the classic rows for other styles.
 */

import type { StrategyType } from "@/pages/build/types";

import { useHideBalances } from "./balances";
import { MiniPriceChart } from "./charts";
import { Money } from "./Money";
import {
  PRICE_DAYS,
  type DirectionalMetrics,
  type LpMetrics,
  type MmMetrics,
} from "./sampleData";

export type { DirectionalMetrics, LpMetrics, MmMetrics };

export type LiveBotBodyProps = {
  strategyType: StrategyType;
  exchange: string;
  pair: string;
  volume: number;
  agentStarted: string;
  totalRuntime: string;
  pnl: number;
  pnlPct: number;
  realized: number;
  unrealized: number;
  filledOrders: number;
  pnlSeries: readonly number[];
  mm?: MmMetrics;
  lp?: LpMetrics;
  directional?: DirectionalMetrics;
};

const toned = (value: number) =>
  value >= 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]";
const signed = (value: number, places = 2) =>
  `${value < 0 ? "−" : "+"}${Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })}`;
const usd = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;
const usdMoney = (value: number, places = 2) =>
  `${value < 0 ? "−" : "+"}$${Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })}`;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] py-2.5 text-[14.5px]">
      <dt className="shrink-0 text-[var(--color-text-muted)]">{label}</dt>
      <dd className="m-0 min-w-0 text-right font-semibold">{children}</dd>
    </div>
  );
}

function InventoryBar({ basePct }: { basePct: number }) {
  const clamped = Math.min(100, Math.max(0, basePct));
  return (
    <div className="border-t border-[var(--color-border)] pt-2 pb-1" aria-label="Inventory">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
        <span>Inventory</span>
        <span className="tabular-nums normal-case tracking-normal">
          Base {clamped.toFixed(0)}% · Quote {(100 - clamped).toFixed(0)}%
        </span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-[var(--color-surface-hover)]">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[var(--color-primary)]/70"
          style={{ width: `${clamped}%` }}
        />
        {/* Neutral 50% mark */}
        <div
          className="absolute inset-y-0 w-0.5 bg-[var(--color-text)]/80"
          style={{ left: "50%", transform: "translateX(-50%)" }}
          title="Neutral 50%"
        />
      </div>
      <div className="mt-1 flex justify-between text-[10.5px] text-[var(--color-text-muted)]">
        <span>Base</span>
        <span>50%</span>
        <span>Quote</span>
      </div>
    </div>
  );
}

function RangeTrack({
  lower,
  price,
  upper,
  inRange,
}: {
  lower: number;
  price: number;
  upper: number;
  inRange: boolean;
}) {
  const span = Math.max(upper - lower, 1e-9);
  const pct = Math.min(100, Math.max(0, ((price - lower) / span) * 100));
  return (
    <div className="border-t border-[var(--color-border)] pt-2 pb-1" aria-label="Range">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Range
        </span>
        {inRange && (
          <span className="rounded-full border border-[var(--color-green)]/45 bg-[var(--color-green)]/12 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[var(--color-green-strong)]">
            In range
          </span>
        )}
      </div>
      <div className="relative h-2.5 rounded-full bg-[var(--color-surface-hover)]">
        <div
          className="absolute inset-y-0 left-0 right-0 rounded-full bg-[var(--color-primary)]/25"
          style={{ left: 0, right: 0 }}
        />
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow"
          style={{ left: `${pct}%` }}
          title={`Price ${price}`}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10.5px] tabular-nums text-[var(--color-text-muted)]">
        <span>{lower.toFixed(2)}</span>
        <span className="font-semibold text-[var(--color-text)]">{price.toFixed(2)}</span>
        <span>{upper.toFixed(2)}</span>
      </div>
    </div>
  );
}

export function LiveBotCardBody(props: LiveBotBodyProps) {
  const {
    strategyType,
    exchange,
    pair,
    volume,
    agentStarted,
    totalRuntime,
    pnl,
    pnlPct,
    realized,
    unrealized,
    filledOrders,
    pnlSeries,
    mm,
    lp,
    directional,
  } = props;
  const hideMoney = useHideBalances();

  if (strategyType === "Market Making" && mm) {
    return (
      <>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-3 tabular-nums">
          <div>
            <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">
              Spread earned
            </span>
            <b className={`whitespace-nowrap text-[15px] ${toned(mm.spreadEarned)}`}>
              <Money>{usdMoney(mm.spreadEarned)}</Money> (
              {mm.spreadEarnedPct >= 0 ? "+" : ""}
              {mm.spreadEarnedPct.toFixed(1)}%)
            </b>
          </div>
          <div className="ml-auto text-right">
            <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">Net P&amp;L</span>
            <b className={`whitespace-nowrap text-[15px] ${toned(pnl)}`}>
              <Money>{usdMoney(pnl)}</Money> ({pnlPct >= 0 ? "+" : ""}
              {pnlPct.toFixed(1)}%)
            </b>
          </div>
        </div>
        <InventoryBar basePct={mm.basePct} />
        <dl className="m-0 tabular-nums">
          <Row label="Exchange">{exchange}</Row>
          <Row label="Pair">{pair}</Row>
          <Row label="Avg spread">{mm.avgSpreadBps.toFixed(1)} bps</Row>
          <Row label="Fill rate">{mm.fillRatePct.toFixed(0)}%</Row>
          <Row label="Inventory">
            {mm.baseAmount} · {mm.quoteAmount}
          </Row>
          <Row label="Volume">
            <Money>{usd(volume)}</Money>
          </Row>
          <Row label="Bot Started">{agentStarted}</Row>
          <Row label="Total Runtime">{totalRuntime}</Row>
        </dl>
      </>
    );
  }

  if (strategyType === "LP" && lp) {
    const net = lp.feesEarned + lp.impermanentLoss;
    const inRange = lp.price >= lp.rangeLower && lp.price <= lp.rangeUpper;
    return (
      <>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-1 tabular-nums">
          <div>
            <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">
              Fees earned
            </span>
            <b className={`whitespace-nowrap text-[15px] ${toned(lp.feesEarned)}`}>
              <Money>{usdMoney(lp.feesEarned)}</Money>
            </b>
            <p className={`mt-0.5 text-[12.5px] font-semibold ${toned(net)}`}>
              Net <Money>{usdMoney(net)}</Money>
            </p>
          </div>
          <div className="ml-auto text-right">
            <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">
              Impermanent loss
            </span>
            <b className={`whitespace-nowrap text-[15px] ${toned(lp.impermanentLoss)}`}>
              <Money>{usdMoney(lp.impermanentLoss)}</Money>
            </b>
          </div>
        </div>
        <RangeTrack
          lower={lp.rangeLower}
          price={lp.price}
          upper={lp.rangeUpper}
          inRange={inRange}
        />
        <dl className="m-0 tabular-nums">
          <Row label="Exchange">{exchange}</Row>
          <Row label="Pair">{pair}</Row>
          <Row label="Range">
            {lp.rangeLower.toFixed(2)} - {lp.rangeUpper.toFixed(2)}
          </Row>
          <Row label="Price">{lp.price.toFixed(2)}</Row>
          <Row label="Liquidity">
            <Money>{usd(lp.liquidity)}</Money>
          </Row>
          <Row label="Fee APR">{lp.feeAprPct.toFixed(1)}%</Row>
          <Row label="Bot Started">{agentStarted}</Row>
          <Row label="Total Runtime">{totalRuntime}</Row>
        </dl>
      </>
    );
  }

  const dirRows: [string, React.ReactNode, boolean][] = [
    ["Exchange", exchange, false],
    ["Pair", pair, false],
    ["Filled Orders Qty", filledOrders.toLocaleString("en-US"), false],
    ["Volume", usd(volume), true],
  ];
  if (strategyType === "Directional" && directional) {
    dirRows.push(
      ["Win rate", `${directional.winRatePct.toFixed(0)}%`, false],
      ["Max DD", `${directional.maxDdPct.toFixed(1)}%`, false],
    );
  }
  dirRows.push(
    ["Bot Started", agentStarted, false],
    ["Total Runtime", totalRuntime, false],
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-3 tabular-nums">
        <div>
          <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">P&amp;L</span>
          <b className={`whitespace-nowrap text-[15px] ${toned(pnl)}`}>
            <Money>{signed(pnl)}</Money> ({pnlPct >= 0 ? "+" : ""}
            {pnlPct.toFixed(1)}%)
          </b>
        </div>
        <div className="ml-auto text-right">
          <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">
            Realized / Unrealized
          </span>
          <b className="whitespace-nowrap text-[15px]">
            <span className={toned(realized)}>
              <Money>{signed(realized)}</Money>
            </span>{" "}
            /{" "}
            <span className={toned(unrealized)}>
              <Money>{signed(unrealized)}</Money>
            </span>
          </b>
        </div>
      </div>
      <div className="border-t border-[var(--color-border)] pt-2">
        <MiniPriceChart
          values={pnlSeries}
          labels={PRICE_DAYS}
          pair={pair}
          hideMoney={hideMoney}
        />
      </div>
      <dl className="m-0 tabular-nums">
        {dirRows.map(([label, value, money]) => (
          <Row key={label} label={label}>
            {money ? <Money>{value as string}</Money> : value}
          </Row>
        ))}
      </dl>
    </>
  );
}
