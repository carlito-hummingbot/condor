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
    expect(text()).toContain("Recent Logs:");
    expect(text()).not.toContain("what happened with");
    // The avatar is decorative: no label to read out.
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });

  it("shows five one-line bullets, each tagged in plain words", () => {
    draw();
    expect(bullets()).toHaveLength(5);
    const tags = bullets().map((b) => b.textContent?.match(/(Fill|Error|Issue|Insight|Tip) /)?.[1]);
    expect(tags).toEqual(["Fill", "Issue", "Tip", "Insight", "Fill"]);
    for (const bullet of bullets()) {
      // Every line is short enough to read at a glance.
      expect((bullet.textContent ?? "").length).toBeLessThan(90);
    }
    expect(text()).toContain("Bought 0.04 ETH-USDT at 2,310");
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
    expect(text()).toContain("Updated just now");
    expect(text()).not.toContain("Sample data");
  });

  it("keeps the Tip as plain text: no link into Build from the feed", () => {
    draw();
    expect(container.querySelector("a")).toBeNull();
    expect(text()).not.toContain("Open Improve");
    // The tip still says something useful.
    expect(text()).toContain("Widen the spread when volatility is high");
  });

  it("puts each row's time first, then the icon and the words", () => {
    draw();
    for (const row of bullets()) {
      const time = row.firstElementChild!;
      expect(time.tagName).toBe("TIME");
      expect(time.getAttribute("datetime")).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(time.textContent).toMatch(/^(Today|Yesterday|[A-Z][a-z]{2} \d{1,2}) \d\d:\d\d$/);
      // The icon and the tag sit in the second cell, after the gap.
      expect(row.children).toHaveLength(2);
      expect(row.children[1].querySelector("svg")).toBeTruthy();
    }
  });

  it("gives the stopped row the same time-first shape", () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <AgentActivity bot="Stable Churn" stoppedAt={NOW.getTime() - 60 * 60_000} />
        </MemoryRouter>,
      );
    });
    const first = bullets()[0];
    expect(first.firstElementChild?.tagName).toBe("TIME");
    expect(first.textContent).toContain("Stopped by you");
    // Six rows: the stop plus the five shown.
    expect(bullets()).toHaveLength(6);
  });

  it("puts time first on the older rows too", async () => {
    draw();
    await act(async () => {
      expander()!.click();
    });
    expect(bullets()).toHaveLength(8);
    for (const row of bullets()) expect(row.firstElementChild?.tagName).toBe("TIME");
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
