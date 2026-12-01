/**
 * Build → Bots: the Dry Run sessions table and its analysis panel.
 *
 * What is pinned here is the loop the table exists for: sessions numbered per
 * bot, each one measured against the one before it, a best-of-bot hint, the
 * three row actions (open at the stage, analyse, run the next session), and the
 * analysis panel's way into Improve or Deploy.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DryRunSessions } from "./DryRunSessions";
import { projectList } from "./projectModel";
import { emptyDraft } from "./draftStore";
import { DRY_RUN_SESSIONS, analyzeSession, formatUsd, pnlDelta, sessionsFor } from "./sample/dryRunSessions";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

const rows = projectList([], emptyDraft(), emptyDraft().title);

function draw(onOpenAt = vi.fn()) {
  act(() => {
    root.render(<DryRunSessions rows={rows} onOpenAt={onOpenAt} />);
  });
  return onOpenAt;
}

const text = () => container.textContent ?? "";
const buttons = () => [...container.querySelectorAll("button")] as HTMLButtonElement[];
const byLabel = (label: string) => buttons().find((b) => b.getAttribute("aria-label") === label);
const rowOf = (session: string) =>
  [...container.querySelectorAll("tbody tr")].find((tr) => tr.textContent?.includes(session)) as HTMLElement;

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("the sessions table", () => {
  it("sits under its own heading, labelled as sample data", () => {
    draw();
    expect(container.querySelector("h2#dry-run-heading")?.textContent).toContain("Forward Test");
    expect(text()).toContain("Sample data");
    const caption = container.querySelector("table caption")?.textContent ?? "";
    expect(caption).toContain("grouped by bot");
  });

  it("numbers sessions per bot and shows status, P&L and drawdown", () => {
    draw();
    expect(rowOf("Session 1")).toBeTruthy();
    expect(rowOf("Session 3")).toBeTruthy();
    // A running session says so in words, not colour alone.
    expect(rowOf("Session 3").textContent).toContain("Running");
    expect(rowOf("Session 2").textContent).toContain("Done");
    expect(rowOf("Session 2").textContent).toContain(formatUsd(3.25));
    expect(rowOf("Session 2").textContent).toContain("1.1%");
  });

  it("measures each session against the one before it, and marks the best", () => {
    draw();
    const second = rowOf(sessionsFor("Stable Churn v1")[1].note) ?? rowOf("Session 2");
    // 3.25 against 1.75 is +1.50, and it is the bot's best so far.
    expect(second.textContent).toContain(formatUsd(1.5));
    expect(second.textContent).toContain("best");
    // The first run has nothing to compare with.
    expect(rowOf("Session 1").textContent).toContain("first run");
  });

  it("keeps Started and Runtime on the wide table, with no sm:table-cell hide", () => {
    draw();
    // Cards cover phone through tablet; the table returns only at xl. Both stay
    // in the DOM. Started and Runtime stay visible on that wide table.
    const headers = [...container.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    expect(headers).toContain("Bot / session");
    expect(headers).not.toContain("Session");
    for (const required of ["Status", "Started", "Runtime", "P&L", "Actions"]) expect(headers).toContain(required);
    const started = [...container.querySelectorAll("thead th")].find((th) => th.textContent?.trim() === "Started");
    expect(started?.className).not.toContain("sm:table-cell");
    expect(started?.className.split(/\s+/)).not.toContain("hidden");
    expect(byLabel("Analyze session 2 of Stable Churn v1")?.textContent).toContain("Analyze");
  });

  it("shows Analyze and Open on a session card", () => {
    draw();
    const card = container.querySelector('[data-session-card="s-churn-2"]') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.textContent).toContain("Analyze");
    expect(
      [...card.querySelectorAll("button")].some(
        (b) => b.getAttribute("aria-label") === "Open Stable Churn v1 at the Forward Test stage",
      ),
    ).toBe(true);
    expect(card.textContent).toMatch(/vs prior|first run/);
  });

  it("opens a bot at the Dry Run stage", async () => {
    const onOpenAt = draw();
    await click(byLabel("Open Stable Churn v1 at the Forward Test stage"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "dry-run");
  });

  it("starts the next numbered session for a bot", async () => {
    draw();
    const before = sessionsFor("Stable Churn v1", DRY_RUN_SESSIONS).length;
    await click(byLabel("New forward test session for Stable Churn v1"));
    expect(rowOf("Session 4")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      `Session ${before + 1} started for Stable Churn v1`,
    );
  });
});

describe("one row per bot", () => {
  const botRow = (name: string) =>
    container.querySelector(`tr[data-bot-row="${name}"]`) as HTMLElement | null;
  const botToggle = (name: string) => botRow(name)?.querySelector("button") as HTMLButtonElement;
  // A bot's sessions live in its own tbody, under its row.
  const sessionRows = (name: string) =>
    [...(botRow(name)?.closest("tbody")?.querySelectorAll("tr[data-session-row]") ?? [])];

  it("shows one row per bot, with a summary, and no action buttons on it", () => {
    draw();
    const churn = botRow("Stable Churn v1")!;
    expect(churn).toBeTruthy();
    // The summary says how many runs, the latest status and the best P&L.
    expect(churn.textContent).toContain("3 sessions");
    expect(churn.textContent).toContain("latest Running");
    expect(churn.textContent).toContain("best +$3.25");
    // The only control on a bot row is the name that opens its sessions.
    const buttons = [...churn.querySelectorAll("button")];
    expect(buttons).toHaveLength(1);
    for (const label of ["Open", "Analyze", "New forward test session"]) {
      expect(buttons[0].getAttribute("aria-label") ?? "").not.toContain(label);
    }
  });

  it("starts with the running bot open and the rest closed", () => {
    draw();
    expect(botToggle("Stable Churn v1").getAttribute("aria-expanded")).toBe("true");
    expect(botToggle("Funding Basis v2").getAttribute("aria-expanded")).toBe("false");
    // A closed bot keeps its sessions in the DOM out of reach: not rendered at all.
    expect(sessionRows("Funding Basis v2").length).toBe(0);
    expect(sessionRows("Stable Churn v1").length).toBeGreaterThan(0);
  });

  it("opens and closes a bot's sessions from its name", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    expect(botToggle("Funding Basis v2").getAttribute("aria-expanded")).toBe("true");
    expect(container.textContent).toContain("Stopped by hand: funding flipped negative for the pair");
    expect(botToggle("Funding Basis v2").getAttribute("aria-controls")).toBeTruthy();

    await click(botToggle("Funding Basis v2"));
    expect(botToggle("Funding Basis v2").getAttribute("aria-expanded")).toBe("false");
    expect(container.textContent).not.toContain("Stopped by hand: funding flipped negative for the pair");
  });

  it("keeps the bot row clickable from the keyboard", async () => {
    draw();
    const toggle = botToggle("Range Grid v3");
    await act(async () => {
      toggle.focus();
      toggle.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(botToggle("Range Grid v3").getAttribute("aria-expanded")).toBe("true");
  });
});

describe("the column set follows the accordions", () => {
  const headers = () =>
    [...container.querySelectorAll('section[aria-labelledby="dry-run-heading"] thead th')].map((th) =>
      th.textContent?.trim(),
    );
  const botToggle = (name: string) =>
    container.querySelector(`tr[data-bot-row="${name}"] button`) as HTMLButtonElement;
  const span = () =>
    container.querySelector("tr[data-bot-row] th")?.getAttribute("colspan");

  it("shows only Bot / session while every bot is closed", async () => {
    draw();
    // Churn starts open (it has a running session): close it, so nothing is open.
    await click(botToggle("Stable Churn v1"));
    expect(headers()).toEqual(["Bot / session"]);
    expect(span()).toBe("1");
    // No session figures are on screen at all.
    expect(container.querySelector("tr[data-session-row]")).toBeNull();
    expect(container.querySelectorAll('section[aria-labelledby="dry-run-heading"] tbody th[colspan="9"]').length).toBe(0);
  });

  it("brings the full column set back when one bot opens", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));   // close the default-open bot
    expect(headers()).toEqual(["Bot / session"]);

    await click(botToggle("Funding Basis v2"));  // open a closed one
    expect(headers()).toEqual([
      "Bot / session",
      "Status",
      "Started",
      "Runtime",
      "P&L",
      "vs prior",
      "Max DD",
      "Fills",
      "Actions",
    ]);
    expect(span()).toBe("9");
    expect(container.querySelectorAll("tr[data-session-row]").length).toBeGreaterThan(0);
  });

  it("collapses the columns again when the last open bot closes", async () => {
    draw();
    expect(headers()).toContain("P&L");
    await click(botToggle("Stable Churn v1"));
    expect(headers()).toEqual(["Bot / session"]);
  });

  it("offers Delete on a session row, Cancel leaves it, Confirm removes only that session", async () => {
    draw();
    const del = byLabel("Delete session 2 of Stable Churn v1");
    expect(del).toBeTruthy();
    await click(del);
    expect(text()).toContain("Delete session 2 of Stable Churn v1?");
    expect(text()).toContain("This removes that sample session. The bot stays.");
    await click(buttons().find((b) => b.textContent?.trim() === "Cancel"));
    expect(container.querySelector('tr[data-session-row="s-churn-2"]')).toBeTruthy();
    expect(text()).not.toContain("Delete session 2 of Stable Churn v1?");

    await click(byLabel("Delete session 2 of Stable Churn v1"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(container.querySelector('tr[data-session-row="s-churn-2"]')).toBeNull();
    expect(container.querySelector('tr[data-session-row="s-churn-1"]')).toBeTruthy();
    expect(container.querySelector('tr[data-session-row="s-churn-3"]')).toBeTruthy();
    expect(container.querySelector('[data-bot-row="Stable Churn v1"]')).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Session 2 of Stable Churn v1 removed (sample).",
    );
  });

  it("deletes a running session the same way, and closes analysis if that session was open", async () => {
    draw();
    await click(byLabel("Analyze session 3 of Stable Churn v1"));
    expect(container.querySelector('[role="dialog"]')).toBeTruthy();
    await click(byLabel("Delete session 3 of Stable Churn v1"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(container.querySelector('tr[data-session-row="s-churn-3"]')).toBeNull();
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Session 3 of Stable Churn v1 removed (sample).",
    );
  });
});

describe("the analysis panel", () => {
  it("opens with the session's numbers and sample suggestions", async () => {
    draw();
    await click(byLabel("Analyze session 2 of Stable Churn v1"));
    const panel = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.getAttribute("aria-modal")).toBe("true");
    expect(panel.textContent).toContain("Analysis · Session 2");
    expect(panel.textContent).toContain("Sample analysis · not a live model");
    expect(panel.querySelectorAll("ol li")).toHaveLength(analyzeSession(sessionsFor("Stable Churn v1")[1]).length);
    // Focus lands in the panel, so a keyboard user is not left behind.
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("closes on Escape and hands focus back", async () => {
    draw();
    const opener = byLabel("Analyze session 2 of Stable Churn v1")!;
    await click(opener);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("applies in Improve and offers Deploy for a finished session", async () => {
    const onOpenAt = draw();
    await click(byLabel("Analyze session 2 of Stable Churn v1"));
    const panel = container.querySelector('[role="dialog"]') as HTMLElement;
    const apply = [...panel.querySelectorAll("button")].find((b) => b.textContent?.includes("Apply in Improve"))!;
    await click(apply);
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "improve");

    // A running session cannot go to Deploy; a finished, profitable one can.
    await click(byLabel("Analyze session 3 of Stable Churn v1"));
    expect(text()).not.toContain("Continue to Deploy");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    await click(byLabel("Analyze session 2 of Stable Churn v1"));
    expect(text()).toContain("Continue to Deploy");
  });
});

describe("the sample helpers", () => {
  it("measures a delta and formats signs", () => {
    const [, second] = sessionsFor("Stable Churn v1");
    expect(pnlDelta(second)).toBeCloseTo(1.5, 5);
    expect(formatUsd(5.5)).toBe("+$5.50");
    expect(formatUsd(-4.8)).toBe("\u2212$4.80");
    expect(formatUsd(0)).toBe("$0.00");
  });
});
