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
  it("draws the six readings as cards, each with its drawing", () => {
    const cards = [...container.querySelectorAll("article")];
    expect(cards.map((c) => (c.querySelector("h3")?.textContent ?? "").replace(/\s+/g, ""))).toEqual([
      "Fear&GreedAlternative.me",
      "AltcoinSeasontop50vsBTC·90days",
      "Dominanceshareofmarketcap",
      "Derivativesperpetuals·24h",
      "BitcoinETFflowsnet$1,017M·14d",
      "Stablecoinsupplyallchains",
    ]);
    // Every drawing says what it shows, so a reader who cannot see it still gets it.
    const images = [...container.querySelectorAll('[role="img"]')].map((n) => n.getAttribute("aria-label"));
    expect(images).toEqual([
      "Fear and greed meter: 11",
      "Altcoin season index 28 out of 100; altseason starts at 75",
      "Liquidations in 24 hours: 182 million dollars long, 96 million short",
      "Bitcoin ETF daily net flows, last 14 days, millions of dollars",
    ]);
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
    expect(t).toContain("longs pay · 8h");
    expect(t).toContain("1.42");
    expect(t).toContain("$61.3B");
    // A long liquidation is red and a short one green, and both are also written out.
    expect(t).toContain("$182M");
    expect(t).toContain("$96M");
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
