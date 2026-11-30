/**
 * The sample market for Dashboard > Charts: the pairs to pick from, and a
 * deterministic candle series for whichever one is chosen.
 *
 * Nothing here talks to a server. A real candle feed replaces `candlesFor` and
 * `MARKETS` and the page needs no other change: the series is generated from the
 * pair and the timeframe alone, so the same market on the same timeframe always
 * draws the same chart (the last candle slides to the current bar, the shape
 * does not move), and no request ever leaves the page.
 */

export type Timeframe = "15m" | "1h" | "4h" | "1d";

export const TIMEFRAMES: readonly Timeframe[] = ["15m", "1h", "4h", "1d"];
export const DEFAULT_TIMEFRAME: Timeframe = "1d";
export const DEFAULT_MARKET = "BTC-USDT";

/** Bar length in seconds: the bar spacing the chart draws with. */
export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  "15m": 15 * 60,
  "1h": 60 * 60,
  "4h": 4 * 60 * 60,
  "1d": 24 * 60 * 60,
};

/** How the timeframe is said in a sentence: "1 day candles". */
export const TIMEFRAME_LABEL: Record<Timeframe, string> = {
  "15m": "15 minute",
  "1h": "1 hour",
  "4h": "4 hour",
  "1d": "1 day",
};

/** Bars per view. About 200 is what a chart reads well at without scrolling. */
export const CANDLE_COUNT = 200;

/**
 * The coins that appear on more than one page: the chart's last price and its
 * 24h change are pinned to the Portfolio's holding, so one coin reads the same
 * on Portfolio, on the Dashboard's BTC cards and here. A market not listed
 * keeps the shape its seed gives it.
 */
export const PRICE_ANCHORS: Record<string, { price: number; changePct: number }> = {
  "BTC-USDT": { price: 58_716, changePct: -1.4 },
  "ETH-USDT": { price: 3_020, changePct: -2.1 },
  "SOL-USDT": { price: 88.4, changePct: 7.4 },
  "XRP-USDT": { price: 2, changePct: 1.1 },
  "XLM-USDT": { price: 0.372, changePct: -3.6 },
};

/** About thirty liquid pairs, a few quoted in USDC and in BTC as well. */
export const MARKETS: readonly string[] = [
  "BTC-USDT",
  "ETH-USDT",
  "SOL-USDT",
  "BNB-USDT",
  "XRP-USDT",
  "DOGE-USDT",
  "ADA-USDT",
  "AVAX-USDT",
  "LINK-USDT",
  "DOT-USDT",
  "TON-USDT",
  "TRX-USDT",
  "MATIC-USDT",
  "ARB-USDT",
  "OP-USDT",
  "SUI-USDT",
  "APT-USDT",
  "NEAR-USDT",
  "ATOM-USDT",
  "LTC-USDT",
  "BCH-USDT",
  "ETC-USDT",
  "XLM-USDT",
  "ALGO-USDT",
  "FIL-USDT",
  "INJ-USDT",
  "TIA-USDT",
  "SEI-USDT",
  "RNDR-USDT",
  "PEPE-USDT",
  // The other quote assets the list offers.
  "ETH-USDC",
  "SOL-USDC",
  "BTC-USDC",
  "ETH-BTC",
  "SOL-BTC",
  "BNB-BTC",
];

