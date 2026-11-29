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

export const DERIVATIVES = {
  /** Perp funding, percent per 8 hours: positive means longs pay shorts. */
  fundingPct: 0.0081,
  /** Long to short account ratio on the majors. */
  longShortRatio: 1.42,
  /** Liquidations in the last 24 hours, millions of dollars. */
  liqLongUsdM: 182,
  liqShortUsdM: 96,
  openInterestUsdB: 61.3,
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
