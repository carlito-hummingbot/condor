/**
 * Sample market-sentiment numbers for Dashboard > Sentiments. Nothing here is
 * fetched: the shape follows the source named on each card, and every card is
 * marked sample data. The Fear & Greed reading is the same 11 the Dashboard's
 * meter shows, so the two tabs agree.
 */

export const FEAR_GREED = {
  value: 11,
  label: "Extreme Fear",
  yesterday: 10,
  lastWeek: 12,
  source: "Alternative.me style",
} as const;

export const ALTCOIN_SEASON = {
  /** Share of the top coins that beat Bitcoin over 90 days, 0 to 100. */
  value: 28,
  /** The usual cut: above 75 is called altseason, below 25 Bitcoin season. */
  altseason: 75,
  bitcoinSeason: 25,
  window: "90 days",
} as const;

export const DOMINANCE = {
  btc: 58.5,
  eth: 9.9,
  /** Everything else; the three add up to 100. */
  others: 31.6,
  /** Total crypto market cap, trillions of dollars, and its 24h move. */
  mcapUsdT: 2.02,
  mcapChangePct: -3.2,
  /** BTC's share over the last 14 days, sample, oldest first. */
  btcTrend: [56.9, 57.2, 57.0, 57.6, 57.4, 57.9, 58.1, 57.8, 58.0, 58.3, 58.1, 58.4, 58.2, 58.5],
} as const;

/**
 * The coin heatmap: the top coins by market cap, each with its 24h move. The
 * total is the same $2.02T the Dominance card names.
 */
export const HEATMAP = [
  // The coins the Portfolio also holds carry its 24h change, so a coin is one
  // number wherever it appears.
  { sym: "BTC", mcapB: 1182, change24h: -1.4 },
  { sym: "ETH", mcapB: 200, change24h: -2.1 },
  { sym: "BNB", mcapB: 88, change24h: -1.9 },
  { sym: "SOL", mcapB: 74, change24h: 7.4 },
  { sym: "XRP", mcapB: 71, change24h: 1.1 },
  { sym: "TRX", mcapB: 19, change24h: 0.6 },
  { sym: "DOGE", mcapB: 26, change24h: -5.3 },
  { sym: "ADA", mcapB: 21, change24h: -1.2 },
  { sym: "AVAX", mcapB: 14, change24h: 3.8 },
  { sym: "TON", mcapB: 11, change24h: 2.1 },
  { sym: "LINK", mcapB: 12, change24h: -2.4 },
  { sym: "SUI", mcapB: 9, change24h: 5.2 },
  { sym: "DOT", mcapB: 9, change24h: 1.1 },
  { sym: "MATIC", mcapB: 6, change24h: -6.1 },
  { sym: "APT", mcapB: 4, change24h: 0.9 },
  { sym: "ARB", mcapB: 3.5, change24h: -6.4 },
] as const;

/** Perp funding: percent per 8 hours, positive meaning longs pay shorts. */
export const FUNDING = {
  pct: 0.0081,
  /** The neutral-ish band the scale is drawn around, percent per 8h. */
  range: 0.05,
  openInterestUsdB: 61.3,
  /** The last 7 settlements, oldest first. */
  history: [0.0121, 0.0208, -0.0038, 0.0094, 0.0152, 0.0301, 0.0081],
  days: ["24", "25", "26", "27", "28", "29", "30"],
} as const;

/** Long against short accounts on the majors, and how the ratio got there. */
export const LONG_SHORT = {
  ratio: 1.42,
  longPct: 58.7,
  shortPct: 41.3,
  /** The ratio over the last 7 days, oldest first. */
  trend: [1.18, 1.24, 1.31, 1.28, 1.35, 1.39, 1.42],
} as const;

/** Liquidations in the last 24 hours, millions of dollars. */
export const LIQUIDATIONS = {
  longUsdM: 182,
  shortUsdM: 96,
  /** The seven days before it, oldest first, to show $278M is a busy day. */
  history: [64, 88, 41, 120, 76, 152, 278],
  days: ["24", "25", "26", "27", "28", "29", "30"],
} as const;

export const ETF_FLOWS = {
  /** Daily net flow into US spot Bitcoin ETFs, millions of dollars. */
  days: [
    { day: "17 Nov", usdM: 212 },
    { day: "18 Nov", usdM: -68 },
    { day: "19 Nov", usdM: 340 },
    { day: "20 Nov", usdM: 96 },
    { day: "21 Nov", usdM: -145 },
    { day: "22 Nov", usdM: 78 },
    { day: "23 Nov", usdM: 410 },
    { day: "24 Nov", usdM: -32 },
    { day: "25 Nov", usdM: 128 },
    { day: "26 Nov", usdM: 64 },
    { day: "27 Nov", usdM: -210 },
    { day: "28 Nov", usdM: 186 },
    { day: "29 Nov", usdM: 52 },
    { day: "30 Nov", usdM: -94 },
  ],
  totalUsdM: 1017,
} as const;

/**
 * The whole market, not one coin: total crypto market cap over 30 days. The
 * total and the 24h move are the numbers the Dominance card already names.
 */
export const CRYPTO_MCAP = {
  totalUsdT: 2.02,
  change24hPct: -3.2,
  change30dPct: 6.4,
  /** Daily totals, trillions of dollars, oldest first, ending at the total. */
  trend: [
    1.86, 1.88, 1.85, 1.83, 1.87, 1.9, 1.93, 1.91, 1.88, 1.9, 1.94, 1.97, 1.95, 1.92, 1.94, 1.98,
    2.01, 2.04, 2.02, 1.99, 2.03, 2.07, 2.05, 2.02, 2.04, 2.08, 2.11, 2.07, 2.04, 2.02,
  ],
  days: ["31 Oct", "8 Nov", "15 Nov", "22 Nov", "30 Nov"],
} as const;

export const STABLECOINS = {
  /** Total stablecoin supply, billions of dollars. */
  supplyUsdB: 182.4,
  changePct7d: 0.6,
  /** Supply over the last 12 days, billions, sample, oldest first. */
  trend: [178.9, 179.4, 179.1, 180.2, 180.0, 180.6, 181.1, 180.8, 181.4, 181.9, 182.1, 182.4],
  /** The two that make up most of it. */
  top: [
    { name: "USDT", share: 61 },
    { name: "USDC", share: 24 },
  ],
} as const;
