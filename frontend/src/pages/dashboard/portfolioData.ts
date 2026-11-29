/**
 * Sample data for Dashboard > Portfolio.
 *
 * A portfolio is quantities and prices, so the file keeps those and derives the
 * rest: every value is units x price, the total is the sum of the values, and
 * each allocation is that value's share of the total. Nothing is fetched and
 * nothing refreshes; the numbers are a plausible desk's holdings, not a read of
 * anyone's account.
 */

export interface Holding {
  symbol: string;
  name: string;
  /** Units held. */
  qty: number;
  /** Sample price in USD. */
  price: number;
  /** 24h change, in percent. */
  change24h: number;
  /** The slice's colour in the donut and the legend. */
  color: string;
}

/** A holding with the value the table and the donut need. */
export interface Asset extends Holding {
  value: number;
}

const RAW: readonly Holding[] = [
  { symbol: "BTC", name: "Bitcoin", qty: 0.6199, price: 58_716, change24h: -1.4, color: "hsl(45 93% 47%)" },
  { symbol: "ETH", name: "Ethereum", qty: 8.2, price: 3_020, change24h: -2.1, color: "#56b4e9" },
  { symbol: "USDT", name: "Tether", qty: 20_150, price: 1, change24h: 0.0, color: "#4fd1c5" },
  { symbol: "SOL", name: "Solana", qty: 210, price: 88.4, change24h: 7.4, color: "#b48ee8" },
  { symbol: "HYPE", name: "Hyperliquid", qty: 3_150, price: 4, change24h: 3.2, color: "#f472b6" },
  { symbol: "XLM", name: "Stellar", qty: 24_000, price: 0.372, change24h: -3.6, color: "#94a3b8" },
  { symbol: "XRP", name: "XRP", qty: 3_400, price: 2, change24h: 1.1, color: "#f59e0b" },
];

/** Units x price, rounded to the dollar the table shows, largest first. */
export const HOLDINGS: readonly Asset[] = RAW.map((h) => ({
  ...h,
  value: Math.round(h.qty * h.price),
})).sort((a, b) => b.value - a.value);

export const PORTFOLIO_TOTAL = HOLDINGS.reduce((sum, h) => sum + h.value, 0);

/** A holding's share of the total, to one decimal, as the legend shows it. */
export function allocationPct(value: number): number {
  return Math.round((value / PORTFOLIO_TOTAL) * 1000) / 10;
}

/** The sample split between spot and perps; perps takes the remainder so the
 *  two always add up to the total. */
export const VENUE_SPLIT = { spot: 0.71 } as const;
export const SPOT_VALUE = Math.round(PORTFOLIO_TOTAL * VENUE_SPLIT.spot);
export const PERPS_VALUE = PORTFOLIO_TOTAL - SPOT_VALUE;

export type PeriodId = "24H" | "7D" | "30D" | "1Y";

export interface Period {
  id: PeriodId;
  /** Points in the hero's line. */
  points: number;
  /** Where the line starts, relative to the total: 1 - gain. */
  from: number;
  /** Axis label for the first point. */
  start: string;
  /** Axis label for the last point. */
  end: string;
  seed: number;
}

export const PERIODS: readonly Period[] = [
  { id: "24H", points: 24, from: 0.972, start: "28 Nov 16:00", end: "29 Nov 16:00", seed: 7 },
  { id: "7D", points: 28, from: 0.931, start: "22 Nov", end: "29 Nov", seed: 11 },
  { id: "30D", points: 30, from: 0.874, start: "30 Oct", end: "29 Nov", seed: 13 },
  { id: "1Y", points: 36, from: 0.618, start: "Nov 25", end: "Nov 26", seed: 17 },
];

/** A seeded wobble, so the line is the same on every load and in every test. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** The hero's line: a drift from `from` of the total up to the total itself. */
export function series(period: Period): number[] {
  const rand = seeded(period.seed);
  const start = PORTFOLIO_TOTAL * period.from;
  const out: number[] = [];
  for (let i = 0; i < period.points; i += 1) {
    const t = i / (period.points - 1);
    const trend = start + (PORTFOLIO_TOTAL - start) * t;
    // Fade the wobble out at the right edge so the last point is the total.
    const wobble = (rand() - 0.5) * 2 * PORTFOLIO_TOTAL * 0.006 * Math.sin(Math.PI * t);
    out.push(Math.round(trend + wobble));
  }
  out[out.length - 1] = PORTFOLIO_TOTAL;
  return out;
}

/** "+\$4,214.30 (+3.4%)" style, from the period's own first and last points. */
export function periodChange(values: readonly number[]): { usd: number; pct: number } {
  const first = values[0] ?? PORTFOLIO_TOTAL;
  const last = values[values.length - 1] ?? PORTFOLIO_TOTAL;
  return { usd: last - first, pct: Math.round((last / first - 1) * 1000) / 10 };
}

/** A unit price: whole dollars for the big ones, cents above a dollar, and
 *  three decimals for the coins that trade below it. */
export function priceLabel(price: number): string {
  const digits = price >= 1000 ? 0 : price >= 1 ? 2 : 3;
  return usd(price, digits);
}

export interface VenueSlice {
  symbol: string;
  value: number;
  color: string;
}

export interface Venue {
  id: string;
  name: string;
  slices: readonly VenueSlice[];
  total: number;
}

/**
 * How each coin's value sits across the three venues. The two named weights
 * come first and the third venue takes whatever is left of that coin, so the
 * venues always add up to the portfolio exactly, whatever the rounding.
 */
const BINANCE: Record<string, number> = { BTC: 0.6, ETH: 0.55, USDT: 1, SOL: 0.4, HYPE: 0, XLM: 1, XRP: 1 };
const HYPERLIQUID: Record<string, number> = { BTC: 0.4, ETH: 0, USDT: 0, SOL: 0, HYPE: 1, XLM: 0, XRP: 0 };

export const EXCHANGES: readonly Venue[] = (() => {
  const slices: Record<string, VenueSlice[]> = { binance: [], hyperliquid: [], okx: [] };
  for (const h of HOLDINGS) {
    const binance = Math.round(h.value * (BINANCE[h.symbol] ?? 0));
    const hyperliquid = Math.round(h.value * (HYPERLIQUID[h.symbol] ?? 0));
    const okx = h.value - binance - hyperliquid;
    for (const [venue, value] of [
      ["binance", binance],
      ["hyperliquid", hyperliquid],
      ["okx", okx],
    ] as const) {
      if (value > 0) slices[venue].push({ symbol: h.symbol, value, color: h.color });
    }
  }
  return (
    [
      ["binance", "Binance"],
      ["hyperliquid", "Hyperliquid"],
      ["okx", "OKX"],
    ] as const
  ).map(([id, name]) => ({
    id,
    name,
    slices: slices[id].sort((a, b) => b.value - a.value),
    total: slices[id].reduce((sum, s) => sum + s.value, 0),
  }));
})();

/** A slice's share of its own venue, to one decimal. */
export function venuePct(venue: Venue, value: number): number {
  return Math.round((value / venue.total) * 1000) / 10;
}

export function usd(n: number, digits = 0): string {
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function signedPct(n: number): string {
  return `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(1)}%`;
}
