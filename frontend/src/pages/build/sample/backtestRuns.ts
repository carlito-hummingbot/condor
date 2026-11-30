/**
 * Sample runs for the Backtest table on Build > Bots.
 *
 * A backtest is one question asked of history: did this design work on that
 * data, after costs. So a row is a run, not a bot: the period, the fees and the
 * candles are part of the answer, and a run that failed has a reason worth
 * reading. Dry Run stays the place for paper sessions on live data.
 *
 * Bot names match the seeded bots in `projectData.ts`, so a run only ever
 * appears next to a bot that exists in the Design table above it.
 *
 * Sample data only: nothing is replayed, fetched or measured.
 */

export type BacktestStatus = "done" | "running" | "failed";

export const BACKTEST_STATUS_LABEL: Record<BacktestStatus, string> = {
  done: "Done",
  running: "Running",
  failed: "Failed",
};

export interface BacktestRun {
  id: string;
  /** The bot's name, as the Design table shows it. */
  bot: string;
  status: BacktestStatus;
  /** What was replayed, in the words a trader uses for it. */
  period: string;
  /** Venue and pair the run assumed. */
  venue: string;
  /** Fills the replay produced. Null while a run is still going. */
  trades: number | null;
  /** Net of fees, signed dollars. Null while running. */
  netPnl: number | null;
  /** Percent of the starting balance, signed. */
  netPct: number | null;
  /** Worst peak to trough drawdown, in percent. */
  maxDdPct: number | null;
  /** Return per unit of risk. Null when there is no figure yet. */
  sharpe: number | null;
  /** One line: what the run tested, or why it failed. */
  note: string;
}

export const BACKTEST_RUNS: readonly BacktestRun[] = [
  {
    id: "bt-churn",
    bot: "Stable Churn v1",
    status: "done",
    period: "90d · Sep 1 to Nov 29",
    venue: "Binance · USDC-USDT",
    trades: 12_480,
    netPnl: 1_240.5,
    netPct: 12.4,
    maxDdPct: 1.8,
    sharpe: 2.1,
    note: "Quote spread 0.1% to 0.3%, zero fee tier",
  },
  {
    id: "bt-basis",
    bot: "Funding Basis v2",
    status: "running",
    period: "30d · Nov 1 to Nov 29",
    venue: "Bybit · BTC-USDT",
    trades: 412,
    netPnl: 86.2,
    netPct: 0.9,
    maxDdPct: 0.9,
    sharpe: null,
    note: "Half way through the period so far",
  },
  {
    id: "bt-grid",
    bot: "Range Grid v3",
    status: "done",
    period: "180d · Jun 1 to Nov 29",
    venue: "KuCoin · SOL-USDT",
    trades: 9_306,
    netPnl: 18_420,
    netPct: 18.4,
    maxDdPct: 6.4,
    sharpe: 1.6,
    note: "Grid 0.2% over 12 levels, taker fees included",
  },
  {
    id: "bt-arb",
    bot: "Cross-Venue Arb v1",
    status: "failed",
    period: "14d · Nov 15 to Nov 29",
    venue: "Gate · BTC-USDT",
    trades: 38,
    netPnl: -210.4,
    netPct: -2.1,
    maxDdPct: 3.1,
    sharpe: 0.2,
    note: "Stopped: three days of candles missing on Gate",
  },
];

/** The runs for one bot, in table order. */
export function runsFor(bot: string, all: readonly BacktestRun[] = BACKTEST_RUNS): BacktestRun[] {
  return all.filter((run) => run.bot === bot);
}

/** A one-line summary for the section: how many runs, and the best result. */
export function runsSummary(all: readonly BacktestRun[] = BACKTEST_RUNS): string {
  const done = all.filter((run) => run.status === "done");
  const best = done.reduce<BacktestRun | null>(
    (top, run) => (top === null || (run.netPnl ?? 0) > (top.netPnl ?? 0) ? run : top),
    null,
  );
  const count = `${all.length} run${all.length === 1 ? "" : "s"}`;
  if (!best) return `${count}, none finished yet`;
  return `${count} · ${done.length} finished · best ${formatSignedUsd(best.netPnl ?? 0)}`;
}

/** "$1,240.50", "-$210.40", "+$18,420.00" with the sign always shown. */
export function formatSignedUsd(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "+12.4%", "-2.1%", or a dash while a run has no figure. */
export function formatSignedPct(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}

/** A run is worth calling good when it beat its costs and stayed inside 5%. */
export function runIsGood(run: BacktestRun): boolean {
  return run.status === "done" && (run.netPnl ?? 0) > 0 && (run.maxDdPct ?? 100) <= 5;
}
