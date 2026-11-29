/**
 * Build → Bots: the table, its status cells (plain text, not controls), and the
 * two ways in — a bot's underlined name, or New bot.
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

describe("the Bots table", () => {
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

  it("shows the seeded bots without repeating Sample data under each name", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    const names = rows().map((row) => row.querySelector("th button")?.textContent);
    expect(names).toEqual([
      "Stable Churn v1",
      "Funding Basis v2",
      "Range Grid v3",
      "Cross-Venue Arb v1",
    ]);
    // The page carries the one Sample data badge; the rows do not repeat it.
    expect(text()).not.toContain("Sample data");
    expect(text()).not.toContain("Untitled");
  });

  it("writes each status as plain text, with the word and a glyph", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    const first = rows()[0];
    const cells = [...first.querySelectorAll("td")].map((cell) => cell.textContent?.trim());
    // Bot type, style, exchange, pairs, then the five stages.
    expect(cells.slice(4)).toEqual([
      "✓Done",
      "›In progress",
      "—Not started",
      "—Not started",
      "—Not started",
    ]);
  });

  it("makes no status cell a control: no button, no link, no tab stop", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    for (const row of rows()) {
      for (const cell of row.querySelectorAll("td")) {
        expect(cell.querySelector("button")).toBeNull();
        expect(cell.querySelector("a")).toBeNull();
        expect(cell.querySelector('[tabindex]')).toBeNull();
        expect(cell.querySelector('[role="button"]')).toBeNull();
      }
    }
  });

  it("opens a bot from its underlined name, and offers no other control in the row", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());
    const churn = list[0];

    const name = rows()[0].querySelector("th button")!;
    expect(name.className).toContain("underline");
    expect(name.className).toContain("focus-visible:ring");
    expect(name.getAttribute("aria-label")).toBe("Open Stable Churn v1");

    await click(name);
    expect(props.onOpen).toHaveBeenCalledWith(churn);
    // The row's only control is its name.
    expect(rows()[0].querySelectorAll("button")).toHaveLength(1);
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
