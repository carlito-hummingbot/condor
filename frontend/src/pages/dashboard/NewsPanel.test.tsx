/**
 * Dashboard > News: five cards of sample items, and every one of them links out
 * to the real site in a new tab. Sample data, nothing fetched.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { NewsPanel } from "./NewsPanel";
import { CALENDAR, FLASH, FOMC_PAGE, HEADLINES, SOURCES, UNLOCKS, WHALES, sourceOf } from "./newsData";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<NewsPanel />);
  });
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const text = () => container.textContent ?? "";

describe("News", () => {
  it("draws the five cards the tab is made of", () => {
    for (const title of ["Headlines", "Real-time", "Market calendar", "Token unlocks", "Large transfers"]) {
      expect(text()).toContain(title);
    }
    // The headlines, the flash items and the unlocks are all on the page.
    for (const item of HEADLINES) expect(text()).toContain(item.headline);
    for (const item of FLASH) expect(text()).toContain(item.text);
    for (const unlock of UNLOCKS) expect(text()).toContain(unlock.symbol);
    for (const move of WHALES) expect(text()).toContain(move.amount);
    // The calendar shows its dates and the Fed's own page is the way out.
    for (const event of CALENDAR) expect(text()).toContain(event.title);
    expect(text()).toContain("Fed FOMC calendar");
  });

  it("leaves the app for every item: https, a new tab, no opener", () => {
    const links = [...container.querySelectorAll("a")] as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(HEADLINES.length + FLASH.length);
    for (const a of links) {
      expect(a.getAttribute("href")).toMatch(/^https:\/\//);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    }
    const hrefs = links.map((a) => a.getAttribute("href"));
    expect(hrefs).toContain(FOMC_PAGE);
    expect(hrefs).toContain(SOURCES.tokenomist.href);
    expect(hrefs).toContain(SOURCES.whale.href);
    // No item points at an article that does not exist: each goes to its site.
    for (const id of Object.keys(SOURCES) as (keyof typeof SOURCES)[]) {
      expect(hrefs).toContain(sourceOf(id).href);
    }
  });

  it("keeps the sample data plausible and complete", () => {
    expect(HEADLINES.length).toBeGreaterThanOrEqual(4);
    expect(HEADLINES.length).toBeLessThanOrEqual(6);
    for (const item of HEADLINES) {
      expect(item.headline.length).toBeGreaterThan(20);
      expect(sourceOf(item.source).href).toMatch(/^https:\/\//);
    }
    for (const unlock of UNLOCKS) {
      expect(unlock.usdM).toBeGreaterThan(0);
      expect(unlock.supplyPct).toBeGreaterThan(0);
      expect(unlock.supplyPct).toBeLessThan(10);
    }
    // The calendar is a real calendar: three dated events, soonest first.
    expect(CALENDAR).toHaveLength(3);
    expect(CALENDAR.map((e) => e.month)).toEqual(["Dec", "Jan", "Jan"]);
  });
});
