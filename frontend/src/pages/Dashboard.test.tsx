/**
 * The showcase Dashboard: sample data, labelled as such, and nothing on it goes anywhere.
 *
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prefs = vi.hoisted(() => ({
  current: { profile: { display_name: "Algo Trader" } } as Record<string, unknown>,
}));

vi.mock("@/lib/api", () => ({
  api: { getPreferences: async () => prefs.current },
}));
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ token: "t", user: { id: 1, username: "local", first_name: "Local", role: "admin" } }),
}));

const { Dashboard } = await import("./Dashboard");
const { Home } = await import("./Home");
const { BTC_SNAPSHOT, SAMPLE } = await import("./dashboard/sampleData");
const { isChatLink } = await import("@/lib/chatLinks");
// The Design stage's own list of Trading Styles: the chips must use its words.
const { STRATEGY_TYPES } = await import("./build/sample/designData");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

function Where() {
  const { pathname, search } = useLocation();
  return <div data-testid="where">{pathname + search}</div>;
}

function renderAt(path: string, element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={element} />
            <Route path="/chat" element={<div>chat home</div>} />
          </Routes>
          <Where />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
}

beforeEach(() => {
  prefs.current = { profile: { display_name: "Algo Trader" } };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("Dashboard", () => {
  it("shows the title, the greeting with the display name and the four summary cards", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const text = container.textContent ?? "";
    expect(container.querySelector("h1")?.textContent).toBe("Condor Dashboard");
    expect(text).toContain("Welcome back, Algo Trader.");
    expect(text).toMatch(/Updated [A-Z][a-z]{2} \d{1,2} \d{2}:\d{2}/);
    for (const card of ["Combined Funds", "Combined P&L", "BTC Meter", "BTC Price Timeframes"]) {
      expect(text).toContain(card);
    }
    expect(text).toContain("Daily P&L (Combined)");
    expect(text).toContain("Hourly P&L (Combined)");
    expect(text).toContain("Top News");
  });

  it("uses the saved dashboard title and name in place of the sample heading", async () => {
    prefs.current = { profile: { display_name: "Ada" }, ui: { dashboard_title: "Ada Desk" } };
    renderAt("/", <Dashboard />);
    await flush();
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Ada Desk");
    expect(container.textContent).toContain("Welcome back, Ada.");
  });

  it("has the five page items, with Dashboard selected, and switches panels", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const tabs = () => [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
    const named = (name: string) => tabs().find((t) => t.textContent?.trim() === name) as HTMLButtonElement;

    expect(tabs().map((t) => t.textContent?.trim())).toEqual([
      "Dashboard",
      "Live Bots",
      "Charts",
      "Sentiments",
      "News",
    ]);
    expect(named("Dashboard").getAttribute("aria-selected")).toBe("true");

    const click = async (el: Element) =>
      act(async () => {
        (el as HTMLElement).click();
        await new Promise((r) => setTimeout(r, 0));
      });

    await click(named("Live Bots"));
    expect(named("Live Bots").getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Stable Churn");

    await click(named("Charts"));
    expect(named("Charts").getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("BTC-USDT");

    await click(named("Sentiments"));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Funding rates");

    await click(named("News"));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain(
      "Bitcoin holds weekly gains",
    );
    // Every panel but the Dashboard is labelled sample data.
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Sample");
  });

  it("gives the Live Bots cards a feed of what happened, not the Dashboard's numbers", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual([
      "Stable Churn",
      "GateForum",
      "JEV",
    ]);

    for (const card of cards) {
      const name = card.querySelector("h3")!.textContent!;
      // A labelled region, the assistant's opening line, real bullets.
      const region = card.querySelector(`section[aria-label="Recent activity for ${name}"]`);
      expect(region).toBeTruthy();
      expect(region!.textContent).toContain(`what happened with ${name} lately.`);
      const bullets = [...region!.querySelectorAll("li")];
      expect(bullets.length).toBeGreaterThanOrEqual(4);
      expect(bullets.length).toBeLessThanOrEqual(6);
      for (const bullet of bullets) {
        // Every bullet starts with one of the plain-word tags.
        expect(bullet.textContent).toMatch(/^(Fill|Error|Issue|Insight|Tip) /);
        // ... and carries a time.
        expect(bullet.textContent).toMatch(/· (Today|Yesterday|[A-Z][a-z]{2} \d{1,2}) \d\d:\d\d/);
      }
      expect(region!.textContent).toContain("Updated just now · Sample data");

      // None of the Dashboard card's body is repeated here.
      const body = card.textContent ?? "";
      for (const gone of [
        "P&L",
        "Realized / Unrealized",
        "Filled Orders Qty",
        "Volume",
        "Agent Started",
        "Total Runtime",
      ]) {
        expect(body).not.toContain(gone);
      }
      // No chart and no detail rows in the body: the feed replaced them.
      expect(card.querySelector("dl")).toBeNull();
      expect(card.querySelector('svg[role="img"][aria-label*="daily P&L"]')).toBeNull();
      // No Improve control in the header: the feed's own Tip keeps that link.
      const improve = [...card.querySelectorAll("button")].filter(
        (b) => /Improve/.test(b.textContent ?? "") || /^Improve/.test(b.getAttribute("aria-label") ?? ""),
      );
      expect(improve).toHaveLength(0);
    }
  });

  it("keeps the numbers on the Dashboard tab", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.textContent).toContain("Realized / Unrealized");
      expect(card.querySelector("dl")).toBeTruthy();
      // No feed on the Dashboard's own cards.
      expect(card.querySelector("section[aria-label^=\"Recent activity\"]")).toBeNull();
    }
  });

  it("calls the section Live Bots, and never Live Agents", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const page = container.textContent ?? "";
    expect(page).toContain("Live Bots");
    expect(page).not.toContain("Live Agents");
    expect(page).not.toContain("Live agents");
    expect(container.querySelector('section[aria-label="Live bots"]')).toBeTruthy();
  });

  it("says what each bot is: a type chip and a trading-style chip", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      const group = card.querySelector('[role="group"]')!;
      expect(group).toBeTruthy();
      // The pair has a name of its own for assistive technology ...
      expect(group.getAttribute("aria-label")).toMatch(/^(Agent|Strategy), /);
      // ... and the visible chips spell the same two words out.
      const chips = [...group.children].map((chip) => chip.textContent?.trim());
      expect(chips).toHaveLength(2);
      expect(["Agent", "Strategy"]).toContain(chips[0]);
      // A style from the Design stage's own list.
      expect(STRATEGY_TYPES.map((type) => type.value)).toContain(chips[1]);
      // Not controls: nothing to click or tab to.
      expect(group.querySelector("button")).toBeNull();
      expect(group.querySelector("a")).toBeNull();
      expect(group.querySelector("[tabindex]")).toBeNull();
    }

    // Stable Churn is the user's example: Agent - Market Making.
    expect(cards[0].querySelector('[role="group"]')?.getAttribute("aria-label")).toBe(
      "Agent, Market Making",
    );
    const kinds = cards.map((card) =>
      card.querySelector('[role="group"]')?.getAttribute("aria-label")?.split(", ")[0],
    );
    expect(kinds).toEqual(["Agent", "Strategy", "Agent"]);
  });

  it("labels the real BTC hourly chart as a snapshot, not sample data", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const hourly = [...container.querySelectorAll('svg[role="img"]')].find((svg) =>
      (svg.getAttribute("aria-label") ?? "").startsWith("BTC hourly"),
    );
    expect(hourly?.getAttribute("aria-label")).toBe("BTC hourly price chart, real snapshot");
  });

  it("shows the three live bots, each with the chart and the Exchange row", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual(["Stable Churn", "GateForum", "JEV"]);
    for (const card of cards) {
      expect(card.textContent).toContain("Realized / Unrealized");
      // The venue is a row now, not the line under the name.
      expect([...card.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
        "Exchange",
        "Pair",
        "Filled Orders Qty",
        "Volume",
        "Agent Started",
        "Total Runtime",
      ]);
      // The 7-day bars sit after the P&L block and before the rows.
      const chart = card.querySelector('svg[role="img"]') as SVGElement;
      expect(chart.getAttribute("aria-label")).toContain("daily P&L");
      expect(chart.getAttribute("aria-label")).toContain("sample data");
      expect(chart.querySelectorAll('rect[fill="var(--color-green)"]').length).toBeGreaterThan(0);
      expect(chart.querySelectorAll('rect[fill="var(--color-red)"]').length).toBeGreaterThan(0);
      expect(chart.querySelectorAll('[data-zero="true"]')).toHaveLength(1);
      const dl = card.querySelector("dl")!;
      expect(chart!.compareDocumentPosition(dl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(card.textContent).toContain("22");
      expect(card.textContent).toContain("28");
      // The header carries what the bot is, not a link into Build.
      expect(card.querySelector('button[aria-label^="Improve"]')).toBeNull();
      expect([...card.querySelectorAll("button")].some((b) => b.textContent?.trim() === "Improve")).toBe(false);
    }
    expect(cards.map((c) => c.querySelectorAll("dd")[0]?.textContent)).toEqual([
      "Binance (spot)",
      "Gate (perps)",
      "Meteora",
    ]);
    const started = cards.map((c) => c.querySelectorAll("dd")[4]?.textContent);
    const runtime = cards.map((c) => c.querySelectorAll("dd")[5]?.textContent);
    expect(started).toEqual(["25-Nov-26 at 12:55 pm", "26-Nov-26 at 9:40 am", "28-Nov-26 at 12:55 pm"]);
    expect(runtime).toEqual(["3D 2H 30Mins", "2D 5H 45Mins", "2H 30Mins"]);
  });

  it("keeps every sample value different for each live agent", () => {
    const fields = [
      "pnl",
      "pnlPct",
      "realized",
      "unrealized",
      "pair",
      "filledOrders",
      "volume",
      "agentStarted",
      "totalRuntime",
    ] as const;
    for (const field of fields) {
      const values = SAMPLE.agents.map((a) => a[field]);
      expect(new Set(values).size, `${field} repeats across the live agents`).toBe(SAMPLE.agents.length);
    }
  });

  it("labels the page and the news card as sample data", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const badges = [...container.querySelectorAll("span")].filter((s) => s.textContent === "Sample data");
    expect(badges.length).toBeGreaterThanOrEqual(2);
    const news = [...container.querySelectorAll("article")].find((a) => a.textContent?.includes("Top News"));
    expect(news?.textContent).toContain("Sample data");
  });

  it("shows the real BTC snapshot on the meter, the timeframes and the hourly chart", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const text = container.textContent ?? "";
    const cards = [...container.querySelectorAll("article")];
    const card = (title: string) => cards.find((a) => a.querySelector("h2")?.textContent?.startsWith(title));

    const meter = card("BTC Meter")!;
    const frames = card("BTC Price Timeframes")!;
    const hourly = card("BTC hourly")!;
    expect(meter).toBeTruthy();
    expect(frames).toBeTruthy();
    expect(hourly).toBeTruthy();

    // The figures, as the widgets format them.
    expect(meter.textContent).toContain(String(BTC_SNAPSHOT.meter.value));
    expect(meter.textContent).toContain(BTC_SNAPSHOT.meter.label);
    expect(frames.textContent).toContain("$58,716");
    for (const change of BTC_SNAPSHOT.changes) {
      expect(frames.textContent).toContain(`${change.pct >= 0 ? "+" : "-"}${Math.abs(change.pct).toFixed(1)}%`);
    }

    // The quiet line replaces "Live": a snapshot, named and dated.
    expect(meter.textContent).toContain("Real BTC snapshot · Alternative.me Fear & Greed · 29 Nov 2026, 08:43 UTC");
    expect(frames.textContent).toContain("Real BTC snapshot · Binance · 29 Nov 2026, 08:43 UTC");
    expect(hourly.textContent).toContain("Real BTC snapshot · Binance · 29 Nov 2026, 08:43 UTC");
    for (const widget of [meter, frames, hourly]) {
      expect(widget.textContent).not.toContain("Live");
      expect(widget.textContent).not.toContain("Sample data");
    }
    // The page badge and the other widgets still say sample data.
    expect(text).toContain("Sample data");
  });

  it("keeps the snapshot's price, hourly close and 1h/24h changes in agreement", () => {
    const { price, hourly, changes, meter, capturedAt, source } = BTC_SNAPSHOT;

    expect(hourly).toHaveLength(48);
    // The price is the last hourly close, rounded the way the card shows it.
    expect(price).toBe(Math.round(hourly[hourly.length - 1]));

    // The two short changes follow from those closes, to the one decimal shown.
    const pct = (now: number, then: number) => Math.round((now / then - 1) * 1000) / 10;
    expect(changes[0]).toEqual({ label: "1h", pct: pct(hourly[47], hourly[46]) });
    expect(changes[1]).toEqual({ label: "24h", pct: pct(hourly[47], hourly[23]) });

    // The meter is on its own 0-100 scale, the one the gauge draws.
    expect(meter.value).toBeGreaterThanOrEqual(0);
    expect(meter.value).toBeLessThanOrEqual(100);
    expect(meter.label.length).toBeGreaterThan(0);
    expect(meter.source).toContain("Alternative.me");

    // The stamp is a real UTC instant, so the caption can be checked.
    expect(capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(Number.isNaN(Date.parse(capturedAt))).toBe(false);
    expect(source).toBe("Binance");
  });

  it("fetches nothing: the snapshot is baked in", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderAt("/", <Dashboard />);
    await flush();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("has no link that goes anywhere", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const links = [...container.querySelectorAll("a")];
    expect(links).toHaveLength(5);
    for (const a of links) expect(a.getAttribute("href")).toBe("#");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => {
      links[0].dispatchEvent(click);
    });
    expect(click.defaultPrevented).toBe(true);
  });

  it("draws every chart without a network call", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderAt("/", <Dashboard />);
    await flush();
    expect(container.querySelectorAll("svg[role='img']").length).toBeGreaterThanOrEqual(4);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("Home", () => {
  it("shows the Dashboard at a bare /", async () => {
    renderAt("/", <Home />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Condor Dashboard");
  });

  it("keeps the wizard's address on the Dashboard", async () => {
    renderAt("/?onboarding=1", <Home />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Condor Dashboard");
    expect(container.querySelector('[data-testid="where"]')?.textContent).toBe("/?onboarding=1");
  });

  it("forwards chat deep links to /chat with their query string", async () => {
    renderAt("/?panel=loops", <Home />);
    await flush();
    expect(container.querySelector('[data-testid="where"]')?.textContent).toBe("/chat?panel=loops");
    expect(container.textContent).toContain("chat home");
  });

  it("knows which parameters are chat links", () => {
    expect(isChatLink("?conversation=abc")).toBe(true);
    expect(isChatLink("?agent=condor&ask=hi")).toBe(true);
    expect(isChatLink("?panel=desk&desk=execution")).toBe(true);
    expect(isChatLink("?onboarding=1")).toBe(false);
    expect(isChatLink("")).toBe(false);
  });
});
