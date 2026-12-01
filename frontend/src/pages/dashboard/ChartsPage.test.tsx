/**
 * Dashboard > Charts: the market search, the timeframe control, the address, and
 * the one chart.
 *
 * `lightweight-charts` is replaced by the repo's double for the whole test run
 * (see `test/lightweight-charts-double`), because jsdom has no 2D canvas: the
 * data and the controls are what this file tests, and the chart records what it
 * was handed in `chartDouble`.
 *
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChartsPage } from "./ChartsPage";
import {
  BIAS_COLOR,
  FIXED_SIGNAL_BIAS,
  INDICATOR_NAMES,
  biasForBreak,
  biasForInPocket,
  biasForOrderBlock,
  biasForPattern,
  type SignalBias,
} from "./IndicatorCards";

const { getPreferences } = vi.hoisted(() => ({
  getPreferences: vi.fn(async () => ({ profile: { display_name: "Ada" } })),
}));

vi.mock("@/lib/api", async (original) => {
  const actual = await original<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, getPreferences } };
});
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ token: "t", user: { id: 1, username: "local", first_name: "Local", role: "admin" } }),
}));

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

function Where() {
  const { search } = useLocation();
  return <div data-testid="where">{search}</div>;
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={<ChartsPage />} />
          </Routes>
          <Where />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
}

const text = () => container.textContent ?? "";
const search = () =>
  container.querySelector('input[role="combobox"]') as HTMLInputElement;
const listbox = () => container.querySelector('[role="listbox"]');
const options = () =>
  [...container.querySelectorAll('[role="option"]')].map((o) => o.textContent ?? "");
const timeframes = () =>
  [...container.querySelectorAll('[role="radio"]')] as HTMLButtonElement[];
const where = () => container.querySelector('[data-testid="where"]')?.textContent ?? "";
const chart = () => container.querySelector('[role="img"]') as HTMLElement | null;

async function type(value: string) {
  await act(async () => {
    const field = search();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
    setter.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function key(name: string) {
  await act(async () => {
    search().dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
  });
}

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement | undefined)?.click();
  });
}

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

describe("the Charts page", () => {
  it("opens on BTC-USDT with 1d candles, and notes that live prices come later", () => {
    renderAt("/");
    expect(text()).toContain("BTC-USDT");
    expect(text()).not.toContain("Sample data");
    expect(text()).toContain("Live prices come later.");
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for BTC-USDT, 1 day candles, sample data",
    );
    // The defaults are left out of the address.
    expect(where()).toBe("");
  });

  it("offers exactly four timeframes, 1d selected", () => {
    renderAt("/");
    expect(timeframes()).toHaveLength(4);
    expect(timeframes().map((b) => b.textContent?.trim())).toEqual(["15m", "1h", "4h", "1d"]);
    expect(timeframes().map((b) => b.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
      "false",
      "true",
    ]);
  });

  it("redraws on a new timeframe, in the address and the chart's label", async () => {
    renderAt("/");
    await click(timeframes()[2]);
    expect(where()).toBe("?tf=4h");
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for BTC-USDT, 4 hour candles, sample data",
    );
    expect(timeframes()[2].getAttribute("aria-checked")).toBe("true");
    // Back to the default: the parameter goes away again.
    await click(timeframes()[3]);
    expect(where()).toBe("");
  });

  it("moves between timeframes with the arrow, Home and End keys", async () => {
    renderAt("/");
    const group = timeframes()[0].parentElement!;
    const press = async (name: string) =>
      act(async () => {
        group.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
      });
    await press("ArrowLeft"); // 1d is last, so left goes to 4h
    expect(where()).toBe("?tf=4h");
    await press("Home");
    expect(where()).toBe("?tf=15m");
    await press("End");
    expect(where()).toBe("");
  });

  it("reads ?market and ?tf, and falls back on a bad value", () => {
    renderAt("/?market=ETH-USDT&tf=4h");
    expect(text()).toContain("ETH-USDT");
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for ETH-USDT, 4 hour candles, sample data",
    );

    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/?market=not-a-pair&tf=9z");
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for BTC-USDT, 1 day candles, sample data",
    );
  });

  it("filters the list as you type, case-insensitively", async () => {
    renderAt("/");
    await act(async () => search().focus());
    expect(options().length).toBeGreaterThanOrEqual(30);

    await type("eth");
    expect(options().some((o) => o.includes("ETH-USDT"))).toBe(true);
    expect(options().some((o) => o.includes("ETH-BTC"))).toBe(true);
    expect(options().some((o) => o.includes("BTC-USDT"))).toBe(false);
  });

  it("chooses a market by click, and by keyboard", async () => {
    renderAt("/");
    await act(async () => search().focus());
    await type("eth");
    const eth = [...container.querySelectorAll('[role="option"] button')].find((b) =>
      b.textContent?.trim().startsWith("ETH-USDT"),
    );
    await click(eth);
    expect(where()).toBe("?market=ETH-USDT");
    expect(chart()?.getAttribute("aria-label")).toContain("ETH-USDT");

    // Keyboard: down, down, Enter.
    await act(async () => search().focus());
    await type("sol");
    await key("ArrowDown");
    await key("ArrowDown");
    await key("Enter");
    expect(where()).toBe("?market=SOL-BTC");
  });

  it("closes the list on Escape and with the clear button", async () => {
    renderAt("/");
    await act(async () => search().focus());
    await type("btc");
    expect(listbox()).toBeTruthy();
    await key("Escape");
    expect(listbox()).toBeNull();

    await type("eth");
    expect(search().value).toBe("eth");
    const clear = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Clear the search",
    );
    await click(clear);
    expect(search().value).toBe("");
  });

  it("offers a typed pair that is not on the list", async () => {
    renderAt("/");
    await act(async () => search().focus());
    await type("doge-usdc");
    expect(options()).toEqual(["Use DOGE-USDC"]);
    await click(container.querySelector('[role="option"] button'));
    expect(where()).toBe("?market=DOGE-USDC");
    expect(chart()?.getAttribute("aria-label")).toContain("DOGE-USDC");
  });

  it("says so when nothing matches", async () => {
    renderAt("/");
    await act(async () => search().focus());
    await type("zzz");
    expect(text()).toContain("No sample market matches. Type a pair like BTC-USDT.");
    expect(options()).toHaveLength(0);
  });

  it("describes the chart for a reader who cannot see it", () => {
    renderAt("/?market=ETH-USDT&tf=4h");
    const summary = [...container.querySelectorAll(".sr-only")].map((n) => n.textContent).join(" ");
    expect(summary).toContain("ETH-USDT on 4 hour candles");
    expect(summary).toContain("Last price");
    expect(summary).toContain("high");
  });

  it("shows a price page only: none of the Trade tab's panels", () => {
    renderAt("/");
    for (const gone of ["Executors", "Positions", "Data", "Order size", "Leverage"]) {
      expect(text()).not.toContain(gone);
    }
    // Main chart plus ten indicator drawings, no tables.
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(11);
    expect(container.querySelector("table")).toBeNull();
  });

  it("renders ten indicator cards under the main chart for the selected market", () => {
    renderAt("/");
    const strip = container.querySelector('[data-testid="indicator-cards"]');
    expect(strip).toBeTruthy();
    expect(text()).toContain("Sample readings. Live indicators come later.");
    for (const name of INDICATOR_NAMES) {
      expect(text()).toContain(name);
    }
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for BTC-USDT, 1 day candles, sample data",
    );
    // Default market and timeframe show on the cards.
    const captions = [...container.querySelectorAll("[data-indicator-card] p")].map(
      (n) => n.textContent ?? "",
    );
    expect(captions.some((c) => c.includes("BTC-USDT") && c.includes("1 day"))).toBe(true);
    const drawings = container.querySelectorAll("[data-indicator-drawing]");
    expect(drawings).toHaveLength(10);
    for (const node of drawings) {
      const wrap = node.parentElement;
      expect(wrap?.className).toMatch(/min-h-\[220px]/);
    }
  });

  it("updates indicator card copy when the market or timeframe changes", async () => {
    renderAt("/");
    await act(async () => search().focus());
    await type("eth");
    const eth = [...container.querySelectorAll('[role="option"] button')].find((b) =>
      b.textContent?.trim().startsWith("ETH-USDT"),
    );
    await click(eth);
    expect(text()).toContain("ETH-USDT · 1 day");
    expect(chart()?.getAttribute("aria-label")).toContain("ETH-USDT");

    await click(timeframes()[2]);
    expect(where()).toBe("?market=ETH-USDT&tf=4h");
    expect(text()).toContain("ETH-USDT · 4 hour");
    expect(chart()?.getAttribute("aria-label")).toBe(
      "Price chart for ETH-USDT, 4 hour candles, sample data",
    );
  });

  it("maps each fixed signal word to the assigned bias", () => {
    expect(FIXED_SIGNAL_BIAS).toEqual({
      Golden: "bullish",
      Death: "bearish",
      Oversold: "bullish",
      Overbought: "bearish",
      Mid: "neutral",
      "Up cross": "bullish",
      "Down cross": "bearish",
      Squeeze: "neutral",
      Outside: "neutral",
      "At support": "bullish",
      "At resistance": "bearish",
      Between: "neutral",
      Above: "bullish",
      Below: "bearish",
      "Above cloud": "bullish",
      "Below cloud": "bearish",
      "In cloud": "neutral",
      Triangle: "neutral",
      Sweep: "neutral",
    });
    expect(BIAS_COLOR.bullish).toBe("var(--color-green)");
    expect(BIAS_COLOR.bearish).toBe("var(--color-red)");
    expect(BIAS_COLOR.neutral).toBe("var(--color-warning)");
    expect(biasForBreak(110, 100, 90)).toBe("bullish");
    expect(biasForBreak(80, 100, 90)).toBe("bearish");
    expect(biasForInPocket(true, false)).toBe("bullish");
    expect(biasForInPocket(true, true)).toBe("bearish");
    expect(biasForInPocket(false, true)).toBe("neutral");
    expect(biasForPattern("Head and shoulders", true)).toBe("bearish");
    expect(biasForPattern("Head and shoulders", false)).toBe("neutral");
    expect(biasForPattern("Triangle", true)).toBe("neutral");
    expect(biasForOrderBlock("Retest", true)).toBe("bullish");
    expect(biasForOrderBlock("Retest", false)).toBe("bearish");
    expect(biasForOrderBlock("Sweep", true)).toBe("neutral");
  });

  it("colors each indicator chip by data-bias and the matching theme token", () => {
    renderAt("/");
    const chips = [...container.querySelectorAll("[data-bias]")];
    expect(chips).toHaveLength(10);
    for (const chip of chips) {
      const bias = chip.getAttribute("data-bias") as SignalBias;
      expect(["bullish", "bearish", "neutral"]).toContain(bias);
      expect((chip as HTMLElement).style.color).toBe(BIAS_COLOR[bias]);
      const label = (chip.textContent ?? "").trim();
      const fixed = FIXED_SIGNAL_BIAS[label];
      if (fixed) {
        expect(bias).toBe(fixed);
      } else {
        // Contextual: Break, In pocket, Head and shoulders, Retest.
        expect(["Break", "In pocket", "Head and shoulders", "Retest"]).toContain(label);
      }
    }
  });
});

describe("no network", () => {
  it("never calls fetch, whatever the market or timeframe", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    renderAt("/?market=SOL-USDT&tf=1h");
    await type("eth");
    await key("Enter");
    await click(timeframes()[0]);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
