/**
 * Everything the showcase Dashboard shows. Every number and headline here is
 * made up: nothing is read from a server, an exchange or the news.
 *
 * Showcase only (branch `preview/combined`). The real Dashboard is a later
 * proposal and will read real data; this file is what that work deletes.
 */

import type { BotKind, StrategyType } from "@/pages/build/types";

import { EXCHANGES, PERPS_VALUE, PORTFOLIO_TOTAL, SPOT_VALUE } from "./portfolioData";

/** One account per venue the Portfolio lists. */
const EXCHANGE_COUNT = EXCHANGES.length;

/** Market Making number-card extras (sample). */
export type MmMetrics = {
  spreadEarned: number;
  spreadEarnedPct: number;
  avgSpreadBps: number;
  fillRatePct: number;
  /** Base share of the book, 0–100. Quote is 100 − base. */
  basePct: number;
  baseAmount: string;
  quoteAmount: string;
};

/** LP number-card extras (sample). */
export type LpMetrics = {
  feesEarned: number;
  impermanentLoss: number;
  rangeLower: number;
  rangeUpper: number;
  price: number;
  liquidity: number;
  feeAprPct: number;
};

/** Directional extras beyond the classic P&L rows (sample). */
export type DirectionalMetrics = {
  winRatePct: number;
  maxDdPct: number;
};

export interface AgentCard {
  title: string;
  /**
   * What it is, and how it trades — said in the Design stage's own words, so the
   * card, the Bots table and the wizard never disagree about the same bot.
   */
  botKind: BotKind;
  strategyType: StrategyType;
  subtitle: string;
  pnl: number;
  pnlPct: number;
  realized: number;
  unrealized: number;
  pair: string;
  filledOrders: number;
  volume: number;
  /** Sample timestamps and runs, relative to a fixed sample "now" of 28-Nov-26 at 3:25 pm. */
  agentStarted: string;
  totalRuntime: string;
  /** Seven sample daily P&L dollars, 22–28 Nov, oldest first. A red day or two each. */
  pnlSeries: readonly number[];
  /** Market Making body. Present when strategyType is Market Making. */
  mm?: MmMetrics;
  /** LP body. Present when strategyType is LP. */
  lp?: LpMetrics;
  /** Extra Directional rows (Win rate, Max DD). */
  directional?: DirectionalMetrics;
}

/** The seven day labels the bot cards' P&L bars share, ending 28 Nov. */
export const PRICE_DAYS = ["22", "23", "24", "25", "26", "27", "28"] as const;

/**
 * One snapshot of real BTC market data, pulled once and baked in (2026-11-29).
 *
 * Not a feed: the values are what the public APIs said at `capturedAt`, and the
 * app makes no request to refresh them. Every figure here comes from the same
 * pull, so they agree with each other: the price is the last hourly close, and
 * the four changes are that close against the real closes 1h, 24h, 7d and 30d
 * earlier. The meter is the public Fear & Greed index, which uses the same
 * 0-100 fear-to-greed scale the gauge draws.
 *
 * Raw responses and the derivation: Shared/condor-ui-review/dashboard/btc-snapshot/.
 */
export interface BtcSnapshot {
  /** When the numbers were pulled, ISO 8601 UTC. */
  capturedAt: string;
  /** Where the price and the candles came from. */
  source: string;
  /** Last hourly close, in USD. */
  price: number;
  /** The four figures the Price Timeframes card shows, from real closes. */
  changes: readonly { label: string; pct: number }[];
  /** 48 hourly closes, oldest first, ending at the capture hour. */
  hourly: readonly number[];
  /** The Fear & Greed index the meter draws. */
  meter: { value: number; label: string; source: string };
}

export const BTC_SNAPSHOT: BtcSnapshot = {
  capturedAt: "2026-11-29T08:43:27Z",
  source: "Binance",
  price: 58_716,
  changes: [
    { label: "1h", pct: -1.1 },
    { label: "24h", pct: -1.4 },
    { label: "7d", pct: -4.2 },
    { label: "30d", pct: -24.1 },
  ],
  hourly: [
    61630, 61666, 61663, 61636, 61460, 59217, 60117, 59958, 59928, 59913, 59910, 59799,
    59798, 59737, 59923, 59897, 60187, 59968, 60029, 59997, 59738, 59749, 59832, 59572,
    59588, 59251, 59238, 59204, 59102, 59320, 59497, 59588, 59405, 59484, 59343, 59312,
    59300, 59418, 59373, 59242, 59248, 59352, 59293, 59332, 59577, 59470, 59381, 58716,
  ],
  meter: { value: 11, label: "Extreme Fear", source: "Alternative.me Fear & Greed" },
};

