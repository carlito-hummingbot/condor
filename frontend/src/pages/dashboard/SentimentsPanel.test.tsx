/**
 * Dashboard > Sentiments as graphics: the drawings, the numbers written out
 * beside them, and the one reading shared with the Dashboard's meter.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const { SentimentsPanel } = await import("./SentimentsPanel");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<SentimentsPanel />);
    await new Promise((r) => setTimeout(r, 0));
  });
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
    await new Promise((r) => setTimeout(r, 0));
  });
  container.remove();
});

const text = () => (container.textContent ?? "").replace(/\s+/g, " ");

describe("SentimentsPanel", () => {
  it("lays the cards out as rows: market, mood, trader, flows", () => {
    const cards = [...container.querySelectorAll("article")];
    const titles = cards.map((c) => (c.querySelector("h3")?.textContent ?? "").replace(/\s+/g, ""));
    expect(titles).toEqual([
      "Coinheatmap24hchange·marketcap",
      "Fear&GreedAlternative.me",
      "AltcoinSeasontop50vsBTC·90days",
      "Dominanceshareofmarketcap",
      "Fundingperpetuals·8h",
      "Long/shortaccounts·majors",
      "24hliquidationsperps·allvenues",
      "BitcoinETFflowsnet$1,017M·14d",
      "Cryptomarketcap30days·allcoins",
      "Stablecoinsupplyallchains",
    ]);
    // The heatmap runs the full width, and three trader cards share a row.
    expect(cards[0].className).toContain("xl:col-span-6");
    const spans = cards.slice(4, 7).map((c) => c.className);
    expect(spans.every((c) => c.includes("xl:col-span-2"))).toBe(true);
    // The flows row is three equal cards, the market cap between flows and stables.
    expect(cards.slice(7).map((c) => c.className).every((c) => c.includes("xl:col-span-2"))).toBe(true);
  });

  it("draws the heatmap, the funding scale, the split and the liquidations", () => {
    const labels = [...container.querySelectorAll('[role="img"]')].map((n) => n.getAttribute("aria-label"));
    expect(labels[0]).toMatch(/^Coin heatmap of 16 coins by market cap/);
    expect(labels).toContain("Fear and greed meter: 11");
    expect(labels).toContain("Altcoin season index 28 out of 100; altseason starts at 75");
    expect(labels).toContain("Funding rate 0.0081 percent per 8 hours, longs pay shorts");
    expect(labels).toContain("Long 58.7 percent, short 41.3 percent, a ratio of 1.42");
    expect(labels).toContain(
      "Liquidated in 24 hours: 182 million dollars long, 96 million short, 278 million in total",
    );
    expect(labels).toContain("Bitcoin ETF daily net flows, last 14 days, millions of dollars");
    // Sixteen tiles, each with its symbol and signed change as text.
    const heat = container.querySelector('[role="img"][aria-label^="Coin heatmap"]')!;
    expect(heat.children.length).toBe(16);
    const heatText = heat.textContent ?? "";
    expect(heatText).toContain("BTC");
    // The heatmap carries the Portfolio's 24h change for a coin it also holds.
    expect(heatText).toContain("-1.4%");
    expect(heatText).toContain("SOL");
    expect(heatText).toContain("+7.4%");
  });

  it("reuses the Dashboard's fear and greed meter, and marks the altseason cut", () => {
    expect(container.querySelector("svg[aria-label='Fear and greed meter: 11']")).not.toBeNull();
    expect(text()).toContain("Extreme Fear");
    expect(text()).toContain("Yesterday 10 · last week 12");
    expect(text()).toMatch(/28\s*\/\s*100/);
    expect(text()).toContain("Bitcoin season");
    expect(text()).toContain("75 altseason");
  });

  it("writes the dominance, derivatives and flow numbers out beside the drawings", () => {
    const t = text();
    expect(t).toContain("58.5%");
    expect(t).toContain("9.9%");
    expect(t).toContain("Others 31.6%");
    expect(t).toContain("Total market cap $2.02T ·");
    expect(t).toContain("-3.2% in 24h");
    expect(t).toContain("+0.0081%");
    expect(t).toContain("longs pay shorts");
    expect(t).toContain("open interest $61.3B");
    expect(t).toContain("1.42");
    expect(t).toContain("longs for every short");
    // A long liquidation is red and a short one green, and both are also written out.
    expect(t).toContain("$278M");
    expect(t).toContain("$182M");
    expect(t).toContain("$96M");
  });

  it("draws the total market cap beside its 24h and 30d moves", () => {
    const card = [...container.querySelectorAll("article")].find((c) =>
      (c.querySelector("h3")?.textContent ?? "").startsWith("Crypto market cap"),
    )!;
    const t = (card.textContent ?? "").replace(/\s+/g, " ");
    expect(t).toContain("$2.02T");
    expect(t).toContain("-3.2% 24h");
    expect(t).toContain("+6.4% 30d");
    // The number Dominance also names: the two cards must not disagree.
    expect(t).toContain("Total, all coins");
    const chart = card.querySelector('svg[role="img"]')!;
    expect(chart.getAttribute("aria-label")).toBe(
      "Total crypto market cap over 30 days: 1.83 to 2.11 trillion dollars, now 2.02",
    );
    // A month of gridline values and the end-of-month labels, as text.
    expect(t).toContain("$2.1T");
    expect(t).toContain("31 Oct");
    expect(t).toContain("30 Nov");
  });

  it("shows one bar per ETF day and the stablecoin headline", () => {
    const flows = container.querySelector("svg[aria-label^='Bitcoin ETF daily net flows']")!;
    expect(flows.querySelectorAll("rect").length).toBe(14);
    const t = text();
    expect(t).toContain("Daily net flow into US spot Bitcoin ETFs, millions of dollars");
    expect(t).toContain("$182.4B");
    expect(t).toContain("+0.6% in 7 days");
    expect(t).toContain("USDT");
    expect(t).toContain("61% of supply");
  });
});
