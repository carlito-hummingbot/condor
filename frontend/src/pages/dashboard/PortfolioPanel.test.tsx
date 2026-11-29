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
  HOLDINGS,
  PERIODS,
  PERPS_VALUE,
  PORTFOLIO_TOTAL,
  SPOT_VALUE,
  allocationPct,
  periodChange,
  series,
  usd,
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
    // Two drawings, each labelled for a screen reader.
    expect(container.querySelectorAll('svg[role="img"]')).toHaveLength(2);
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
