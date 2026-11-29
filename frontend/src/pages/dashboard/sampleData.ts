/**
 * Everything the showcase Dashboard shows. Every number and headline here is
 * made up: nothing is read from a server, an exchange or the news.
 *
 * Showcase only (branch `preview/combined`). The real Dashboard is a later
 * proposal and will read real data; this file is what that work deletes.
 */

import type { BotKind, StrategyType } from "@/pages/build/types";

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

export interface SentimentRow {
  source: string;
  mood: string;
  /** -100 fearful to +100 greedy, the same scale as the BTC meter. */
  score: number;
  note: string;
}

export interface NewsItem {
  tag: string;
  headline: string;
  ago: string;
}

export const SAMPLE = {
  funds: {
    total: 128_450,
    today: 1_284,
    spot: 92_100,
    perps: 36_350,
    accounts: 2,
    botsRunning: 3,
    spark: [2, 5, 3, 10, 15, 11, 18, 21, 20, 26, 30, 36],
  },
  pnl: {
    total: 12_840,
    sincePct: 11.1,
    realized: 9_420,
    unrealized: 3_420,
    today: 1_284,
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
  daily: [420, 310, -90, 680, 540, 721, 260, -140, 891, 760, 640, 1010, 480, 1285],
  /** Last 24 hours of combined P&L in dollars, oldest first. */
  hourly: [
    22, 35, 18, -12, 40, 55, 31, 28, -8, 46, 62, 38, 25, 44, -15, 52, 71, 66, 48, 39, 57, 80,
    64, 73,
  ],
  sentiments: [
    { source: "X · crypto accounts", mood: "Greedy", score: 72, note: "Volume talk, few risk warnings." },
    { source: "Funding rates", mood: "Greedy", score: 64, note: "Perps pay to be long on the majors." },
    { source: "Discord · Botcamp", mood: "Neutral", score: 8, note: "Builders comparing drawdowns, not prices." },
    { source: "News flow", mood: "Cautious", score: -18, note: "Rate-decision week keeps headlines hedged." },
  ] satisfies SentimentRow[],
  news: [
    { tag: "Market", headline: "Bitcoin holds weekly gains on rising volume", ago: "1h" },
    { tag: "Macro", headline: "Traders eye rate-decision week", ago: "2h" },
    { tag: "On-chain", headline: "Exchange balances keep falling", ago: "4h" },
    { tag: "Ethereum", headline: "Network activity rises, fees stay low", ago: "5h" },
    { tag: "Rules", headline: "Crypto reporting guidance open for comment", ago: "8h" },
  ] satisfies NewsItem[],
  agents: [
    {
      title: "Stable Churn",
      botKind: "agent",
      strategyType: "Market Making",
      subtitle: "Binance (spot)",
      pnl: 412.8,
      pnlPct: 2.1,
      realized: 388.1,
      unrealized: 24.7,
      pair: "USDC-USDT",
      filledOrders: 1_284,
      volume: 186_420,
      agentStarted: "25-Nov-26 at 12:55 pm",
      totalRuntime: "3D 2H 30Mins",
      pnlSeries: [412, 388, 24, -52, 480, 355, 210],
    },
    {
      title: "GateForum",
      botKind: "strategy",
      strategyType: "Directional",
      subtitle: "Gate (perps)",
      pnl: 1_236.4,
      pnlPct: 4.8,
      realized: 1_102.6,
      unrealized: 133.8,
      pair: "BTC-USDT perp",
      filledOrders: 312,
      volume: 842_950,
      agentStarted: "26-Nov-26 at 9:40 am",
      totalRuntime: "2D 5H 45Mins",
      pnlSeries: [1102, -280, 620, 940, 133, 720, -140],
    },
    {
      title: "JEV",
      botKind: "agent",
      strategyType: "LP",
      subtitle: "Meteora",
      pnl: 96.3,
      pnlPct: 1.3,
      realized: 118.9,
      unrealized: -22.6,
      pair: "SOL-USDC",
      filledOrders: 74,
      volume: 24_310,
      agentStarted: "28-Nov-26 at 12:55 pm",
      totalRuntime: "2H 30Mins",
      pnlSeries: [96, 145, 220, 130, -64, 260, 180],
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
};

/** Every bot the Dashboard knows about: the three running ones, then the stopped one. */
export const ALL_AGENTS: readonly AgentCard[] = [...SAMPLE.agents, STOPPED_SAMPLE];
