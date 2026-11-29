/**
 * Dashboard > Portfolio: the value, the split and the holdings agree with each
 * other, and the period control redraws the line. Sample data, nothing fetched.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { PortfolioPanel } from "./PortfolioPanel";
import {
  EXCHANGES,
  HOLDINGS,
  PERIODS,
  PERPS_VALUE,
  PORTFOLIO_TOTAL,
  SPOT_VALUE,
  allocationPct,
  periodChange,
  priceLabel,
  series,
  usd,
  venuePct,
} from "./portfolioData";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

function render() {
  act(() => {
    root.render(<PortfolioPanel />);
  });
}

const text = () => container.textContent ?? "";

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("Portfolio", () => {
  it("draws the total, the allocation and every holding", () => {
    render();
    expect(text()).toContain(usd(PORTFOLIO_TOTAL));
    // The donut and the legend carry the same shares.
    for (const h of HOLDINGS) {
      expect(text()).toContain(h.symbol);
      expect(text()).toContain(`${allocationPct(h.value).toFixed(1)}%`);
      expect(text()).toContain(usd(h.value));
    }
    // The spot/perps strip adds up to the total.
    expect(text()).toContain(usd(SPOT_VALUE));
    expect(text()).toContain(usd(PERPS_VALUE));
    expect(SPOT_VALUE + PERPS_VALUE).toBe(PORTFOLIO_TOTAL);
    // Five drawings, each labelled for a screen reader: the value line and the
    // four donuts (overall plus one per exchange).
    expect(container.querySelectorAll('svg[role="img"]')).toHaveLength(5);
  });

  it("names the card Overall Allocation and shows a price per unit", () => {
    render();
    const cards = [...container.querySelectorAll("article")];
    const overall = cards.find((c) => c.querySelector("h3")?.textContent?.startsWith("Overall Allocation"));
    expect(overall).toBeTruthy();
    // The old, ambiguous title is gone.
    expect(cards.some((c) => c.querySelector("h3")?.textContent?.trim() === "Allocation")).toBe(false);

    const headers = [...container.querySelectorAll("table th")].map((th) => th.textContent?.trim());
    expect(headers).toEqual(["Asset", "Price", "Holdings", "Value", "Allocation", "24h"]);
    // Each row shows that holding's own price, formatted for its size.
    for (const h of HOLDINGS) expect(text()).toContain(priceLabel(h.price));
    expect(priceLabel(58_716)).toBe("$58,716");
    expect(priceLabel(0.372)).toBe("$0.372");
  });

  it("splits the portfolio across exchanges, and the venues add up", () => {
    render();
    expect(EXCHANGES).toHaveLength(3);
    expect(EXCHANGES.map((v) => v.name)).toEqual(["Binance", "Hyperliquid", "OKX"]);

    // Every venue's slices are its own total, and the three totals are the portfolio.
    for (const venue of EXCHANGES) {
      expect(venue.slices.length).toBeGreaterThan(0);
      expect(venue.slices.reduce((sum, s) => sum + s.value, 0)).toBe(venue.total);
      expect(text()).toContain(venue.name);
      expect(text()).toContain(usd(venue.total));
      for (const slice of venue.slices) {
        expect(text()).toContain(`${venuePct(venue, slice.value).toFixed(1)}%`);
      }
    }
    expect(EXCHANGES.reduce((sum, v) => sum + v.total, 0)).toBe(PORTFOLIO_TOTAL);

    // No coin is invented or lost on the way: the venues' slices for a symbol
    // add up to that holding's value.
    for (const h of HOLDINGS) {
      const across = EXCHANGES.flatMap((v) => v.slices).filter((s) => s.symbol === h.symbol);
      expect(across.reduce((sum, s) => sum + s.value, 0)).toBe(h.value);
    }
    // Three exchange donuts beside the overall one.
    expect(container.querySelectorAll('svg[role="img"][aria-label^="Allocation by value"]')).toHaveLength(4);
  });

  it("keeps the numbers consistent: value is units x price, shares sum to 100", () => {
    for (const h of HOLDINGS) {
      expect(h.value).toBe(Math.round(h.qty * h.price));
    }
    expect(HOLDINGS.reduce((sum, h) => sum + h.value, 0)).toBe(PORTFOLIO_TOTAL);
    const shares = HOLDINGS.reduce((sum, h) => sum + allocationPct(h.value), 0);
    expect(Math.abs(shares - 100)).toBeLessThanOrEqual(0.3);
    // Largest first, as the table and the legend are ordered.
    const values = HOLDINGS.map((h) => h.value);
    expect([...values].sort((a, b) => b - a)).toEqual(values);
  });

  it("redraws the line when the period changes", async () => {
    render();
    const button = (label: string) =>
      [...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === label) as HTMLButtonElement;
    expect(button("7D").getAttribute("aria-pressed")).toBe("true");
    expect(text()).toContain("over 7d");

    const before = container.querySelector('svg[role="img"]')?.innerHTML ?? "";
    await act(async () => {
      button("1Y").click();
    });
    expect(button("1Y").getAttribute("aria-pressed")).toBe("true");
    expect(button("7D").getAttribute("aria-pressed")).toBe("false");
    expect(text()).toContain("over 1y");
    expect(container.querySelector('svg[role="img"]')?.innerHTML).not.toBe(before);
  });

  it("ends every series on the total it is a share of", () => {
    for (const period of PERIODS) {
      const values = series(period);
      expect(values).toHaveLength(period.points);
      expect(values[values.length - 1]).toBe(PORTFOLIO_TOTAL);
      const change = periodChange(values);
      expect(change.pct).toBeGreaterThan(0);
      expect(change.usd).toBe(PORTFOLIO_TOTAL - values[0]);
    }
  });
});
