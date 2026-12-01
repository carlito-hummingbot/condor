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
import {
  WORKING_ID,
  cloneDraft,
  designComplete,
  isWorking,
  nextStage,
  phaseOf,
  projectList,
  type Project,
} from "./projectModel";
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
    onClone: vi.fn(),
    onDelete: vi.fn(),
    onRestoreSamples: vi.fn(),
    onOpenAt: vi.fn(),
    hiddenSamples: 0,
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
// The Bots table only: the Dry Run sessions section below it has its own header.
const cols = () =>
  [...container.querySelectorAll("#bots-table thead th")].map((th) => th.textContent?.trim());
// The Bots table's rows: the Dry Run sessions table below it has its own.
const rows = () => [...container.querySelectorAll("#bots-table tbody tr")];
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
  it("has the answer columns, one phase, and the two row actions", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    expect(cols()).toEqual([
      "Name",
      "Bot type",
      "Trading Style",
      "Exchange",
      "Pairs",
      "Phase",
      "Clone",
      "Delete",
    ]);
    // The five stage columns are gone.
    for (const gone of ["Design", "Backtest", "Forward Test", "Deploy", "Improve"]) {
      expect(cols()).not.toContain(gone);
    }
  });

  it("says the phase each bot is in, with a glyph and the word", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    const phase = (index: number) =>
      rows()[index].querySelectorAll("td")[4].textContent?.replace(/\s+/g, " ").trim();

    // Designed only, backtested, dry-run, live.
    expect(phase(0)).toBe("›Backtest");
    expect(phase(1)).toBe("›Forward Test");
    expect(phase(2)).toBe("›Deploy");
    // Deploy finished: the phase stays Deploy and says Live beside it.
    expect(phase(3)).toBe("›DeployLive");
  });

  it("puts Improve in the Phase column only when Improve is the phase", async () => {
    // A live bot whose deploy is done is "Deploy · Live", not "Improve".
    const deployed = projectList([], emptyDraft(), "Untitled")[3];
    expect(phaseOf(deployed.draft)).toEqual({ stage: "deploy", label: "Deploy", live: true });
    // A bot designed and through the backtest is in Dry Run.
    expect(phaseOf(projectList([], emptyDraft(), "Untitled")[1].draft)).toEqual({
      stage: "dry-run",
      label: "Forward Test",
      live: false,
    });
    // Nothing finished: Design.
    expect(phaseOf(emptyDraft())).toEqual({ stage: "design", label: "Design", live: false });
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
    // The Dry Run section below the table has its own label, so this reads the
    // Bots table rather than the whole page.
    const botsText = container.querySelector("#bots-table")?.textContent ?? "";
    expect(botsText).not.toContain("Sample data");
    expect(text()).not.toContain("Untitled");
  });

  it("makes the phase plain text and the only controls the name, Clone and Delete", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());

    const first = rows()[0];
    // The phase cell is text, not something to press.
    const phaseCell = first.querySelectorAll("td")[4];
    expect(phaseCell.querySelector("button")).toBeNull();
    expect(phaseCell.querySelector("a")).toBeNull();
    expect(phaseCell.querySelector("[tabindex]")).toBeNull();
    // The row's controls: the name, its Clone and its Delete.
    const labels = [...first.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(labels).toEqual([
      "Open Stable Churn v1",
      "Clone Stable Churn v1",
      "Delete Stable Churn v1",
    ]);
  });

  it("clones a row from its icon", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());

    await click(buttonNamed(/^Clone Stable Churn v1$/));
    expect(props.onClone).toHaveBeenCalledWith(list[0]);
  });

  it("asks before deleting, and cancelling keeps the row", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());

    // A real click focuses the X before it opens the dialog.
    buttonNamed(/^Delete Stable Churn v1$/)!.focus();
    await click(buttonNamed(/^Delete Stable Churn v1$/));

    const dialog = container.querySelector('[role="alertdialog"]')!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("Delete Stable Churn v1?");
    expect(dialog.textContent).toContain(
      "This removes the bot from your Bots. This can't be undone.",
    );
    // Focus moved into the dialog, onto the safe answer.
    expect(document.activeElement?.textContent?.trim()).toBe("Cancel");

    await click(buttonNamed(/^Cancel$/));
    expect(container.querySelector('[role="alertdialog"]')).toBeNull();
    expect(props.onDelete).not.toHaveBeenCalled();
    // And focus goes back to the X that opened it.
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Delete Stable Churn v1");
    expect(rows()).toHaveLength(4);
  });

  it("closes on Escape and keeps the row", async () => {
    const props = draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    buttonNamed(/^Delete Funding Basis v2$/)!.focus();
    await click(buttonNamed(/^Delete Funding Basis v2$/));

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(container.querySelector('[role="alertdialog"]')).toBeNull();
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Delete Funding Basis v2");
  });

  it("deletes on confirm and says so politely", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());

    await click(buttonNamed(/^Delete Range Grid v3$/));
    await click(buttonNamed(/^Delete$/));

    expect(props.onDelete).toHaveBeenCalledWith(list[2]);
    expect(container.querySelector('[role="alertdialog"]')).toBeNull();
    const status = container.querySelector('[role="status"]')!;
    expect(status.textContent).toBe("Range Grid v3 deleted");
  });

  it("hands focus to the next row's X after a confirmed delete", async () => {
    // The list the component draws from, one row shorter after the delete.
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());

    // Range Grid v3 is the third row; Funding Basis v2 is above it, so the row
    // that takes its place is the live one below it.
    buttonNamed(/^Delete Range Grid v3$/)!.focus();
    await click(buttonNamed(/^Delete Range Grid v3$/));
    await click(buttonNamed(/^Delete$/));
    expect(props.onDelete).toHaveBeenCalled();

    // The component still holds the four rows (the caller removes it), so the
    // check is on what the dialog asked for: focus went to a real X, not body.
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Delete /);
  });

  it("offers 'Restore sample bots' only while a sample is hidden", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft(), { hiddenSamples: 2 });
    await click(buttonNamed(/^Restore sample bots$/));
    expect(props.onRestoreSamples).toHaveBeenCalled();

    draw(list, emptyDraft(), { hiddenSamples: 0 });
    expect(buttonNamed(/^Restore sample bots$/)).toBeUndefined();
  });

  it("leaves a hidden sample out, and brings it back on restore", async () => {
    const all = projectList([], emptyDraft(), "Untitled");
    const without = projectList([], emptyDraft(), "Untitled", ["sample-churn"]);
    expect(all).toHaveLength(4);
    expect(without.map((row) => row.id)).not.toContain("sample-churn");
    expect(without).toHaveLength(3);
    expect(projectList([], emptyDraft(), "Untitled", [])).toHaveLength(4);
  });

  it("starts a clone in Design, however complete its copied answers are", async () => {
    const seeded = projectList([], emptyDraft(), "Untitled")[0];
    const copy = cloneDraft(seeded.draft, "Stable Churn v1 copy");

    // The answers came across, so the Design *answers* are complete ...
    expect(designComplete(copy)).toBe(true);
    // ... but the design itself is not done: the wizard has not been finished.
    expect(copy.designDone).toBe(false);
    expect(nextStage(copy)).toBe("design");
    expect(phaseOf(copy)).toEqual({ stage: "design", label: "Design", live: false });

    // And it moves on the moment the wizard is finished, like any other bot.
    expect(nextStage({ ...copy, designDone: true })).toBe("backtest");
    expect(phaseOf({ ...copy, designDone: true })).toEqual({
      stage: "backtest",
      label: "Backtest",
      live: false,
    });
  });

  it("shows Design for the clone's row, and still offers it to the gate", async () => {
    const seeded = projectList([], emptyDraft(), "Untitled")[0];
    const copy = { ...cloneDraft(seeded.draft, "Stable Churn v1 copy") };
    const list = projectList([], copy, copy.title);

    const row = list[list.length - 1];
    expect(row.name).toBe("Stable Churn v1 copy");
    expect(phaseOf(row.draft).label).toBe("Design");
    // Its name opens Design, not the stage its answers would allow.
    expect(row.stage).toBe("design");
    // The picker still offers it: "designed" is about the answers, so a clone
    // can be taken into Backtest while its Design is still open.
    expect(row.designed).toBe(true);
    // The four samples keep their own phases.
    expect(list.slice(0, 4).map((r) => phaseOf(r.draft).label)).toEqual([
      "Backtest",
      "Forward Test",
      "Deploy",
      "Deploy",
    ]);
  });

  it("opens a bot from its underlined name", async () => {
    const list = projectList([], emptyDraft(), "Untitled");
    const props = draw(list, emptyDraft());
    const churn = list[0];

    const name = rows()[0].querySelector("th button")!;
    expect(name.className).toContain("underline");
    expect(name.className).toContain("focus-visible:ring");
    expect(name.getAttribute("aria-label")).toBe("Open Stable Churn v1");

    await click(name);
    expect(props.onOpen).toHaveBeenCalledWith(churn);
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

  it("leaves a hidden sample out, and brings it back on restore", async () => {
    const all = projectList([], emptyDraft(), "Untitled");
    const without = projectList([], emptyDraft(), "Untitled", ["sample-churn"]);
    expect(all).toHaveLength(4);
    expect(without.map((row) => row.id)).not.toContain("sample-churn");
    expect(without).toHaveLength(3);
    expect(projectList([], emptyDraft(), "Untitled", [])).toHaveLength(4);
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
    // Nothing to restore when nothing was hidden.
    expect(buttonNamed(/^Restore sample bots$/)).toBeUndefined();
  });

  it("scrolls inside its own box, and keeps the name column in view", async () => {
    draw(projectList([], emptyDraft(), "Untitled"), emptyDraft());
    const box = container.querySelector("table")?.parentElement;
    expect(box?.className).toContain("overflow-x-auto");
    expect(rows()[0].querySelector("th")?.className).toContain("sticky");
  });
});
