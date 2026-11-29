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
    expect(container.querySelector("h2#dry-run-heading")?.textContent).toContain("Dry Run");
    expect(text()).toContain("Sample data");
    const caption = container.querySelector("table caption")?.textContent ?? "";
    expect(caption).toContain("Dry run sessions per bot");
  });

  it("numbers sessions per bot and shows status, P&L and drawdown", () => {
    draw();
    expect(rowOf("Session 1")).toBeTruthy();
    expect(rowOf("Session 3")).toBeTruthy();
    // A running session says so in words, not colour alone.
    expect(rowOf("Session 3").textContent).toContain("Running");
    expect(rowOf("Session 2").textContent).toContain("Done");
    expect(rowOf("Session 2").textContent).toContain(formatUsd(11.9));
    expect(rowOf("Session 2").textContent).toContain("1.1%");
  });

  it("measures each session against the one before it, and marks the best", () => {
    draw();
    const second = rowOf(sessionsFor("Stable Churn v1")[1].note) ?? rowOf("Session 2");
    // 11.90 against 6.40 is +5.50, and it is the bot's best so far.
    expect(second.textContent).toContain(formatUsd(5.5));
    expect(second.textContent).toContain("best");
    // The first run has nothing to compare with.
    expect(rowOf("Session 1").textContent).toContain("first run");
  });

  it("keeps Session, Bot, Status, P&L and the actions when the page is narrow", () => {
    draw();
    // The secondary columns are hidden below `sm`; the required ones are not.
    const headers = [...container.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    for (const required of ["Session", "Bot", "Status", "P&L", "Actions"]) expect(headers).toContain(required);
    const started = [...container.querySelectorAll("thead th")].find((th) => th.textContent?.trim() === "Started");
    expect(started?.className).toContain("hidden");
    expect(started?.className).toContain("sm:table-cell");
    // Analyze is a text button, so it is readable at 390 without a hover.
    expect(byLabel("Analyze session 2 of Stable Churn v1")?.textContent).toContain("Analyze");
  });

  it("opens a bot at the Dry Run stage", async () => {
    const onOpenAt = draw();
    await click(byLabel("Open Stable Churn v1 at the Dry Run stage"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "dry-run");
  });

  it("starts the next numbered session for a bot", async () => {
    draw();
    const before = sessionsFor("Stable Churn v1", DRY_RUN_SESSIONS).length;
    await click(byLabel("New dry run session for Stable Churn v1"));
    expect(rowOf("Session 4")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      `Session ${before + 1} started for Stable Churn v1`,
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
    expect(pnlDelta(second)).toBeCloseTo(5.5, 5);
    expect(formatUsd(5.5)).toBe("+$5.50");
    expect(formatUsd(-4.8)).toBe("\u2212$4.80");
    expect(formatUsd(0)).toBe("$0.00");
  });
});
