/**
 * Build > Bots: the Backtest table, built like Dry Run's.
 *
 * Pinned here: one row per bot that opens into its runs, only the Bot / run
 * column while every bot is closed (the other headers leave the DOM), the full
 * set back when any bot opens, figures and actions on the run rows rather than
 * the bot row, and Dry Run carrying an accepted run on to the next stage.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BacktestRuns } from "./BacktestRuns";
import { emptyDraft } from "./draftStore";
import { projectList } from "./projectModel";
import { BACKTEST_RUNS, bestRun, formatSignedPct, formatSignedUsd } from "./sample/backtestRuns";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

const rows = projectList([], emptyDraft(), emptyDraft().title);

function draw(onOpenAt = vi.fn()) {
  act(() => {
    root.render(<BacktestRuns rows={rows} onOpenAt={onOpenAt} />);
  });
  return onOpenAt;
}

const headers = () => [...container.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
const botRow = (name: string) => container.querySelector(`tr[data-backtest-bot="${name}"]`) as HTMLElement | null;
const botToggle = (name: string) => botRow(name)?.querySelector("button") as HTMLButtonElement;
const runRow = (id: string) => container.querySelector(`tr[data-run-row="${id}"]`) as HTMLElement | null;
const buttons = () => [...container.querySelectorAll("button")] as HTMLButtonElement[];
const byLabel = (label: string) => buttons().find((b) => b.getAttribute("aria-label") === label);
const text = () => container.textContent ?? "";

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
}

/** Close every bot that is open on load, so the table is in its one-column state. */
async function closeAll() {
  for (const row of rows) {
    const toggle = botToggle(row.name);
    if (toggle?.getAttribute("aria-expanded") === "true") await click(toggle);
  }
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

describe("the backtest accordion", () => {
  it("has one row per backtested bot, not one per run", () => {
    draw();
    const bots = [...container.querySelectorAll("tr[data-backtest-bot]")].map((tr) => tr.getAttribute("data-backtest-bot"));
    expect(bots).toEqual(["Stable Churn v1", "Funding Basis v2", "Range Grid v3", "Cross-Venue Arb v1"]);
    // A bot row carries no action buttons, only its toggle.
    const churn = botRow("Stable Churn v1")!;
    expect(churn.querySelectorAll("button")).toHaveLength(1);
    expect(churn.textContent).toContain("3 runs");
  });

  it("opens a bot into its several runs, newest last", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    expect(botToggle("Stable Churn v1").getAttribute("aria-expanded")).toBe("true");
    const ids = [...container.querySelectorAll("tr[data-run-row]")].map((tr) => tr.getAttribute("data-run-row"));
    // Funding Basis starts open because its run 2 is still going.
    expect(ids).toContain("bt-churn-1");
    expect(ids).toContain("bt-churn-2");
    expect(ids).toContain("bt-churn-3");
    const churnIds = ids.filter((id) => id?.startsWith("bt-churn"));
    expect(churnIds).toEqual(["bt-churn-1", "bt-churn-2", "bt-churn-3"]);
  });

  it("keeps only the Bot / run column while every bot is closed", async () => {
    draw();
    await closeAll();
    expect(headers()).toEqual(["Bot / run"]);
    expect(container.querySelectorAll("tr[data-run-row]")).toHaveLength(0);
    // Absent from the DOM, not merely hidden.
    const head = container.querySelector("thead")!.textContent ?? "";
    for (const gone of ["Status", "Period", "Venue", "Net P&L", "Max DD", "Sharpe", "Fills", "Actions"]) {
      expect(head).not.toContain(gone);
    }
    const colspan = container.querySelector("tr[data-backtest-bot] th")!.getAttribute("colspan");
    expect(colspan).toBe("1");
  });

  it("brings the full column set back when one bot opens, and again when the last closes", async () => {
    draw();
    await closeAll();
    await click(botToggle("Range Grid v3"));
    expect(headers()).toEqual([
      "Bot / run",
      "Status",
      "Period",
      "Venue",
      "Net P&L",
      "Max DD",
      "Sharpe",
      "Fills",
      "Actions",
    ]);
    expect(container.querySelector("tr[data-backtest-bot] th")!.getAttribute("colspan")).toBe("9");
    await click(botToggle("Range Grid v3"));
    expect(headers()).toEqual(["Bot / run"]);
  });

  it("shows each run's own figures, including a dash where a running run has none", async () => {
    draw();
    // Only bots whose runs are showing carry run rows, so open the three bots.
    await click(botToggle("Stable Churn v1"));
    await click(botToggle("Cross-Venue Arb v1"));
    const one = runRow("bt-churn-2")!;
    expect(one.textContent).toContain("Run 2");
    expect(one.textContent).toContain("Wider spread");
    expect(one.textContent).toContain("90d");
    expect(one.textContent).toContain("Binance · USDC-USDT");
    expect(one.textContent).toContain(formatSignedUsd(521.43));
    expect(one.textContent).toContain(formatSignedPct(19.1));
    expect(one.textContent).toContain("1.5%");
    expect(one.textContent).toContain("2.4");
    expect(one.textContent).toContain("2,495");

    const running = runRow("bt-basis-2")!;
    expect(running.textContent).toContain("Running");
    // No Sharpe yet, and the note says the figures are partial.
    expect(running.textContent).toContain("Half way through");

    const failed = runRow("bt-arb-1")!;
    expect(failed.textContent).toContain("Failed");
    expect(failed.textContent).toContain("three days of candles missing");
  });

  it("marks the best run of a bot that has more than one", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    // Scope to this bot's own group: Funding Basis is open too, and its run 1
    // is the best of its two.
    const marked = [...container.querySelectorAll('#backtest-runs-stable-churn-v1 tr[data-run-row]')]
      .filter((tr) => (tr.textContent ?? "").includes("best"))
      .map((tr) => tr.getAttribute("data-run-row"));
    // Run 3 made the most money; run 1 is the only other one and is not marked.
    expect(marked).toEqual(["bt-churn-3"]);
    expect(bestRun(BACKTEST_RUNS.filter((run) => run.bot === "Stable Churn v1"))!.id).toBe("bt-churn-3");
  });

  it("sends an accepted run to Dry Run, and offers no re-run on a run row", async () => {
    const onOpenAt = draw();
    await click(botToggle("Range Grid v3"));
    const send = byLabel("Send run 2 of Range Grid v3 to Forward Test")!;
    expect(send.textContent).toContain("Forward Test");
    await click(send);
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Range Grid v3" }), "dry-run");
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 2 of Range Grid v3 accepted, opening Forward Test",
    );
    // The old Re-run control is gone; Open is still there for the Backtest stage.
    expect([...container.querySelectorAll("button")].some((b) => /re-run/i.test(b.getAttribute("aria-label") ?? ""))).toBe(false);
    expect(byLabel("Open the Backtest stage for Range Grid v3")).toBeTruthy();
  });

  it("opens the Backtest stage for a run's bot", async () => {
    const onOpenAt = draw();
    await click(botToggle("Stable Churn v1"));
    await click(byLabel("Open the Backtest stage for Stable Churn v1"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "backtest");
  });

  it("drops a bot's runs when the bot leaves the Design table", () => {
    act(() => {
      root.render(<BacktestRuns rows={rows.filter((row) => row.name !== "Range Grid v3")} onOpenAt={vi.fn()} />);
    });
    expect(botRow("Range Grid v3")).toBeNull();
    expect(text()).not.toContain("Deeper grid");
  });

  it("offers Delete on a run row, Cancel leaves it, Confirm removes only that run", async () => {
    draw();
    await click(botToggle("Range Grid v3"));
    const del = byLabel("Delete run 2 of Range Grid v3");
    expect(del).toBeTruthy();
    await click(del);
    expect(text()).toContain("Delete run 2 of Range Grid v3?");
    expect(text()).toContain("This removes that sample run. The bot stays.");
    const cancel = buttons().find((b) => b.textContent?.trim() === "Cancel");
    await click(cancel);
    expect(runRow("bt-grid-2")).toBeTruthy();
    expect(text()).not.toContain("Delete run 2 of Range Grid v3?");

    await click(byLabel("Delete run 2 of Range Grid v3"));
    const confirm = buttons().find((b) => b.textContent?.trim() === "Delete");
    await click(confirm);
    expect(runRow("bt-grid-2")).toBeNull();
    expect(runRow("bt-grid-1")).toBeTruthy();
    expect(botRow("Range Grid v3")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 2 of Range Grid v3 removed (sample).",
    );
  });

  it("deletes a running run the same way", async () => {
    draw();
    // Funding Basis starts open because run 2 is running.
    expect(runRow("bt-basis-2")).toBeTruthy();
    await click(byLabel("Delete run 2 of Funding Basis v2"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(runRow("bt-basis-2")).toBeNull();
    expect(runRow("bt-basis-1")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 2 of Funding Basis v2 removed (sample).",
    );
  });

  it("shows Forward Test and the quiet line on a run card", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    const card = container.querySelector('[data-run-card="bt-churn-2"]') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.textContent).toContain("Forward Test");
    expect(card.textContent).toMatch(/Sharpe/);
    expect(card.textContent).toMatch(/max DD/);
    expect(card.textContent).toMatch(/fills/);
  });
});

describe("the sample helpers", () => {
  it("signs money and percentages, and leaves a missing figure as a dash", () => {
    expect(formatSignedUsd(1240.5)).toBe("+$1,240.50");
    expect(formatSignedUsd(-210.4)).toBe("\u2212$210.40");
    expect(formatSignedUsd(0)).toBe("$0.00");
    expect(formatSignedPct(12.4)).toBe("+12.4%");
    expect(formatSignedPct(-2.1)).toBe("\u22122.1%");
    expect(formatSignedPct(null)).toBe("\u2014");
  });
});