export const SAMPLE = {
  funds: {
    // The Portfolio tab is the source of truth for what the account is worth:
    // the same total, the same spot and perps split, one account per venue.
    total: PORTFOLIO_TOTAL,
    today: 27,
    spot: SPOT_VALUE,
    perps: PERPS_VALUE,
    accounts: EXCHANGE_COUNT,
    botsRunning: 3,
    spark: [2, 5, 3, 10, 15, 11, 18, 21, 20, 26, 30, 36],
  },
  pnl: {
    // $273 on a $2,730 account that started at $2,457: 11.1% since start, with
    // realized and unrealized adding up to the total.
    total: 273,
    sincePct: 11.1,
    realized: 212.4,
    unrealized: 60.6,
    today: 27,
    todayPct: 1.0,
    spark: [2, 6, 5, 10, 15, 13, 20, 23, 26, 30, 33, 36],
  },
  /** The real snapshot, on the gauge's own 0-100 fear-to-greed scale. */
  meter: { value: BTC_SNAPSHOT.meter.value, label: BTC_SNAPSHOT.meter.label },
  btc: {
    price: BTC_SNAPSHOT.price,
    changes: BTC_SNAPSHOT.changes,
    hourly: BTC_SNAPSHOT.hourly,
  },
  /** Last 14 days of combined P&L in dollars, oldest first. */
  daily: [9, 7, -2, 14, 11, 15, 6, -3, 19, 16, 14, 21, 10, 27],
  /** Last 24 hours of combined P&L in dollars, oldest first. */
  hourly: [
    0.5, 0.7, 0.4, -0.3, 0.9, 1.2, 0.7, 0.6, -0.2, 1.0, 1.3, 0.8, 0.5, 0.9, -0.3, 1.1, 1.5, 1.4,
    1.0, 0.8, 1.2, 1.7, 1.4, 1.6,
  ],
  agents: [
    {
      title: "Stable Churn",
      botKind: "agent",
      strategyType: "Market Making",
      subtitle: "Binance (spot)",
      pnl: 38.4,
      pnlPct: 2.1,
      realized: 32.9,
      unrealized: 5.5,
      pair: "USDC-USDT",
      filledOrders: 128,
      volume: 18_640,
      agentStarted: "25-Nov-26 at 12:55 pm",
      totalRuntime: "3D 2H 30Mins",
      pnlSeries: [38, 33, 6, -5, 42, 30, 18],
      // Sample: $8,000 book, 42% base / 58% quote.
      mm: {
        spreadEarned: 41.2,
        spreadEarnedPct: 2.3,
        avgSpreadBps: 4.2,
        fillRatePct: 71,
        basePct: 42,
        baseAmount: "3,360 USDC",
        quoteAmount: "4,640 USDT",
      },
    },
    {
      title: "GateForum",
      botKind: "strategy",
      strategyType: "Directional",
      subtitle: "Gate (perps)",
      pnl: 123.6,
      pnlPct: 4.8,
      realized: 110.2,
      unrealized: 13.4,
      pair: "BTC-USDT perp",
      filledOrders: 312,
      volume: 84_295,
      agentStarted: "26-Nov-26 at 9:40 am",
      totalRuntime: "2D 5H 45Mins",
      pnlSeries: [110, -28, 62, 94, 13, 72, -14],
      directional: { winRatePct: 58, maxDdPct: -6.4 },
    },
    {
      title: "JEV",
      botKind: "agent",
      strategyType: "LP",
      subtitle: "Meteora",
      pnl: 9.6,
      pnlPct: 1.3,
      realized: 11.9,
      unrealized: -2.3,
      pair: "SOL-USDC",
      filledOrders: 74,
      volume: 2_431,
      agentStarted: "28-Nov-26 at 12:55 pm",
      totalRuntime: "2H 30Mins",
      pnlSeries: [10, 15, 22, 13, -6, 26, 18],
      lp: {
        feesEarned: 14.8,
        impermanentLoss: -5.2,
        rangeLower: 128.4,
        rangeUpper: 152.1,
        price: 141.25,
        liquidity: 2_180,
        feeAprPct: 23.8,
      },
    },
  ] satisfies AgentCard[],
} as const;

/**
 * The one bot the Dashboard starts with already stopped, so the Stopped Bots
 * section is not empty on first view. It is one of Build's own sample bots
 * (`Range Grid v3`), so its Improve link opens that bot in Build rather than a
 * stranger.
 */
export const STOPPED_SAMPLE: AgentCard = {
  title: "Range Grid v3",
  botKind: "strategy",
  strategyType: "Market Making",
  subtitle: "KuCoin (spot)",
  pnl: 34.2,
  pnlPct: 0.6,
  realized: 51.8,
  unrealized: -17.6,
  pair: "SOL-USDT",
  filledOrders: 512,
  volume: 96_480,
  agentStarted: "26-Nov-26 at 8:20 am",
  totalRuntime: "2D 9H 10Mins",
  pnlSeries: [51, 88, -40, 120, 64, -18, 30],
  // Sample: $12,000 book, 55% base / 45% quote.
  mm: {
    spreadEarned: 48.6,
    spreadEarnedPct: 0.9,
    avgSpreadBps: 6.8,
    fillRatePct: 62,
    basePct: 55,
    baseAmount: "6,600 USDT",
    quoteAmount: "5,400 USDT",
  },
};

/** Every bot the Dashboard knows about: the three running ones, then the stopped one. */
export const ALL_AGENTS: readonly AgentCard[] = [...SAMPLE.agents, STOPPED_SAMPLE];
