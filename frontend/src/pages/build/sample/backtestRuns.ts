/**
 * Sample runs for the Backtest table on Build > Bots.
 *
 * A backtest is one question asked of history: did this design work on that
 * data, after costs. A bot gets more than one run, because the point of a rerun
 * is to change one thing, and a run only means something when you can read it
 * next to the one before. So each run carries the period it replayed, the venue
 * and pair it assumed, and the one line that says what it changed.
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
  /** Which run this is for that bot, from 1. The row reads "Run 2". */
  run: number;
  status: BacktestStatus;
  /** What was replayed, in the words a trader uses for it. */
  period: string;
  /** Venue and pair the run assumed. */
  venue: string;
  /** Fills the replay produced. */
  trades: number | null;
  /** Net of fees, signed dollars. */
  netPnl: number | null;
  /** Percent of the starting balance, signed. */
  netPct: number | null;
  /** Worst peak to trough drawdown, in percent. */
  maxDdPct: number | null;
  /** Return per unit of risk. Null while a run has no figure yet. */
  sharpe: number | null;
  /** A short label for what this run changed against the one before. */
  tag: string;
  /** One line: what the run tested, or why it stopped. */
  note: string;
}

export const BACKTEST_RUNS: readonly BacktestRun[] = [
  // Stable Churn v1: three runs, each one change, both changes paying off.
  {
    id: "bt-churn-1",
    bot: "Stable Churn v1",
    run: 1,
    status: "done",
    period: "90d · Sep 1 to Nov 29",
    venue: "Binance · USDC-USDT",
    trades: 12_480,
    netPnl: 1_240.5,
    netPct: 12.4,
    maxDdPct: 1.8,
    sharpe: 2.1,
    tag: "Baseline",
    note: "Quote spread 0.1% to 0.3%, zero fee tier",
  },
  {
    id: "bt-churn-2",
    bot: "Stable Churn v1",
    run: 2,
    status: "done",
    period: "90d · Sep 1 to Nov 29",
    venue: "Binance · USDC-USDT",
    trades: 9_140,
    netPnl: 1_910.2,
    netPct: 19.1,
    maxDdPct: 1.5,
    sharpe: 2.4,
    tag: "Wider spread",
    note: "Spread 0.2% to 0.6%, fewer but better fills",
  },
  {
    id: "bt-churn-3",
    bot: "Stable Churn v1",
    run: 3,
    status: "done",
    period: "180d · Jun 1 to Nov 29",
    venue: "Binance · USDC-USDT",
    trades: 18_660,
    netPnl: 2_480,
    netPct: 24.8,
    maxDdPct: 2.4,
    sharpe: 2.0,
    tag: "Longer period",
    note: "Same spread over a second quarter, to see it hold",
  },

  // Funding Basis v2: one finished run, one still replaying.
  {
    id: "bt-basis-1",
    bot: "Funding Basis v2",
    run: 1,
    status: "done",
    period: "90d · Sep 1 to Nov 29",
    venue: "Bybit · BTC-USDT",
    trades: 1_026,
    netPnl: 684.3,
    netPct: 6.8,
    maxDdPct: 2.2,
    sharpe: 1.4,
    tag: "Baseline",
    note: "Funding above 0.01% per 8h, hold to the next settle",
  },
  {
    id: "bt-basis-2",
    bot: "Funding Basis v2",
    run: 2,
    status: "running",
    period: "30d · Nov 1 to Nov 29",
    venue: "Bybit · BTC-USDT",
    trades: 412,
    netPnl: 86.2,
    netPct: 0.9,
    maxDdPct: 0.9,
    sharpe: null,
    tag: "Tighter entry",
    note: "Half way through the period so far",
  },

  // Range Grid v3: the short window pays less but stays shallow.
  {
    id: "bt-grid-1",
    bot: "Range Grid v3",
    run: 1,
    status: "done",
    period: "90d · Sep 1 to Nov 29",
    venue: "KuCoin · SOL-USDT",
    trades: 4_902,
    netPnl: 6_120,
    netPct: 6.1,
    maxDdPct: 1.4,
    sharpe: 2.6,
    tag: "Baseline",
    note: "Grid 0.2% over 8 levels, taker fees included",
  },
  {
    id: "bt-grid-2",
    bot: "Range Grid v3",
    run: 2,
    status: "done",
    period: "180d · Jun 1 to Nov 29",
    venue: "KuCoin · SOL-USDT",
    trades: 9_306,
    netPnl: 18_420,
    netPct: 18.4,
    maxDdPct: 6.4,
    sharpe: 1.6,
    tag: "Deeper grid",
    note: "Grid 0.2% over 12 levels, more range, deeper drawdown",
  },

  // Cross-Venue Arb v1: the first run could not finish, the second did.
  {
    id: "bt-arb-1",
    bot: "Cross-Venue Arb v1",
    run: 1,
    status: "failed",
    period: "14d · Nov 15 to Nov 29",
    venue: "Gate · BTC-USDT",
    trades: 38,
    netPnl: -210.4,
    netPct: -2.1,
    maxDdPct: 3.1,
    sharpe: 0.2,
    tag: "Baseline",
    note: "Stopped: three days of candles missing on Gate",
  },
  {
    id: "bt-arb-2",
    bot: "Cross-Venue Arb v1",
    run: 2,
    status: "done",
    period: "7d · Nov 22 to Nov 29",
    venue: "Gate · BTC-USDT",
    trades: 96,
    netPnl: -48.1,
    netPct: -0.5,
    maxDdPct: 1.2,
    sharpe: -0.3,
    tag: "Gaps patched",
    note: "Shorter window with the missing candles filled in",
  },
];

/** The runs for one bot, in run order. */
export function runsFor(bot: string, all: readonly BacktestRun[] = BACKTEST_RUNS): BacktestRun[] {
  return all.filter((run) => run.bot === bot).sort((a, b) => a.run - b.run);
}

/** The run with the most money in it, which is the one worth reading first. */
export function bestRun(runs: readonly BacktestRun[]): BacktestRun | null {
  if (runs.length === 0) return null;
  return runs.reduce((top, run) => ((run.netPnl ?? -Infinity) > (top.netPnl ?? -Infinity) ? run : top), runs[0]);
}

/** "$1,240.50", "-$210.40", "+$18,420.00" with the sign always shown. */
export function formatSignedUsd(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "+12.4%", "-2.1%", or a dash while a run has no figure. */
export function formatSignedPct(value: number | null): string {
  if (value === null) return "\u2014";
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}