export interface Candle {
  /** Unix seconds, the bar's open time. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** BASE-QUOTE, the same shape the Build wizard accepts: BTC-USDT, 1INCH-USDC. */
const PAIR_SHAPE = /^[A-Z0-9]{2,10}-[A-Z0-9]{2,10}$/;

/** Does this read as a pair? Case-insensitive; trimmed before it is asked. */
export function isPair(text: string): boolean {
  return PAIR_SHAPE.test(text.trim().toUpperCase());
}

/** The pair as the page writes it: upper case, one hyphen. */
export function normalisePair(text: string): string {
  return text.trim().toUpperCase();
}

/** A plausible price per well-known base; a seed-derived one for anything else. */
const ANCHORS: Record<string, number> = {
  BTC: 65_000,
  ETH: 2_600,
  SOL: 150,
  BNB: 600,
  XRP: 0.62,
  DOGE: 0.16,
  ADA: 0.45,
  AVAX: 36,
  LINK: 16,
  DOT: 7.2,
  TON: 5.4,
  TRX: 0.13,
  MATIC: 0.58,
  ARB: 0.92,
  OP: 2.1,
  SUI: 1.45,
  APT: 9.5,
  NEAR: 5.2,
  ATOM: 9.8,
  LTC: 85,
  BCH: 420,
  ETC: 26,
  XLM: 0.11,
  ALGO: 0.19,
  FIL: 5.6,
  INJ: 24,
  TIA: 8.4,
  SEI: 0.45,
  RNDR: 7.4,
  WIF: 2.4,
  PEPE: 0.000012,
};

/** FNV-1a: a small, stable number from a string, so a chart never changes on us. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

/** mulberry32: the seeded generator behind a chart's shape. */
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The price a pair starts from: anchored for the well-known bases, seeded otherwise. */
export function basePrice(pair: string): number {
  const [base, quote] = normalisePair(pair).split("-");
  const own = ANCHORS[base] ?? 0.25 + (hash(base) % 1_000) / 4;
  if (quote === "BTC") return own / ANCHORS.BTC;
  if (quote === "ETH") return own / ANCHORS.ETH;
  return own;
}

/** How far one bar may move: longer bars wander further. */
function stepVolatility(timeframe: Timeframe): number {
  return 0.004 * Math.sqrt(TIMEFRAME_SECONDS[timeframe] / 3_600);
}

/**
 * The chart for a market and a timeframe: `CANDLE_COUNT` bars ending on the bar
 * that contains `now`, a seeded walk whose shape depends on the pair and the
 * timeframe only.
 */
export function candlesFor(
  pair: string,
  timeframe: Timeframe,
  now: Date = new Date(),
): Candle[] {
  const market = normalisePair(pair);
  const step = TIMEFRAME_SECONDS[timeframe];
  const random = generator(hash(`${market}|${timeframe}`));
  const volatility = stepVolatility(timeframe);
  const start = Math.floor(now.getTime() / 1_000 / step) * step - (CANDLE_COUNT - 1) * step;
  const anchor = basePrice(market);

  const candles: Candle[] = [];
  let price = anchor * (0.985 + random() * 0.03);
  for (let i = 0; i < CANDLE_COUNT; i += 1) {
    const open = price;
    // A gentle drift plus noise: a chart that wanders, never a straight line.
    const move = (random() - 0.5) * 2 * volatility + (random() - 0.5) * volatility * 0.4;
    const close = Math.max(open * (1 + move), anchor * 0.2);
    const wick = Math.abs(move) * (0.4 + random());
    candles.push({
      time: start + i * step,
      open,
      high: Math.max(open, close) * (1 + wick * 0.6),
      low: Math.min(open, close) * (1 - wick * 0.6),
      close,
      volume: (0.4 + random()) * 1_000,
    });
    price = close;
  }

  const pinned = PRICE_ANCHORS[market];
  if (!pinned) return candles;

  // Scale the whole shape onto the pinned last price, then tilt only its last
  // day so the bar a day back opens where the pinned change says it should. The
  // last bar keeps the plain scale, so its close is exactly the price.
  const factor = pinned.price / candles[candles.length - 1].close;
  const barsInDay = Math.min(Math.max(Math.round(86_400 / step), 1), candles.length - 1);
  const from = candles.length - 1 - barsInDay;
  const targetOpen = pinned.price / (1 + pinned.changePct / 100);
  const tilt = targetOpen / (candles[from].open * factor);
  const scale = (candle: Candle, k: number): Candle => ({
    ...candle,
    open: candle.open * k,
    high: candle.high * k,
    low: candle.low * k,
    close: candle.close * k,
  });
  return candles.map((candle, i) => {
    if (i < from) return scale(candle, factor);
    const weight = 1 - (i - from) / (candles.length - 1 - from);
    return scale(candle, factor * (1 + (tilt - 1) * weight));
  });
}

export interface MarketSummary {
  /** The price the chart ends on. */
  last: number;
  /** Change over the last 24 hours of the view, in money and in percent. */
  change: number;
  changePct: number;
  /** The view's own extremes, for the readout and the hidden summary. */
  high: number;
  low: number;
}

/** What the header says about a series: last price, 24h change, and the view's high and low. */
export function summarise(candles: readonly Candle[], timeframe: Timeframe): MarketSummary {
  const lastCandle = candles[candles.length - 1];
  const step = TIMEFRAME_SECONDS[timeframe];
  const barsInDay = Math.min(Math.max(Math.round(86_400 / step), 1), candles.length - 1);
  const dayAgo = candles[candles.length - 1 - barsInDay] ?? candles[0];
  const last = lastCandle?.close ?? 0;
  const change = last - dayAgo.open;
  return {
    last,
    change,
    changePct: dayAgo.open === 0 ? 0 : (change / dayAgo.open) * 100,
    high: Math.max(...candles.map((candle) => candle.high)),
    low: Math.min(...candles.map((candle) => candle.low)),
  };
}

/** A price the way the header and the readout write it: more decimals as it gets cheaper. */
export function formatPrice(value: number): string {
  if (value >= 1_000) return value.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  if (value >= 1) return value.toFixed(4);
  return value.toPrecision(6);
}
