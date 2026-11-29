/**
 * The sample series behind Dashboard > Charts: deterministic, spaced by the
 * timeframe, and ending on the bar that contains "now".
 *
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CANDLE_COUNT,
  MARKETS,
  TIMEFRAMES,
  TIMEFRAME_SECONDS,
  basePrice,
  candlesFor,
  formatPrice,
  isPair,
  normalisePair,
  summarise,
} from "./marketData";

const NOW = new Date(2026, 10, 29, 15, 0, 0);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the sample markets", () => {
  it("lists about thirty liquid pairs, in both USDT and the other quotes", () => {
    expect(MARKETS.length).toBeGreaterThanOrEqual(30);
    expect(MARKETS[0]).toBe("BTC-USDT");
    expect(MARKETS).toContain("ETH-USDT");
    expect(MARKETS.some((pair) => pair.endsWith("-USDC"))).toBe(true);
    expect(MARKETS.some((pair) => pair.endsWith("-BTC"))).toBe(true);
    // No duplicates: the list is the picker's options.
    expect(new Set(MARKETS).size).toBe(MARKETS.length);
  });

  it("reads a pair as BASE-QUOTE, and writes it in one case", () => {
    expect(isPair("btc-usdt")).toBe(true);
    expect(isPair(" ETH-USDT ")).toBe(true);
    expect(isPair("BTCUSDT")).toBe(false);
    expect(isPair("")).toBe(false);
    expect(normalisePair(" eth-usdt ")).toBe("ETH-USDT");
  });

  it("starts the well-known bases at plausible prices, and others from the seed", () => {
    expect(basePrice("BTC-USDT")).toBeGreaterThan(60_000);
    expect(basePrice("BTC-USDT")).toBeLessThan(70_000);
    expect(basePrice("ETH-USDT")).toBeGreaterThan(2_000);
    expect(basePrice("ETH-USDT")).toBeLessThan(3_000);
    expect(basePrice("SOL-USDT")).toBeGreaterThan(100);
    expect(basePrice("SOL-USDT")).toBeLessThan(200);
    // A pair quoted in BTC is priced in BTC.
    expect(basePrice("ETH-BTC")).toBeLessThan(0.1);
    // An unknown base still gets a sane price, and the same one every time.
    expect(basePrice("ZZZ-USDT")).toBe(basePrice("ZZZ-USDT"));
    expect(basePrice("ZZZ-USDT")).toBeGreaterThan(0);
  });
});

describe("the candle series", () => {
  it("always draws the same chart for the same market and timeframe", () => {
    const first = candlesFor("BTC-USDT", "1d", NOW);
    const second = candlesFor("BTC-USDT", "1d", new Date(NOW.getTime() + 5_000));
    expect(first.map((c) => [c.open, c.high, c.low, c.close])).toEqual(
      second.map((c) => [c.open, c.high, c.low, c.close]),
    );
    // Another market, or another timeframe, is a different chart.
    const otherMarket = candlesFor("ETH-USDT", "1d", NOW);
    const otherTimeframe = candlesFor("BTC-USDT", "4h", NOW);
    expect(otherMarket.map((c) => c.close)).not.toEqual(first.map((c) => c.close));
    expect(otherTimeframe.map((c) => c.close)).not.toEqual(first.map((c) => c.close));
  });

  it("gives about two hundred bars, spaced by the timeframe", () => {
    for (const timeframe of TIMEFRAMES) {
      const candles = candlesFor("SOL-USDT", timeframe, NOW);
      expect(candles).toHaveLength(CANDLE_COUNT);
      const step = TIMEFRAME_SECONDS[timeframe];
      for (let i = 1; i < candles.length; i += 1) {
        expect(candles[i].time - candles[i - 1].time).toBe(step);
      }
    }
  });

  it("ends on the bar that contains now", () => {
    const day = candlesFor("BTC-USDT", "1d", NOW);
    const lastStart = day[day.length - 1].time;
    expect(lastStart * 1_000).toBeLessThanOrEqual(NOW.getTime());
    expect((lastStart + TIMEFRAME_SECONDS["1d"]) * 1_000).toBeGreaterThan(NOW.getTime());

    const quarter = candlesFor("BTC-USDT", "15m", NOW);
    const lastQuarter = quarter[quarter.length - 1].time;
    expect(lastQuarter % TIMEFRAME_SECONDS["15m"]).toBe(0);
    expect(Math.abs(NOW.getTime() / 1_000 - lastQuarter)).toBeLessThan(TIMEFRAME_SECONDS["15m"]);
  });

  it("draws real candles: every high above its body, every low below it", () => {
    const candles = candlesFor("BTC-USDT", "1h", NOW);
    for (const candle of candles) {
      expect(candle.high).toBeGreaterThanOrEqual(Math.max(candle.open, candle.close));
      expect(candle.low).toBeLessThanOrEqual(Math.min(candle.open, candle.close));
      expect(candle.volume).toBeGreaterThan(0);
    }
    // And it wanders: the closes are not all one number.
    expect(new Set(candles.map((c) => c.close.toFixed(2))).size).toBeGreaterThan(10);
  });
});

describe("the summary in the header", () => {
  it("reads the last price, the 24-hour change, and the view's extremes", () => {
    const candles = candlesFor("BTC-USDT", "1d", NOW);
    const summary = summarise(candles, "1d");
    expect(summary.last).toBe(candles[candles.length - 1].close);
    expect(summary.high).toBe(Math.max(...candles.map((c) => c.high)));
    expect(summary.low).toBe(Math.min(...candles.map((c) => c.low)));
    // The 1d series changes over its last bar.
    expect(summary.change).toBe(
      candles[candles.length - 1].close - candles[candles.length - 2].open,
    );
    // A 15m series looks back a day's worth of bars for its 24h figure.
    const quarter = summarise(candlesFor("BTC-USDT", "15m", NOW), "15m");
    expect(Number.isFinite(quarter.changePct)).toBe(true);
  });

  it("writes a price with more decimals the cheaper it gets", () => {
    expect(formatPrice(64_512.3456)).toBe((64_512.3456).toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 }));
    expect(formatPrice(2.5)).toBe("2.5000");
    expect(formatPrice(0.000012)).toMatch(/^0\.0000/);
  });
});
