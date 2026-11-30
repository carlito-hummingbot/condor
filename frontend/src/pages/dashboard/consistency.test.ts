/**
 * One number per fact, whichever page shows it.
 *
 * The Dashboard, Portfolio, Charts, Sentiments and Learn all draw sample data,
 * and the same coin or bot must read the same on each of them. This file pins
 * that: the portfolio is the source of truth for the account and for the price
 * and 24h change of every coin it holds, and Learn's live cards are the
 * Dashboard's bots.
 *
 * No DOM and no React: this is about the data agreeing, not about the drawing.
 */

import { describe, expect, it } from "vitest";

import { LIVE_NOW } from "../explore/sampleData";
import { summarise, candlesFor, PRICE_ANCHORS } from "./marketData";
import { HOLDINGS, EXCHANGES, PERPS_VALUE, PORTFOLIO_TOTAL, SPOT_VALUE } from "./portfolioData";
import { BTC_SNAPSHOT, SAMPLE } from "./sampleData";
import { HEATMAP } from "./sentimentData";

/** A fixed "now", so a generated series is the same in every run. */
const NOW = new Date("2026-11-30T12:00:00Z");

describe("sample data agrees across pages", () => {
  it("draws the account from the Portfolio, on every card that shows it", () => {
    expect(SAMPLE.funds.total).toBe(PORTFOLIO_TOTAL);
    expect(SAMPLE.funds.spot).toBe(SPOT_VALUE);
    expect(SAMPLE.funds.perps).toBe(PERPS_VALUE);
    expect(SPOT_VALUE + PERPS_VALUE).toBe(PORTFOLIO_TOTAL);
    // One account per venue the Portfolio names, and one bot per live bot.
    expect(SAMPLE.funds.accounts).toBe(EXCHANGES.length);
    expect(SAMPLE.funds.botsRunning).toBe(SAMPLE.agents.length);
  });

  it("gives BTC one price and one 24h change everywhere", () => {
    const holding = HOLDINGS.find((h) => h.symbol === "BTC")!;
    expect(holding.price).toBe(58_716);
    expect(holding.change24h).toBe(-1.4);

    // The Dashboard's own BTC card.
    expect(SAMPLE.btc.price).toBe(holding.price);
    expect(SAMPLE.btc.changes.find((c) => c.label === "24h")?.pct).toBe(holding.change24h);
    // The snapshot the card is captioned with.
    expect(BTC_SNAPSHOT.price).toBe(holding.price);

    // The chart ends on that price, with that change, and its extremes contain it.
    const summary = summarise(candlesFor("BTC-USDT", "1d", NOW), "1d");
    expect(summary.last).toBeCloseTo(holding.price, 6);
    expect(summary.changePct).toBeCloseTo(holding.change24h, 6);
    expect(summary.high).toBeGreaterThanOrEqual(summary.last);
    expect(summary.low).toBeLessThanOrEqual(summary.last);

    // The heatmap colours the same coin by the same move.
    expect(HEATMAP.find((c) => c.sym === "BTC")?.change24h).toBe(holding.change24h);
  });

  it("agrees on every coin that appears on more than one page", () => {
    for (const holding of HOLDINGS) {
      const pair = `${holding.symbol}-USDT`;
      const anchor = PRICE_ANCHORS[pair];
      const heat = HEATMAP.find((c) => c.sym === holding.symbol);

      // Portfolio and the heatmap.
      if (heat) expect(heat.change24h, `${holding.symbol} 24h`).toBe(holding.change24h);

      // Portfolio and Charts, for the coins the chart offers.
      if (anchor) {
        expect(anchor.price, `${holding.symbol} price`).toBe(holding.price);
        expect(anchor.changePct, `${holding.symbol} change`).toBe(holding.change24h);
        const summary = summarise(candlesFor(pair, "1d", NOW), "1d");
        expect(summary.last, `${pair} last`).toBeCloseTo(holding.price, 6);
        expect(summary.changePct, `${pair} change`).toBeCloseTo(holding.change24h, 6);
        expect(summary.high).toBeGreaterThanOrEqual(summary.last);
        expect(summary.low).toBeLessThanOrEqual(summary.last);
      }
    }
  });

  it("shows the same bot on the Dashboard, Live Bots and Learn", () => {
    // Learn's first cards are the Dashboard's bots, in its order.
    const shared = LIVE_NOW.slice(0, SAMPLE.agents.length);
    expect(shared.map((card) => card.name)).toEqual(SAMPLE.agents.map((bot) => bot.title));

    SAMPLE.agents.forEach((bot, i) => {
      const card = shared[i];
      expect(card.type).toBe(bot.botKind);
      expect(card.venue).toBe(bot.subtitle);
      const money = (n: number) =>
        `${n < 0 ? "-" : "+"}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      expect(card.pnl).toBe(`${money(bot.pnl)} (${bot.pnlPct < 0 ? "-" : "+"}${Math.abs(bot.pnlPct).toFixed(1)}%)`);
      expect(card.filledOrders).toBe(bot.filledOrders.toLocaleString("en-US"));
      expect(card.volume).toBe(`$${bot.volume.toLocaleString("en-US")}`);
      // The seven daily bars are the same array, not a copy: the extremes the
      // cards draw cannot disagree.
      expect(card.pnlSeries).toBe(bot.pnlSeries);
    });
  });
});
