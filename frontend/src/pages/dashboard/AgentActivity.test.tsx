/**
 * Dashboard > Live Bots: the activity feed on a card.
 *
 * The feed says what happened, with times computed from the clock at render, so
 * these run on a frozen clock. Everything is sample text (`activityData`).
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AgentActivity } from "./AgentActivity";
import { ACTIVITY, stampFor } from "./activityData";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

/** A fixed local time for the whole file: 29 Nov 2026, 15:00. */
const NOW = new Date(2026, 10, 29, 15, 0, 0);

function draw(bot = "Stable Churn") {
  act(() => {
    root.render(
      <MemoryRouter>
        <AgentActivity bot={bot} />
      </MemoryRouter>,
    );
  });
}

const text = () => container.textContent ?? "";
const bullets = () => [...container.querySelectorAll("li")];
const expander = () =>
  [...container.querySelectorAll("button")].find((b) => /earlier/i.test(b.textContent ?? ""));
const hhmm = (date: Date) =>
  date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe("the activity feed", () => {
  it("is a labelled region that opens in the assistant's voice", () => {
    draw();
    // A `section` with a name is a region in a browser; jsdom does not compute
    // implicit roles, so the element and its label are what is checked here.
    const region = container.querySelector('section[aria-label="Recent activity for Stable Churn"]');
    expect(region).toBeTruthy();
    expect(text()).toContain("what happened with Stable Churn lately.");
    // The avatar is decorative: no label to read out.
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });

  it("shows five one-line bullets, each tagged in plain words", () => {
    draw();
    expect(bullets()).toHaveLength(5);
    const tags = bullets().map((b) => b.textContent?.match(/^(Fill|Error|Issue|Insight|Tip)/)?.[1]);
    expect(tags).toEqual(["Fill", "Issue", "Tip", "Insight", "Fill"]);
    for (const bullet of bullets()) {
      // Every line is short enough to read at a glance.
      expect((bullet.textContent ?? "").length).toBeLessThan(90);
    }
    expect(text()).toContain("Bought 0.4 ETH-USDT at 2,310");
    expect(text()).toContain("Two partial fills in the last hour");
  });

  it("stamps each event against the render time, in the local format", () => {
    draw();
    const first = bullets()[0].textContent ?? "";
    const ago = new Date(NOW.getTime() - 12 * 60_000);
    expect(first).toContain(`Today ${hhmm(ago)}`);
    // And nothing in the file is an absolute date.
    for (const entry of ACTIVITY["stable-churn"]) {
      expect(entry as unknown as Record<string, unknown>).not.toHaveProperty("date");
    }
  });

  it("puts the two to three older entries behind a real expander", async () => {
    draw();
    const button = expander()!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.textContent).toBe("Show earlier (3)");
    expect(text()).not.toContain("not enough USDT");

    await act(async () => {
      button.click();
    });
    expect(expander()!.getAttribute("aria-expanded")).toBe("true");
    expect(expander()!.textContent).toBe("Hide earlier");
    expect(bullets()).toHaveLength(8);
    expect(text()).toContain("Rejected order: not enough USDT");

    await act(async () => {
      expander()!.click();
    });
    expect(bullets()).toHaveLength(5);
  });

  it("ends with the quiet sample footer", () => {
    draw();
    expect(text()).toContain("Updated just now · Sample data");
  });

  it("points a Tip at that bot's Improve stage", () => {
    draw();
    const link = [...container.querySelectorAll("a")].find((a) =>
      /Open Improve/.test(a.textContent ?? ""),
    );
    expect(link?.getAttribute("href")).toBe(
      "/build?stage=improve&from=dashboard&item=stable-churn",
    );
  });

  it("gives each bot its own events", () => {
    const opening = (bot: string) => {
      act(() => root.unmount());
      root = createRoot(container);
      draw(bot);
      return bullets()[0].textContent ?? "";
    };
    const churn = opening("Stable Churn");
    const gate = opening("GateForum");
    const jev = opening("JEV");
    expect(new Set([churn, gate, jev]).size).toBe(3);
    expect(gate).toContain("margin too low");
    expect(jev).toContain("Added 4.2 SOL-USDC to the pool");
  });
});

describe("the time stamp", () => {
  it("says Today, Yesterday, then the month and day", () => {
    expect(stampFor(new Date(2026, 10, 29, 13, 0), NOW)).toBe(`Today ${hhmm(new Date(2026, 10, 29, 13, 0))}`);
    expect(stampFor(new Date(2026, 10, 28, 21, 40), NOW)).toMatch(/^Yesterday \d\d:\d\d$/);
    expect(stampFor(new Date(2026, 10, 27, 9, 12), NOW)).toMatch(/^Nov 27 \d\d:\d\d$/);
  });
});
