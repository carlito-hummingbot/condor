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
  it("lists only bots whose Design phase is Backtest", () => {
    draw();
    const bots = [...container.querySelectorAll("tr[data-backtest-bot]")].map((tr) => tr.getAttribute("data-backtest-bot"));
    expect(bots).toEqual(["Stable Churn v1"]);
    expect(botRow("Funding Basis v2")).toBeNull();
    expect(botRow("Range Grid v3")).toBeNull();
    expect(botRow("Cross-Venue Arb v1")).toBeNull();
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
    expect(ids).toEqual(["bt-churn-1", "bt-churn-2", "bt-churn-3"]);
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
    await click(botToggle("Stable Churn v1"));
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
    await click(botToggle("Stable Churn v1"));
    expect(headers()).toEqual(["Bot / run"]);
  });

  it("shows each run's own figures on the Backtest-phase bot", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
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
    // Later-phase bots keep their sample runs in data but leave this list.
    expect(runRow("bt-basis-2")).toBeNull();
    expect(runRow("bt-arb-1")).toBeNull();
  });

  it("marks the best run of a bot that has more than one", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    const marked = [...container.querySelectorAll('#backtest-runs-stable-churn-v1 tr[data-run-row]')]
      .filter((tr) => (tr.textContent ?? "").includes("best"))
      .map((tr) => tr.getAttribute("data-run-row"));
    expect(marked).toEqual(["bt-churn-3"]);
    expect(bestRun(BACKTEST_RUNS.filter((run) => run.bot === "Stable Churn v1"))!.id).toBe("bt-churn-3");
  });

  it("sends an accepted run with the flask icon only, and offers no re-run", async () => {
    const onOpenAt = draw();
    await click(botToggle("Stable Churn v1"));
    const send = byLabel("Send run 2 of Stable Churn v1 to Forward Test")!;
    expect(send.textContent?.trim()).toBe("");
    await click(send);
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "dry-run");
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 2 of Stable Churn v1 accepted, opening Forward Test",
    );
    expect([...container.querySelectorAll("button")].some((b) => /re-run/i.test(b.getAttribute("aria-label") ?? ""))).toBe(false);
    expect(byLabel("Open the Backtest stage for Stable Churn v1")).toBeTruthy();
  });

  it("opens the Backtest stage for a run's bot", async () => {
    const onOpenAt = draw();
    await click(botToggle("Stable Churn v1"));
    await click(byLabel("Open the Backtest stage for Stable Churn v1"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "backtest");
  });

  it("drops a bot's runs when the bot leaves the Design table", () => {
    act(() => {
      root.render(<BacktestRuns rows={rows.filter((row) => row.name !== "Stable Churn v1")} onOpenAt={vi.fn()} />);
    });
    expect(botRow("Stable Churn v1")).toBeNull();
    expect(text()).not.toContain("Wider spread");
  });

  it("offers Delete on a run row, Cancel leaves it, Confirm removes only that run", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    const del = byLabel("Delete run 2 of Stable Churn v1");
    expect(del).toBeTruthy();
    await click(del);
    expect(text()).toContain("Delete run 2 of Stable Churn v1?");
    expect(text()).toContain("This removes that sample run. The bot stays.");
    const cancel = buttons().find((b) => b.textContent?.trim() === "Cancel");
    await click(cancel);
    expect(runRow("bt-churn-2")).toBeTruthy();
    expect(text()).not.toContain("Delete run 2 of Stable Churn v1?");

    await click(byLabel("Delete run 2 of Stable Churn v1"));
    const confirm = buttons().find((b) => b.textContent?.trim() === "Delete");
    await click(confirm);
    expect(runRow("bt-churn-2")).toBeNull();
    expect(runRow("bt-churn-1")).toBeTruthy();
    expect(botRow("Stable Churn v1")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 2 of Stable Churn v1 removed (sample).",
    );
  });

  it("deletes any remaining run the same way", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    expect(runRow("bt-churn-3")).toBeTruthy();
    await click(byLabel("Delete run 3 of Stable Churn v1"));
    await click(buttons().find((b) => b.textContent?.trim() === "Delete"));
    expect(runRow("bt-churn-3")).toBeNull();
    expect(runRow("bt-churn-1")).toBeTruthy();
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Run 3 of Stable Churn v1 removed (sample).",
    );
  });

  it("exposes the flask control by name and the quiet line on a run card", async () => {
    draw();
    await click(botToggle("Stable Churn v1"));
    const card = container.querySelector('[data-run-card="bt-churn-2"]') as HTMLElement;
    expect(card).toBeTruthy();
    expect(
      [...card.querySelectorAll("button")].some(
        (b) => b.getAttribute("aria-label") === "Send run 2 of Stable Churn v1 to Forward Test",
      ),
    ).toBe(true);
    expect(card.textContent).not.toMatch(/Forward Test/);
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
