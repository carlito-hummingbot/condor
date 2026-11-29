/**
 * Build → Projects: the table, its status cells, and the two buttons that get
 * a user into a bot (its name, a stage cell) or into a new one.
 *
 * The rows come from the same `projectList` the page uses, so what is tested
 * here is the real list: the seeded sample bots, a saved draft, and the draft
 * the stages are on.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDraft, type SavedDraft } from "./draftStore";
import { Projects } from "./Projects";
import { WORKING_ID, projectList, type Project } from "./projectModel";
import type { Draft } from "./types";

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

function draw(rows: Project[], working: Draft, handlers = {}) {
  const props = {
    onOpen: vi.fn(),
    onStage: vi.fn(),
    onNew: vi.fn(),
    ...handlers,
  };
  act(() => {
    root.render(<Projects rows={rows} working={working} {...props} />);
  });
  return props;
}

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
  await flush();
}

const text = () => container.textContent ?? "";
const cols = () => [...container.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
const rows = () => [...container.querySelectorAll("tbody tr")];
const buttonNamed = (name: RegExp) =>
  [...container.querySelectorAll("button")].find((b) =>
    name.test(b.getAttribute("aria-label") ?? b.textContent ?? ""),
  ) as HTMLButtonElement | undefined;

const saved = (title: string, extra: Partial<Draft> = {}): SavedDraft => ({
  id: `draft-${title}`,
  title,
  stage: "design",
  updated: "2 min ago",
  draft: { ...emptyDraft(), ...extra, title },
});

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

describe("the Projects table", () => {
  it("has the five answer columns and one cell per stage", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    expect(cols()).toEqual([
      "Name",
      "Bot type",
      "Trading Style",
      "Exchange",
      "Pairs",
      "Design",
      "Backtest",
      "Dry Run",
      "Deploy",
      "Improve",
    ]);
  });

  it("shows the seeded bots, each labelled Sample data", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    const names = rows().map((row) => row.querySelector("th button")?.textContent);
    expect(names).toEqual([
      "Stable Churn v1",
      "Funding Basis v2",
      "Range Grid v3",
      "Cross-Venue Arb v1",
    ]);
    // Every row says it is not a real bot, and the empty draft is not listed.
    expect(text().match(/Sample data/g)).toHaveLength(4);
    expect(text()).not.toContain("Untitled");
  });

  it("writes the status of each bot as text, not colour alone", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    // Designed only, backtested, dry-run, live: one bot per state.
    expect(buttonNamed(/Stable Churn v1: Backtest, In progress/)).toBeTruthy();
    expect(buttonNamed(/Funding Basis v2: Backtest, Done/)).toBeTruthy();
    expect(buttonNamed(/Funding Basis v2: Dry Run, In progress/)).toBeTruthy();
    expect(buttonNamed(/Range Grid v3: Deploy, In progress/)).toBeTruthy();
    expect(buttonNamed(/Cross-Venue Arb v1: Improve, In progress/)).toBeTruthy();
    expect(buttonNamed(/Stable Churn v1: Deploy, Not started/)).toBeTruthy();
  });

  it("opens a bot at its next stage from its name, and one stage from a cell", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());
    const churn = list[0];

    await click([...container.querySelectorAll("th button")][0]);
    expect(props.onOpen).toHaveBeenCalledWith(churn);

    await click(buttonNamed(/Stable Churn v1: Dry Run/));
    expect(props.onStage).toHaveBeenCalledWith(churn, "dry-run");
  });

  it("lists a saved draft and marks the draft the stages are on", async () => {
    const working = { ...emptyDraft(), title: "My own idea" };
    draw(projectList([saved("GateForum v1")], working, working.title), working);

    expect(text()).toContain("GateForum v1");
    const workingRow = rows().find((row) => row.textContent?.includes("My own idea"));
    expect(workingRow?.textContent).toContain("Working on");
    // A saved draft is the user's, so it carries no Sample data label.
    const savedRow = rows().find((row) => row.textContent?.includes("GateForum v1"));
    expect(savedRow?.textContent).not.toContain("Sample data");
  });

  it("drops the working row when the draft is empty and unnamed", async () => {
    const working = emptyDraft();
    const list = projectList([], working, "Untitled");
    expect(list.map((row) => row.id)).not.toContain(WORKING_ID);
  });

  it("starts a new bot from the button above the table", async () => {
    const props = draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    await click(buttonNamed(/New bot/));
    expect(props.onNew).toHaveBeenCalled();
  });

  it("says so, and still offers New bot, when there is nothing to list", async () => {
    draw([], emptyDraft());
    expect(text()).toContain("No bots yet");
    expect(container.querySelector("table")).toBeNull();
    expect(buttonNamed(/New bot/)).toBeTruthy();
  });

  it("scrolls inside its own box, and keeps the name column in view", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    const box = container.querySelector("table")?.parentElement;
    expect(box?.className).toContain("overflow-x-auto");
    expect(rows()[0].querySelector("th")?.className).toContain("sticky");
  });
});
