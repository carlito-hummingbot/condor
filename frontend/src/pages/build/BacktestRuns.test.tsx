/**
 * Build > Bots: the Backtest table between Design and Dry Run.
 *
 * Pinned here: one row per backtested bot with its conditions and figures,
 * status in words, the Ready hint only where it is earned, Open landing on the
 * Backtest stage, and Re-run marking the row as running (sample only).
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BacktestRuns } from "./BacktestRuns";
import { emptyDraft } from "./draftStore";
import { projectList } from "./projectModel";
import {
  BACKTEST_RUNS,
  formatSignedPct,
  formatSignedUsd,
  runIsGood,
  runsSummary,
} from "./sample/backtestRuns";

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

const text = () => container.textContent ?? "";
const buttons = () => [...container.querySelectorAll("button")] as HTMLButtonElement[];
const byLabel = (label: string) => buttons().find((b) => b.getAttribute("aria-label") === label);
const rowOf = (id: string) => container.querySelector(`tr[data-backtest-row="${id}"]`) as HTMLElement | null;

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

describe("the backtest table", () => {
  it("has its own heading, a sample label and a summary", () => {
    draw();
    expect(container.querySelector("h2#backtest-heading")?.textContent).toContain("Backtest");
    expect(text()).toContain("Sample data");
    expect(text()).toContain(runsSummary(BACKTEST_RUNS));
    expect(container.querySelector("table caption")?.textContent).toContain("One backtest run per bot");
  });

  it("shows one row per backtested bot with its conditions and figures", () => {
    draw();
    const churn = rowOf("bt-churn")!;
    expect(churn.textContent).toContain("Stable Churn v1");
    expect(churn.textContent).toContain("Done");
    expect(churn.textContent).toContain("90 days");
    expect(churn.textContent).toContain("Binance · USDC-USDT");
    expect(churn.textContent).toContain(formatSignedUsd(1240.5));
    expect(churn.textContent).toContain(formatSignedPct(12.4));
    expect(churn.textContent).toContain("1.8%");
    expect(churn.textContent).toContain("2.1");
    expect(churn.textContent).toContain("12,480");

    // A running run has no Sharpe yet, and says so with a dash rather than a zero.
    const basis = rowOf("bt-basis")!;
    expect(basis.textContent).toContain("Running");
    expect(basis.textContent).toContain("—");

    // A failed run says why in its own line.
    expect(rowOf("bt-arb")!.textContent).toContain("Failed");
    expect(rowOf("bt-arb")!.textContent).toContain("three days of candles missing");
  });

  it("marks Ready only where the run is finished, in profit and inside the guardrail", () => {
    draw();
    const ready = [...container.querySelectorAll("tr[data-backtest-row]")].map((tr) => ({
      id: tr.getAttribute("data-backtest-row"),
      ready: (tr.textContent ?? "").includes("Ready"),
    }));
    const expected = BACKTEST_RUNS.map((run) => ({ id: run.id, ready: runIsGood(run) }));
    expect(ready).toEqual(expected);
    // The grid run made the most money but drew down past 5%, so it is not Ready.
    expect(runIsGood(BACKTEST_RUNS.find((run) => run.id === "bt-grid")!)).toBe(false);
  });

  it("opens a bot at the Backtest stage", async () => {
    const onOpenAt = draw();
    await click(byLabel("Open Stable Churn v1 at the Backtest stage"));
    expect(onOpenAt).toHaveBeenCalledWith(expect.objectContaining({ name: "Stable Churn v1" }), "backtest");
  });

  it("re-runs a finished backtest and refuses to re-run one already running", async () => {
    draw();
    const rerun = byLabel("Re-run the backtest for Stable Churn v1")!;
    expect(rerun.disabled).toBe(false);
    await click(rerun);
    expect(rowOf("bt-churn")!.textContent).toContain("Running");
    expect(rowOf("bt-churn")!.textContent).toContain("Re-run started");
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      "Re-running the backtest for Stable Churn v1",
    );
    // The button is off while the run is going, so it cannot be stacked twice.
    expect(byLabel("Re-run the backtest for Stable Churn v1")!.disabled).toBe(true);
  });

  it("drops the rows of a bot that is no longer in the Design table", () => {
    act(() => {
      root.render(<BacktestRuns rows={rows.filter((row) => row.name !== "Range Grid v3")} onOpenAt={vi.fn()} />);
    });
    expect(rowOf("bt-grid")).toBeNull();
    expect(rowOf("bt-churn")).not.toBeNull();
  });
});

describe("the sample helpers", () => {
  it("signs money and percentages, and leaves a missing figure as a dash", () => {
    expect(formatSignedUsd(1240.5)).toBe("+$1,240.50");
    expect(formatSignedUsd(-210.4)).toBe("\u2212$210.40");
    expect(formatSignedUsd(0)).toBe("$0.00");
    expect(formatSignedPct(12.4)).toBe("+12.4%");
    expect(formatSignedPct(-2.1)).toBe("\u22122.1%");
    expect(formatSignedPct(null)).toBe("—");
  });
});
