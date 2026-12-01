/**
 * The showcase Explore page: four tabs in the URL, the two lists, the source
 * filter and the one set of real links.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { STRATEGY_TYPES } from "@/pages/build/sample/designData";

import {
  BLOGS,
  BOTCAMP_URL,
  CHANNELS,
  LESSONS,
  LIVE_NOW,
  NEWS,
  OPPORTUNITIES,
  STRATEGIES,
} from "./explore/sampleData";

const { Explore, HubRedirect } = await import("./Explore");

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

function renderAt(path: string) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Explore />
        <Where />
      </MemoryRouter>,
    );
  });
}

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
  await flush();
}

const panel = () => container.querySelector('[role="tabpanel"]') as HTMLElement;
const tabs = () => [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
const tabNamed = (name: string) =>
  tabs().find((t) => t.textContent?.replace(/\d+/g, "").trim() === name) as HTMLButtonElement;
const chips = () =>
  [...container.querySelectorAll('[role="group"] button')] as HTMLButtonElement[];
const chipNamed = (name: string) =>
  chips().find((c) => c.textContent?.replace(/\d+/g, "").trim() === name) as HTMLButtonElement;
const where = () => container.querySelector('[data-testid="where"]')?.textContent ?? "";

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

describe("Explore", () => {
  it("follows the saved Style: plain on Style 1, navy bleed on Style 2", async () => {
    localStorage.setItem("condor.dashboard.style.v1", "dashboard-1");
    renderAt("/explore");
    await flush();
    expect(container.querySelector("[data-dash-frame]")).toBeNull();
    expect(container.querySelector(".dash2")).toBeNull();
    expect(
      [...container.querySelectorAll("div")].some((el) => el.className.includes("max-w-[1400px]")),
    ).toBe(true);

    localStorage.setItem("condor.dashboard.style.v1", "dashboard-2");
    // Re-mount so the page re-reads the saved style (same as a navigation).
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/explore");
    await flush();
    const ground = container.querySelector('[data-dash-frame="bleed"]') as HTMLElement;
    expect(ground).not.toBeNull();
    expect(ground.classList.contains("dash2")).toBe(true);
    expect(container.querySelectorAll("[data-dash-frame]")).toHaveLength(1);
  });

  it("renders three tabs — Live Bots, Bots Hub, What's new — and lands on Live Bots", async () => {
    renderAt("/explore");
    await flush();
    expect(tabs().map((t) => t.textContent?.replace(/\d+/g, "").trim())).toEqual([
      "Live Bots",
      "Bots Hub",
      "What's new",
    ]);
    // No separate Strategies or Agents tab any more.
    const names = tabs().map((t) => t.textContent?.replace(/\d+/g, "").trim());
    expect(names).not.toContain("Strategies");
    expect(names).not.toContain("Agents");
    expect(tabNamed("Live Bots").getAttribute("aria-selected")).toBe("true");
    // What's new counts every card it now holds: posts, lessons, blogs, opportunities.
    expect(tabNamed("What's new").textContent).toContain(
      String(NEWS.length + LESSONS.length + BLOGS.length + OPPORTUNITIES.length),
    );
    // The landing is the live bots, so a bare /explore shows them, not the lessons.
    expect(panel().textContent).toContain("Live bots");
    expect(panel().textContent).not.toContain("Four short lessons");
    // The livestream card now lives on What's new, not here.
    expect(panel().textContent).not.toContain("Next livestream");
    // Live now and Browse left this tab.
    expect(panel().textContent).not.toContain("Live now");
    expect(panel().textContent).not.toContain("Browse");
  });

  it("lands an old ?tab=overview link on What's new with Get Started selected", async () => {
    renderAt("/explore?tab=overview");
    await flush();
    await flush();
    expect(tabNamed("What's new").getAttribute("aria-selected")).toBe("true");
    expect(where()).toBe("/explore?tab=news&filter=get-started");
    expect(chipNamed("Get Started").getAttribute("aria-pressed")).toBe("true");
    for (const lesson of LESSONS) expect(panel().textContent).toContain(lesson.title);
  });

  it("puts the selected tab in ?tab=bots when Bots Hub is clicked", async () => {
    renderAt("/explore");
    await flush();
    await click(tabNamed("Bots Hub"));
    expect(where()).toBe("/explore?tab=bots");
    expect(tabNamed("Bots Hub").getAttribute("aria-selected")).toBe("true");
    expect(panel().textContent).toContain("Rule-based: fixed rules decide when to quote, enter and exit.");
    for (const strategy of STRATEGIES) expect(panel().textContent).toContain(strategy.name);
  });

  it("maps the old ?tab=strategies and ?tab=agents links onto Bots Hub", async () => {
    for (const legacy of ["strategies", "agents"]) {
      renderAt(`/explore?tab=${legacy}`);
      await flush();
      expect(tabNamed("Bots Hub").getAttribute("aria-selected")).toBe("true");
      // The address is rewritten, so the tab and the URL agree.
      expect(where()).toBe("/explore?tab=bots");
      act(() => root.unmount());
      root = createRoot(container);
    }
  });

  it("moves tabs with the arrow, Home and End keys in the new order", async () => {
    renderAt("/explore");
    await flush();
    // A bare /explore opens on Live Bots, the first tab.
    expect(tabNamed("Live Bots").getAttribute("aria-selected")).toBe("true");

    await act(async () => {
      tabNamed("Live Bots").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    await flush();
    expect(tabNamed("Bots Hub").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabNamed("Bots Hub"));

    // End reaches the last tab, What's new.
    await act(async () => {
      tabNamed("Bots Hub").dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    });
    await flush();
    expect(tabNamed("What's new").getAttribute("aria-selected")).toBe("true");

    // What's new is last, so ArrowRight clamps rather than wrapping; Home returns.
    await act(async () => {
      tabNamed("What's new").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    await flush();
    expect(tabNamed("What's new").getAttribute("aria-selected")).toBe("true");

    await act(async () => {
      tabNamed("What's new").dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    });
    await flush();
    expect(tabNamed("Live Bots").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabNamed("Live Bots"));
  });

  it("opens Live Bots from ?tab=live-bots and lists all six sample bots", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    expect(tabNamed("Live Bots").getAttribute("aria-selected")).toBe("true");
    expect(panel().textContent).toContain("Live bots");
    expect(panel().textContent).toContain("Sample data");
    const cards = [...panel().querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(6);
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual(LIVE_NOW.map((n) => n.name));
    // No dead chart button and no Improve on a catalogue card.
    expect(panel().textContent).not.toContain("coming soon");
    expect(panel().textContent).not.toContain("Improve");
  });

  it("says the live bots are the team's long-term bots, not a sample of six", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const hint = panel().textContent ?? "";
    expect(hint).toContain(
      "These are long-term bots deployed by the Hummingbot team, running to keep testing and improving strategies and agents.",
    );
    expect(hint).not.toContain("Six sample bots");
    // The team reads an em dash as machine-written copy.
    expect(hint).not.toContain("—");
  });

  it("shows a different version under each bot's name", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const cards = [...panel().querySelectorAll('section[aria-label="Live bots"] article')] as HTMLElement[];
    const shown = cards.map((card) => {
      const name = card.querySelector("h3") as HTMLElement;
      const version = name.nextElementSibling as HTMLElement;
      expect(version.tagName).toBe("P");
      expect(version.className).toContain("text-[var(--color-text-muted)]");
      return version.textContent?.trim();
    });
    expect(shown).toEqual(LIVE_NOW.map((item) => item.version));
    expect(new Set(shown).size).toBe(LIVE_NOW.length);
    for (const version of shown) expect(version).toMatch(/^v\d+\.\d+\.\d+$/);
  });

  it("draws daily P&L bars only on Directional and classic-style cards", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const cards = [...panel().querySelectorAll('section[aria-label="Live bots"] article')] as HTMLElement[];
    expect(cards).toHaveLength(6);

    // Market Making and LP replace the bars; Directional and Cross Exchange MM keep them.
    const withBars = cards.filter((card) => card.querySelector('svg[role="img"][aria-label*="daily P&L"]'));
    expect(withBars.map((c) => c.querySelector("h3")?.textContent)).toEqual([
      "GateForum",
      "Cross-exchange market making",
    ]);

    const redDays = withBars.map((card) => {
      const svg = card.querySelector('svg[role="img"]') as SVGElement;
      expect(svg.getAttribute("aria-label")).toContain("sample data");
      const green = [...svg.querySelectorAll('rect[fill="var(--color-green)"]')];
      const red = [...svg.querySelectorAll('rect[fill="var(--color-red)"]')];
      expect(green.length).toBeGreaterThan(0);
      expect(red.length).toBeGreaterThan(0);
      expect(svg.querySelectorAll('[data-zero="true"]')).toHaveLength(1);
      expect(green.length + red.length).toBe(7);
      for (const day of ["22", "23", "24", "25", "26", "27", "28"]) {
        expect(svg.textContent).toContain(day);
      }
      return red.map((bar) => bar.getAttribute("x")).join(",");
    });
    expect(new Set(redDays).size).toBeGreaterThan(1);
    expect(panel().textContent).not.toContain("1.0003");
  });

  it("branches Live Bots card rows by trading style", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const cards = [...panel().querySelectorAll('section[aria-label="Live bots"] article')] as HTMLElement[];
    const byName = Object.fromEntries(cards.map((c) => [c.querySelector("h3")?.textContent ?? "", c]));

    const mm = byName["Stable Churn"];
    expect(mm.textContent).toContain("Spread earned");
    expect(mm.textContent).toContain("Inventory");
    expect(mm.textContent).not.toContain("Filled Orders Qty");
    expect(mm.querySelector('svg[role="img"][aria-label*="daily P&L"]')).toBeNull();
    expect([...mm.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
      "Exchange",
      "Pair",
      "Avg spread",
      "Fill rate",
      "Inventory",
      "Volume",
      "Bot Started",
      "Total Runtime",
    ]);
    expect(mm.textContent?.split("Binance (spot)").length).toBe(2);

    const lp = byName.JEV;
    expect(lp.textContent).toContain("Fees earned");
    expect(lp.textContent).toContain("Impermanent loss");
    expect(lp.textContent).toContain("In range");
    expect(lp.textContent).toContain("Range");
    expect(lp.querySelector('svg[role="img"][aria-label*="daily P&L"]')).toBeNull();

    const dir = byName.GateForum;
    expect(dir.textContent).toContain("Win rate");
    expect(dir.textContent).toContain("Max DD");
    expect(dir.textContent).toContain("Realized / Unrealized");
    const chart = dir.querySelector('svg[role="img"]') as SVGElement;
    expect(chart.getAttribute("aria-label")).toContain("daily P&L");
    expect([...dir.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
      "Exchange",
      "Pair",
      "Filled Orders Qty",
      "Volume",
      "Win rate",
      "Max DD",
      "Bot Started",
      "Total Runtime",
    ]);

    const xemm = byName["Cross-exchange market making"];
    expect([...xemm.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
      "Exchange",
      "Pair",
      "Filled Orders Qty",
      "Volume",
      "Bot Started",
      "Total Runtime",
    ]);
    expect(xemm.textContent).not.toContain("Win rate");
    expect(xemm.textContent).not.toContain("Spread earned");
  });

  it("opens with the community intro and the Bots Hub tab", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    expect(container.textContent).toContain(
      "This is where you discover and learn from interesting Agents and Strategies built by community members. You then build on them, deploy, and improve.",
    );
    // No em dash in the new copy: the team reads one as machine-written.
    const lede = container.querySelector("h1")?.nextElementSibling?.textContent ?? "";
    expect(lede).toContain("discover and learn from interesting Agents");
    expect(lede).not.toContain("—");
    expect(tabNamed("Bots Hub").getAttribute("aria-selected")).toBe("true");
    // The id is still bots, so a ?tab=bots link keeps working.
    expect(where()).toBe("/explore?tab=bots");
  });

  it("offers Use as starting point on hub cards and no Improve this", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const starts = [...panel().querySelectorAll("button")].filter((b) =>
      (b.getAttribute("aria-label") ?? "").startsWith("Use "),
    );
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.every((b) => b.textContent?.trim() === "Use as starting point")).toBe(true);
    expect(panel().textContent).not.toContain("Improve this");
    expect([...panel().querySelectorAll("button")].some((b) => (b.getAttribute("aria-label") ?? "").startsWith("Improve "))).toBe(false);

    // The action still opens Build's Design stage with the item.
    await click(starts[0]);
    expect(where()).toContain("/build?stage=design");
    expect(where()).toContain("intent=use");
  });

  it("puts the four lessons under the Get Started filter, as cards with no date", async () => {
    renderAt("/explore?tab=news&filter=get-started");
    await flush();
    expect(chipNamed("Get Started").getAttribute("aria-pressed")).toBe("true");
    const section = panel().querySelector('section[aria-label="Get Started"]') as HTMLElement;
    expect(section).not.toBeNull();
    const cards = [...section.querySelectorAll("article")];
    expect(cards).toHaveLength(LESSONS.length);
    for (const lesson of LESSONS) expect(section.textContent).toContain(lesson.title);
    // A lesson has no date, so its card prints none.
    for (const card of cards) expect(card.textContent ?? "").not.toMatch(/[0-9]{2} [A-Z]{3}/);
    // Every card carries its own play control, and none of the old h3 toggle.
    expect(cards.every((card) => card.querySelector("button")?.getAttribute("aria-label")?.startsWith("Play the"))).toBe(true);
    expect(panel().querySelector("[aria-expanded]")).toBeNull();
    expect(panel().textContent).not.toContain("Video summary");
    // Nothing from another kind leaks into this filter.
    expect(section.textContent).not.toContain(NEWS[0].title);
  });

  it("opens one lesson video in a dialog, and closes it on Escape", async () => {
    renderAt("/explore?tab=news&filter=get-started");
    await flush();
    expect(container.querySelector('[role="dialog"]')).toBeNull();

    const playButtons = () =>
      [...panel().querySelectorAll("button")].filter((b) =>
        (b.getAttribute("aria-label") ?? "").startsWith("Play the"),
      );
    const first = playButtons()[0];
    expect(first).toBeTruthy();
    await click(first);

    const dialogs = () => container.querySelectorAll('[role="dialog"]');
    expect(dialogs()).toHaveLength(1);
    expect(dialogs()[0].getAttribute("aria-label")).toBe(LESSONS[0].title);
    const frame = dialogs()[0].querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe(
      `https://www.youtube-nocookie.com/embed/${LESSONS[0].youtube}`,
    );
    expect(frame.getAttribute("src")).not.toContain("?");
    expect(dialogs()[0].textContent).toContain("Sample data");
    // Only the open lesson's id is mounted.
    expect(container.querySelectorAll("iframe")).toHaveLength(1);

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    await flush();
    expect(dialogs()).toHaveLength(0);
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("keeps Strategies exactly as they were, in the right-hand column", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const strategies = panel().querySelector('section[aria-label="Strategies"]') as HTMLElement;
    expect(strategies.textContent).toContain("Strategies");
    expect(strategies.textContent).toContain("Risk:");
    expect(strategies.textContent).toContain("Video coming");
    for (const strategy of STRATEGIES) expect(strategies.textContent).toContain(strategy.name);
    // No dialog from a Strategies video box.
    await click([...strategies.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.includes("video, coming soon"))!);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it("puts Agents left of Strategies, with the four ready agents first", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const agents = panel().querySelector('section[aria-label="Agents"]') as HTMLElement;
    const strategies = panel().querySelector('section[aria-label="Strategies"]') as HTMLElement;
    // Agents come first in the DOM, so they stack first on a phone too.
    expect(agents.compareDocumentPosition(strategies) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const ready = [...agents.querySelectorAll('ul[aria-label="Agents, ready to use"] li')];
    expect(ready).toHaveLength(4);
    expect(ready.map((row) => row.querySelector("h3")?.textContent)).toEqual([
      "Directional Trader",
      "Fundamental Analyst",
      "Market Making Expert",
      "Solana DEX LP Expert",
    ]);
    // They are normal rows: no lock, and they carry the Agents tab's old action.
    for (const row of ready) {
      expect(row.getAttribute("aria-disabled")).toBeNull();
      expect(row.querySelector("button")).toBeTruthy();
      expect(row.textContent).toContain("Sample data");
    }
    expect(agents.querySelectorAll('[aria-label="Hackathon agents"] li')).toHaveLength(14);
  });

  it("locks the 14 hackathon agents while signed out, with the Botcamp panel above them", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const agents = panel().querySelector('section[aria-label="Agents"]') as HTMLElement;
    const locked = [...agents.querySelectorAll('ul[aria-label="Hackathon agents"] li')];
    expect(locked).toHaveLength(14);
    expect(agents.textContent).toContain("14 Hackathon Agents");
    expect(agents.textContent).toContain("Locked");
    for (const row of locked) {
      expect(row.getAttribute("aria-disabled")).toBe("true");
      expect(row.textContent).toContain("Locked");
      expect(row.querySelector("button")).toBeNull();
      expect(row.querySelector("a")).toBeNull();
    }
    // The panel sits between the sub-heading and the 14.
    const panelEl = agents.querySelector("label")?.closest("div.rounded-xl") as HTMLElement;
    expect(panelEl?.textContent).toContain("Sign in to Botcamp to unlock the 14 hackathon agents");
    expect(panelEl!.compareDocumentPosition(agents.querySelector('ul[aria-label="Hackathon agents"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sends Log in and Create account to Botcamp in a new tab", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const links = [...panel().querySelectorAll('a[href*="botcamp"]')] as HTMLAnchorElement[];
    expect(links.map((a) => a.textContent?.trim())).toEqual(["Log in", "Create account"]);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("https://www.botcamp.xyz");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  it("unlocks the 14 when the demo switch says signed in", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const agents = () => panel().querySelector('section[aria-label="Agents"]') as HTMLElement;
    expect(agents().textContent).toContain("Locked");

    const toggle = panel().querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    await act(async () => {
      toggle.click();
    });
    await flush();

    expect(agents().textContent).not.toContain("Locked");
    expect(agents().textContent).toContain("Signed in to Botcamp (sample)");
    const rows = [...agents().querySelectorAll('ul[aria-label="Hackathon agents"] li')];
    expect(rows).toHaveLength(14);
    for (const row of rows) {
      expect(row.getAttribute("aria-disabled")).toBeNull();
      expect(row.querySelector("button")).toBeTruthy();
    }
    // The flag is what the helper reads, so a reload keeps the demo state.
    expect(localStorage.getItem("botcampSignedIn")).toBe("1");
  });

  it("has no real href except the three channel links and the two Botcamp links", async () => {
    renderAt("/explore");
    await flush();
    const collect = () => [...container.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!);
    const hrefs = collect();
    await click(tabNamed("Bots Hub"));
    hrefs.push(...collect());
    await click(tabNamed("What's new"));
    hrefs.push(...collect());

    const allowed = new Set(["#", BOTCAMP_URL, ...CHANNELS.map((c) => c.url)]);
    for (const href of hrefs) expect(allowed.has(href), `unexpected href ${href}`).toBe(true);
    expect(new Set(hrefs.filter((h) => h !== "#"))).toEqual(new Set([BOTCAMP_URL, ...CHANNELS.map((c) => c.url)]));
  });

  it("puts Next livestream at the top of the right column with Follow under it", async () => {
    renderAt("/explore?tab=news");
    await flush();
    const column = panel().querySelector('[aria-label="Follow the official channels"]')!.parentElement!;
    const live = panel().querySelector('[aria-label="Next livestream"]') as HTMLElement;
    expect(live).not.toBeNull();
    expect(column.contains(live)).toBe(true);
    expect(live.textContent).toContain("Next livestream");
    expect(live.textContent).toContain("Set a reminder");
    expect(live.textContent).toContain("Sample data");
    // The livestream is the first thing in that column, and Follow follows it.
    const follow = panel().querySelector('[aria-label="Follow the official channels"]') as HTMLElement;
    expect(column.firstElementChild).toBe(live);
    expect(live.compareDocumentPosition(follow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The cards stay on the left, and they are the left-hand cell of the row.
    const cards = column.previousElementSibling as HTMLElement;
    expect(cards.contains(live)).toBe(false);
    expect(cards.querySelectorAll('section[aria-label]').length).toBeGreaterThan(0);
  });

  it("draws the Live marker on the left and the Dashboard chips on the right", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const card = panel().querySelector('section[aria-label="Live bots"] article') as HTMLElement;
    const header = card.querySelector("div") as HTMLElement;
    const live = [...header.querySelectorAll("span")].find((s) => s.textContent?.trim() === "Live") as HTMLElement;
    const chips = header.querySelector('[role="group"]') as HTMLElement;
    expect(live).toBeTruthy();
    expect(chips).toBeTruthy();
    // Live is the left-hand item of the header; the chips sit on the right.
    expect(header.firstElementChild).toBe(live);
    expect(header.lastElementChild).toBe(chips);

    // Both chips come from the shared component, kind first, then style.
    const kindChip = chips.querySelector('[data-bot-chip="kind"]') as HTMLElement;
    const styleChip = chips.querySelector('[data-bot-chip="style"]') as HTMLElement;
    expect(kindChip).toBeTruthy();
    expect(styleChip).toBeTruthy();
    expect(chips.firstElementChild).toBe(kindChip);
    expect(chips.lastElementChild).toBe(styleChip);
    expect(kindChip.className).toContain("border-[var(--color-primary)]/35");
    expect(kindChip.querySelector("svg")?.getAttribute("class")).toContain("h-3");
    expect(kindChip.textContent?.trim()).toBe(LIVE_NOW[0].type === "agent" ? "Agent" : "Strategy");
    expect(styleChip.textContent?.trim()).toBe(LIVE_NOW[0].strategyType);
    expect(chips.getAttribute("aria-label")).toBe(
      `${LIVE_NOW[0].type === "agent" ? "Agent" : "Strategy"}, ${LIVE_NOW[0].strategyType}`,
    );
  });

  it("gives each Live Bots card its trading style beside the kind chip", async () => {
    renderAt("/explore?tab=live-bots");
    await flush();
    const cards = [...panel().querySelectorAll('section[aria-label="Live bots"] article')] as HTMLElement[];
    expect(cards).toHaveLength(6);
    const styles = cards.map((card) => {
      const groups = [...card.querySelectorAll('[role="group"]')] as HTMLElement[];
      const chips = groups.find((g) => g.querySelector('[data-bot-chip="style"]')) as HTMLElement;
      expect(chips).toBeTruthy();
      return chips.querySelector('[data-bot-chip="style"]')?.textContent?.trim();
    });
    // The three shared bots keep the Dashboard's own styles.
    expect(styles.slice(0, 3)).toEqual(["Market Making", "Directional", "LP"]);
    // The three strategy cards take styles from Build's list.
    expect(styles.slice(3)).toEqual(["Market Making", "Market Making", "Cross Exchange MM"]);
    const taxonomy: readonly string[] = STRATEGY_TYPES.map((type) => type.value);
    for (const style of styles) expect(taxonomy).toContain(style);
  });

  it("puts one Build taxonomy style chip on every Bots Hub card", async () => {
    renderAt("/explore?tab=bots");
    await flush();
    const allRows = [
      ...panel().querySelectorAll('section[aria-label="Agents"] li'),
      ...panel().querySelectorAll('section[aria-label="Strategies"] li'),
    ];
    expect(allRows).toHaveLength(28);
    const taxonomy: readonly string[] = STRATEGY_TYPES.map((type) => type.value);
    const found = new Set<string>();
    for (const row of allRows) {
      const chips = [...row.querySelectorAll('[data-bot-chip="style"]')];
      expect(chips).toHaveLength(1);
      const text = chips[0].textContent?.trim() ?? "";
      expect(taxonomy).toContain(text);
      found.add(text);
    }
    // Every label on the page comes from the one taxonomy.
    expect([...found].every((label) => taxonomy.includes(label))).toBe(true);
  });

  it("filters What's new in order, with the new feeds after Get Started", async () => {
    renderAt("/explore?tab=news");
    await flush();
    const order = chips().map((c) => c.textContent?.replace(/\d+/g, "").trim());
    expect(order).toEqual([
      "All",
      "Livestream",
      "X",
      "Discord",
      "Botcamp",
      "Get Started",
      "Blogs",
      "Opportunities",
    ]);
    const total = NEWS.length + LESSONS.length + BLOGS.length + OPPORTUNITIES.length;
    expect(chipNamed("All").textContent).toContain(String(total));
    expect(chipNamed("Livestream").textContent).toContain("3");
    expect(chipNamed("X").textContent).toContain("3");
    expect(chipNamed("Discord").textContent).toContain("2");
    expect(chipNamed("Botcamp").textContent).toContain("3");
    expect(chipNamed("Get Started").textContent).toContain(String(LESSONS.length));
    expect(chipNamed("Blogs").textContent).toContain(String(BLOGS.length));
    expect(chipNamed("Opportunities").textContent).toContain(String(OPPORTUNITIES.length));
  });

  it("shows one section and its own cards per kind, never one mixed list", async () => {
    renderAt("/explore?tab=news");
    await flush();
    // Reading order: the wide column first, then the stack under Next livestream.
    const sections = [...panel().querySelectorAll("section[aria-label]")].map((s) => s.getAttribute("aria-label"));
    expect(sections).toEqual([
      "Livestreams",
      "X",
      "Botcamp",
      "Get Started",
      "Blogs",
      "Discord",
      "Opportunities",
    ]);
    const count = (label: string) =>
      panel().querySelectorAll(`section[aria-label="${label}"] article`).length;
    expect(count("Livestreams")).toBe(NEWS.filter((n) => n.kind === "livestream").length);
    expect(count("X")).toBe(NEWS.filter((n) => n.kind === "x").length);
    expect(count("Discord")).toBe(NEWS.filter((n) => n.kind === "discord").length);
    expect(count("Botcamp")).toBe(NEWS.filter((n) => n.kind === "botcamp").length);
    expect(count("Get Started")).toBe(LESSONS.length);
    expect(count("Blogs")).toBe(BLOGS.length);
    expect(count("Opportunities")).toBe(OPPORTUNITIES.length);
    // No single list holds every kind any more.
    expect(panel().querySelectorAll("ol > li")).toHaveLength(0);
    // Every kind sits in a bordered box, not loose tiles under a heading.
    for (const box of panel().querySelectorAll("section[aria-label]")) {
      expect(box.className).toContain("rounded-xl");
      expect(box.className).toContain("border");
      expect(box.querySelector("h3")).not.toBeNull();
    }
    // Discord and Opportunities stack in the Next livestream column, in that order.
    const live = panel().querySelector('[aria-label="Next livestream"]') as HTMLElement;
    const rail = live.parentElement as HTMLElement;
    const discordBox = panel().querySelector('section[aria-label="Discord"]') as HTMLElement;
    const oppsBox = panel().querySelector('section[aria-label="Opportunities"]') as HTMLElement;
    expect(rail.contains(discordBox)).toBe(true);
    expect(rail.contains(oppsBox)).toBe(true);
    expect(live.compareDocumentPosition(discordBox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(discordBox.compareDocumentPosition(oppsBox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // One filter narrows to its own section only.
    await click(chipNamed("Botcamp"));
    expect([...panel().querySelectorAll("section[aria-label]")].map((s) => s.getAttribute("aria-label"))).toEqual([
      "Botcamp",
    ]);

    expect(where()).toBe("/explore?tab=news&filter=botcamp");
    for (const item of NEWS.filter((n) => n.kind === "botcamp")) {
      expect(panel().textContent).toContain(item.title);
    }
    expect(panel().textContent).not.toContain(NEWS.find((n) => n.kind === "livestream")!.title);

    // Picked as a filter, a right-column kind takes the wide column instead of
    // leaving it empty.
    await click(chipNamed("Discord"));
    const only = panel().querySelector('section[aria-label="Discord"]') as HTMLElement;
    const nextLive = panel().querySelector('[aria-label="Next livestream"]') as HTMLElement;
    expect(nextLive.parentElement?.contains(only)).toBe(false);
  });

  it("shows blog posts under the Blogs filter, each with its outlet and a sample chip", async () => {
    renderAt("/explore?tab=news&filter=blogs");
    await flush();
    const section = panel().querySelector('section[aria-label="Blogs"]') as HTMLElement;
    expect(section).not.toBeNull();
    const cards = [...section.querySelectorAll("article")];
    expect(cards).toHaveLength(BLOGS.length);
    for (const post of BLOGS) {
      expect(section.textContent).toContain(post.title);
      expect(section.textContent).toContain(post.outlet);
    }
    expect(cards[0].textContent).toContain("Blog");
    expect(cards[0].textContent).toContain("Read the post");
    expect(cards[0].textContent).toContain("Sample");
  });

  it("shows partner promos, arbitrage and points under Opportunities", async () => {
    renderAt("/explore?tab=news&filter=opportunities");
    await flush();
    const section = panel().querySelector('section[aria-label="Opportunities"]') as HTMLElement;
    expect(section).not.toBeNull();
    const cards = [...section.querySelectorAll("article")];
    expect(cards).toHaveLength(OPPORTUNITIES.length);
    for (const item of OPPORTUNITIES) {
      expect(section.textContent).toContain(item.title);
      expect(section.textContent).toContain(item.partner);
      expect(section.textContent).toContain(item.tag);
    }
    expect(cards[0].textContent).toContain("Learn more");
    expect(cards[0].textContent).toContain("Sample");
  });

  it("follows LinkedIn and Reddit after the original three, in a new tab", async () => {
    renderAt("/explore?tab=news");
    await flush();
    const links = [...panel().querySelectorAll('aside a[href]')] as HTMLAnchorElement[];
    expect(links).toHaveLength(5);
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://www.youtube.com/@hummingbot",
      "https://x.com/_hummingbot",
      "https://discord.gg/hummingbot",
      "https://www.linkedin.com/company/hummingbot-foundation",
      "https://www.reddit.com/r/Hummingbot/",
    ]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(panel().textContent).toContain("Hummingbot on LinkedIn");
    expect(panel().textContent).toContain("r/Hummingbot");
  });

  it("opens the three channel links in a new tab without a referrer", async () => {
    renderAt("/explore?tab=news");
    await flush();
    const links = [...container.querySelectorAll("a[target='_blank']")];
    const hrefs = links.map((a) => a.getAttribute("href"));
    // The livestream card adds a second YouTube link beside the Follow row.
    expect(new Set(hrefs)).toEqual(new Set(CHANNELS.map((c) => c.url)));
    expect(hrefs.filter((h) => h === CHANNELS[0].url)).toHaveLength(2);
    for (const link of links) expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("marks sample text as sample, and leaves the real strategy list unmarked", async () => {
    renderAt("/explore");
    await flush();
    // The live bots and their sample numbers.
    expect(panel().textContent).toContain("Sample data");

    await click(tabNamed("Bots Hub"));
    const strategies = panel().querySelector('section[aria-label="Strategies"]') as HTMLElement;
    expect(strategies.textContent).not.toContain("Sample data");

    // The four ready agents are written for the showcase, so they say so.
    const ready = [...panel().querySelectorAll('ul[aria-label="Agents, ready to use"] li')];
    expect(ready.filter((row) => row.textContent?.includes("Sample data"))).toHaveLength(4);
  });
});

describe("the old Agent Hub address", () => {
  it("redirects /hub to /explore", async () => {
    act(() => {
      root.render(
        <MemoryRouter initialEntries={["/hub"]}>
          <Routes>
            <Route path="/hub" element={<HubRedirect />} />
            <Route path="/explore" element={<div data-testid="explore-page">Explore page</div>} />
          </Routes>
          <Where />
        </MemoryRouter>,
      );
    });
    await flush();
    expect(where()).toBe("/explore");
    expect(container.querySelector('[data-testid="explore-page"]')).not.toBeNull();
  });
});
