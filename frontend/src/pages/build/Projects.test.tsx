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
import { WORKING_ID, isWorking, projectList, type Project } from "./projectModel";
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

  it("shows a bot the user opened exactly once, in its own place", async () => {
    // Opened from the first seeded bot: the table must not add a second row.
    const seeded = projectList([], emptyDraft(), "Untitled")[0];
    const working = { ...seeded.draft, projectId: seeded.id };
    const list = projectList([], working, seeded.name);

    expect(list).toHaveLength(4);
    expect(list.filter((row) => row.name === "Stable Churn v1")).toHaveLength(1);
    // In place: the opened bot is still first, not moved to the end.
    expect(list[0].id).toBe(seeded.id);
    // The row is the working one, redrawn from the live draft.
    expect(list.filter((row) => isWorking(row, working))).toHaveLength(1);
    // Only one row is marked, and no fifth row appeared.
    expect(list.map((row) => row.id)).not.toContain(WORKING_ID);
  });

  it("keeps showing it once after the opened bot is edited", async () => {
    const seeded = projectList([], emptyDraft(), "Untitled")[2];
    // An edit makes a new draft object, as `setDraft` does.
    const working = { ...seeded.draft, projectId: seeded.id, title: "Range Grid v4" };
    const list = projectList([], working, "Range Grid v4");

    expect(list).toHaveLength(4);
    const row = list.find((candidate) => candidate.id === seeded.id)!;
    expect(row.name).toBe("Range Grid v4");
    expect(isWorking(row, working)).toBe(true);
    expect(list.filter((candidate) => isWorking(candidate, working))).toHaveLength(1);
  });

  it("shows a saved draft the user opened exactly once", async () => {
    const savedDraft = saved("GateForum v1", { designDone: true });
    const working = { ...savedDraft.draft, projectId: savedDraft.id };
    const list = projectList([savedDraft], working, "GateForum v1");

    expect(list.filter((row) => row.id === savedDraft.id)).toHaveLength(1);
    expect(list.map((row) => row.id)).not.toContain(WORKING_ID);
    expect(list.filter((row) => isWorking(row, working))).toHaveLength(1);
  });

  it("gives a bot of one's own a single row of its own", async () => {
    // New bot, then a title typed in Design: it came from no listed bot.
    const working = { ...emptyDraft(), title: "My Wavy Bot" };
    const list = projectList([], working, "My Wavy Bot");

    expect(list).toHaveLength(5);
    expect(list.filter((row) => row.name === "My Wavy Bot")).toHaveLength(1);
    expect(list.filter((row) => isWorking(row, working))).toHaveLength(1);
    expect(list[list.length - 1].id).toBe(WORKING_ID);
  });

  it("keeps the order when the selection moves and clears", async () => {
    const before = projectList([], emptyDraft(), "Untitled").map((row) => row.id);
    const first = projectList(
      [],
      { ...projectList([], emptyDraft(), "Untitled")[0].draft, projectId: "sample-churn" },
      "Stable Churn v1",
    );
    const second = projectList(
      [],
      { ...projectList([], emptyDraft(), "Untitled")[2].draft, projectId: "sample-grid" },
      "Range Grid v3",
    );
    const cleared = projectList([], emptyDraft(), "Untitled").map((row) => row.id);

    expect(first.map((row) => row.id)).toEqual(before);
    expect(second.map((row) => row.id)).toEqual(before);
    expect(cleared).toEqual(before);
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
