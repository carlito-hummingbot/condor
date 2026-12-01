/**
 * Build → Bots: the Dry Run sessions table and its analysis panel.
 *
 * What is pinned here is the loop the table exists for: sessions numbered per
 * bot, each one measured against the one before it, a best-of-bot hint, the
 * row actions (open at the stage, analyse), and the analysis panel's way into
 * Improve or Deploy. The list follows the Design phase (Forward Test only).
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
const botRow = (name: string) =>
  container.querySelector(`tr[data-bot-row="${name}"]`) as HTMLElement | null;
const botToggle = (name: string) => botRow(name)?.querySelector("button") as HTMLButtonElement;
const sessionRows = (name: string) =>
  [...(botRow(name)?.closest("tbody")?.querySelectorAll("tr[data-session-row]") ?? [])];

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

  it("lists only bots whose Design phase is Forward Test", async () => {
    draw();
    expect(botRow("Funding Basis v2")).toBeTruthy();
    expect(botRow("Stable Churn v1")).toBeNull();
    expect(botRow("Range Grid v3")).toBeNull();
    expect(botRow("Cross-Venue Arb v1")).toBeNull();
    await click(botToggle("Funding Basis v2"));
    expect(rowOf("Session 1")).toBeTruthy();
    expect(rowOf("Session 2")).toBeTruthy();
    expect(rowOf("Session 2").textContent).toContain("Stopped");
    expect(rowOf("Session 1").textContent).toContain("Done");
    expect(rowOf("Session 1").textContent).toContain(formatUsd(-1.31));
  });

  it("measures each session against the one before it", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    const second = rowOf(sessionsFor("Funding Basis v2")[1].note) ?? rowOf("Session 2");
    // −0.33 against −1.31 is +0.98.
    expect(second.textContent).toContain(formatUsd(0.98));
    // Neither session is in profit, so none is marked best.
    expect(second.textContent).not.toContain("best");
    expect(rowOf("Session 1").textContent).toContain("first run");
  });

  it("keeps Started and Runtime on the wide table, with no sm:table-cell hide", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    const headers = [...container.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    expect(headers).toContain("Bot / session");
    expect(headers).not.toContain("Session");
    for (const required of ["Status", "Started", "Runtime", "P&L", "Actions"]) expect(headers).toContain(required);
    const started = [...container.querySelectorAll("thead th")].find((th) => th.textContent?.trim() === "Started");
    expect(started?.className).not.toContain("sm:table-cell");
    expect(started?.className.split(/\s+/)).not.toContain("hidden");
    const analyze = byLabel("Analyze session 1 of Funding Basis v2");
    expect(analyze).toBeTruthy();
    expect(analyze?.textContent?.trim()).toBe("");
  });

  it("shows Analyze and Open on a session card, with no plus", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    const card = container.querySelector('[data-session-card="s-basis-1"]') as HTMLElement;
    expect(card).toBeTruthy();
    expect(
      [...card.querySelectorAll("button")].some(
        (b) => b.getAttribute("aria-label") === "Analyze session 1 of Funding Basis v2",
      ),
    ).toBe(true);
    expect(
      [...card.querySelectorAll("button")].some(
        (b) => b.getAttribute("aria-label") === "Open Funding Basis v2 at the Forward Test stage",
      ),
    ).toBe(true);
    expect(
      [...card.querySelectorAll("button")].some((b) =>
        (b.getAttribute("aria-label") ?? "").includes("New forward test session"),
      ),
    ).toBe(false);
    expect(card.textContent).toMatch(/vs prior|first run/);
    expect(card.textContent).not.toMatch(/\bAnalyze\b/);
  });

  it("opens a bot at the Dry Run stage", async () => {
    const onOpenAt = draw();
    await click(botToggle("Funding Basis v2"));
    await click(byLabel("Open Funding Basis v2 at the Forward Test stage"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Funding Basis v2" }), "dry-run");
  });

  it("offers no new-session control on the table or the card", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    expect(byLabel("New forward test session for Funding Basis v2")).toBeUndefined();
    expect(buttons().some((b) => (b.getAttribute("aria-label") ?? "").includes("New forward test"))).toBe(false);
  });
});

describe("one row per bot", () => {
  it("shows one row per Forward Test bot, with a summary, and no action buttons on it", () => {
    draw();
    const basis = botRow("Funding Basis v2")!;
    expect(basis).toBeTruthy();
    expect(basis.textContent).toContain("2 sessions");
    expect(basis.textContent).toContain("latest Stopped");
    const rowButtons = [...basis.querySelectorAll("button")];
    expect(rowButtons).toHaveLength(1);
    for (const label of ["Open", "Analyze", "New forward test session"]) {
      expect(rowButtons[0].getAttribute("aria-label") ?? "").not.toContain(label);
    }
  });

  it("starts with every Forward Test bot closed when none is running", () => {
    draw();
    expect(botToggle("Funding Basis v2").getAttribute("aria-expanded")).toBe("false");
    expect(sessionRows("Funding Basis v2").length).toBe(0);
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
    const toggle = botToggle("Funding Basis v2");
    await act(async () => {
      toggle.focus();
      toggle.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(botToggle("Funding Basis v2").getAttribute("aria-expanded")).toBe("true");
  });
});

describe("the column set follows the accordions", () => {
  const headers = () =>
    [...container.querySelectorAll('section[aria-labelledby="dry-run-heading"] thead th')].map((th) =>
      th.textContent?.trim(),
    );
  const span = () =>
    container.querySelector("tr[data-bot-row] th")?.getAttribute("colspan");

  it("shows only Bot / session while every bot is closed", () => {
    draw();
    expect(headers()).toEqual(["Bot / session"]);
    expect(span()).toBe("1");
    expect(container.querySelector("tr[data-session-row]")).toBeNull();
    expect(container.querySelectorAll('section[aria-labelledby="dry-run-heading"] tbody th[colspan="9"]').length).toBe(0);
  });

  it("brings the full column set back when one bot opens", async () => {
    draw();
    expect(headers()).toEqual(["Bot / session"]);

    await click(botToggle("Funding Basis v2"));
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
    await click(botToggle("Funding Basis v2"));
    expect(headers()).toContain("P&L");
    await click(botToggle("Funding Basis v2"));
    expect(headers()).toEqual(["Bot / session"]);
  });

  it("offers Delete on a session row, Cancel leaves it, Confirm removes only that session", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    const del = byLabel("Delete session 2 of Funding Basis v2");
    expect(del).toBeTruthy();
    await click(del);
    expect(text()).toContain("Delete session 2 of Funding Basis v2?");
    expect(text()).toContain("This removes that sample session. The bot stays.");
    await click(buttons().find((b) => b.textContent?.trim() === "Cancel"));
    expect(container.querySelector('tr[data-session-row="s-basis-2"]')).toBeTruthy();
    expect(text()).not.toContain("Delete session 2 of Funding Basis v2?");

    await click(byLabel("Delete session 2 of Funding Basis v2"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(container.querySelector('tr[data-session-row="s-basis-2"]')).toBeNull();
    expect(container.querySelector('tr[data-session-row="s-basis-1"]')).toBeTruthy();
    expect(container.querySelector('[data-bot-row="Funding Basis v2"]')).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Session 2 of Funding Basis v2 removed (sample).",
    );
  });

  it("deletes a session the same way, and closes analysis if that session was open", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    await click(byLabel("Analyze session 2 of Funding Basis v2"));
    expect(container.querySelector('[role="dialog"]')).toBeTruthy();
    await click(byLabel("Delete session 2 of Funding Basis v2"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(container.querySelector('tr[data-session-row="s-basis-2"]')).toBeNull();
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Session 2 of Funding Basis v2 removed (sample).",
    );
  });
});

describe("the analysis panel", () => {
  it("opens with the session's numbers and sample suggestions", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    await click(byLabel("Analyze session 1 of Funding Basis v2"));
    const panel = container.querySelector('[role="dialog"]') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.getAttribute("aria-modal")).toBe("true");
    expect(panel.textContent).toContain("Analysis · Session 1");
    expect(panel.textContent).toContain("Sample analysis · not a live model");
    expect(panel.querySelectorAll("ol li")).toHaveLength(analyzeSession(sessionsFor("Funding Basis v2")[0]).length);
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("closes on Escape and hands focus back", async () => {
    draw();
    await click(botToggle("Funding Basis v2"));
    const opener = byLabel("Analyze session 1 of Funding Basis v2")!;
    await click(opener);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("applies in Improve for a finished session", async () => {
    const onOpenAt = draw();
    await click(botToggle("Funding Basis v2"));
    await click(byLabel("Analyze session 1 of Funding Basis v2"));
    const panel = container.querySelector('[role="dialog"]') as HTMLElement;
    const apply = [...panel.querySelectorAll("button")].find((b) => b.textContent?.includes("Apply in Improve"))!;
    await click(apply);
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Funding Basis v2" }), "improve");
  });
});

describe("the sample helpers", () => {
  it("measures a delta and formats signs", () => {
    const [, second] = sessionsFor("Funding Basis v2");
    expect(pnlDelta(second)).toBeCloseTo(0.98, 5);
    expect(formatUsd(5.5)).toBe("+$5.50");
    expect(formatUsd(-4.8)).toBe("\u2212$4.80");
    expect(formatUsd(0)).toBe("$0.00");
  });

  it("still holds sample sessions for bots that leave the Forward Test list", () => {
    expect(sessionsFor("Stable Churn v1", DRY_RUN_SESSIONS).length).toBe(3);
    expect(sessionsFor("Range Grid v3", DRY_RUN_SESSIONS).length).toBe(1);
  });
});
