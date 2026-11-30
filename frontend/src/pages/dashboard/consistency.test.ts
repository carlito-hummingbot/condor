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
import { EXCHANGES, HOLDINGS, PERPS_VALUE, PORTFOLIO_TOTAL, SPOT_VALUE, allocationPct } from "./portfolioData";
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

  it("reads $2,730 and keeps the account's own arithmetic", () => {
    expect(PORTFOLIO_TOTAL).toBe(2_730);
    expect(SAMPLE.funds.total).toBe(2_730);
    expect(SPOT_VALUE).toBe(1_911);
    expect(PERPS_VALUE).toBe(819);
    expect(SPOT_VALUE + PERPS_VALUE).toBe(2_730);

    // The P&L and the percent since start agree with the money they came from:
    // $273 on a $2,457 account is 11.1%, and realized plus unrealized is the
    // same $273.
    expect(SAMPLE.pnl.realized + SAMPLE.pnl.unrealized).toBeCloseTo(SAMPLE.pnl.total, 6);
    const startingCapital = 2_730 - SAMPLE.pnl.total;
    expect(Math.round((SAMPLE.pnl.total / startingCapital) * 1000) / 10).toBe(SAMPLE.pnl.sincePct);
    // Today keeps its percent of the account, on both cards that show it.
    expect(Math.round((SAMPLE.pnl.today / 2_730) * 1000) / 10).toBe(SAMPLE.pnl.todayPct);
    expect(SAMPLE.funds.today).toBe(SAMPLE.pnl.today);
  });

  it("sums the holdings, the shares and the venues to the same $2,730", () => {
    expect(HOLDINGS.reduce((sum, h) => sum + h.value, 0)).toBe(2_730);
    const shares = HOLDINGS.reduce((sum, h) => sum + allocationPct(h.value), 0);
    expect(Math.round(shares * 10) / 10).toBe(100);
    // Units are the value divided by the market price, so the three agree.
    for (const h of HOLDINGS) {
      expect(Math.abs(h.qty * h.price - h.value), `${h.symbol} units`).toBeLessThanOrEqual(1);
    }
    expect(EXCHANGES.reduce((sum, v) => sum + v.total, 0)).toBe(2_730);
    for (const venue of EXCHANGES) {
      expect(venue.slices.reduce((sum, s) => sum + s.value, 0)).toBe(venue.total);
    }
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
