/**
 * Build → Projects: every bot the user has worked on, and how far each got.
 *
 * This is a view over state that already exists, not a second copy of it. A row
 * is one of:
 *
 * - a seeded showcase bot (`sample/projectData`), clearly labelled and easy to
 *   delete — there is no real bot behind it;
 * - a draft the page already keeps: a "My drafts" entry, or the draft the
 *   stages are working on right now (`WORKING_ID`).
 *
 * There is no new storage: selecting a bot means that bot's draft becomes the
 * draft the stages edit, and the page already keeps that in `sessionStorage`.
 *
 * "Designed" is the wizard's own rule — every Design step free of problems
 * (`stepProblems` in `sample/designData`) — so the table, the picker and the
 * gate can never disagree about whether a bot is ready for Backtest.
 *
 * Showcase only: nothing here calls the API.
 */

import { reachedStage } from "./draftStore";
import { DESIGN_STEPS, stepProblems } from "./sample/designData";
import { SAMPLE_PROJECTS } from "./sample/projectData";
import type { Draft, StageId } from "./types";
import type { SavedDraft } from "./draftStore";

/** The row standing for the draft the stages are on now. */
export const WORKING_ID = "working";

/** What one status cell says. Text, never colour alone. */
export type StageState = "not-started" | "in-progress" | "done";

export const STAGE_STATE_LABEL: Record<StageState, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  done: "Done",
};

/** The cell's glyph, so the state reads without colour: › now, ✓ done, — not yet. */
export const STAGE_STATE_MARK: Record<StageState, string> = {
  "not-started": "—",
  "in-progress": "›",
  done: "✓",
};

/** All five Design steps answered and valid: the wizard's own bar. */
export function designComplete(draft: Draft): boolean {
  return DESIGN_STEPS.every((step) => stepProblems(draft, step.id).length === 0);
}

/** Where a bot stands: the first stage it has not finished. */
export function nextStage(draft: Draft): StageId {
  if (!designComplete(draft)) return "design";
  return reachedStage({ ...draft, designDone: true });
}

/** One bot in the table. */
export interface Project {
  id: string;
  name: string;
  /** A seeded showcase bot rather than a saved draft. */
  sample: boolean;
  draft: Draft;
  /** Where its name opens it. */
  stage: StageId;
  /** Ready for Backtest: every Design step answered. */
  designed: boolean;
}

function project(
  id: string,
  name: string,
  draft: Draft,
  sample: boolean,
): Project {
  return { id, name, sample, draft, stage: nextStage(draft), designed: designComplete(draft) };
}

/**
 * The rows, in the order the table shows them: seeded samples first (they are
 * what makes the showcase look alive), then the user's own drafts, then the
 * one the stages are on. The working row is only added when it holds something
 * worth listing, so a fresh page is not a table of one empty bot.
 */
export function projectList(saved: SavedDraft[], working: Draft, workingName: string): Project[] {
  const rows = SAMPLE_PROJECTS.map((row) => project(row.id, row.name, row.draft, true));
  for (const entry of saved) {
    rows.push(project(entry.id, entry.title, entry.draft, false));
  }
  if (workingName !== "Untitled" || designComplete(working)) {
    rows.push(project(WORKING_ID, workingName, working, false));
  }
  return rows;
}

/** Which row is the one the stages are on: the working draft, by value. */
export function isWorking(row: Project, working: Draft): boolean {
  return row.id === WORKING_ID && row.draft === working;
}

/** The bots the picker may offer: those whose Design is finished. */
export function designedOnly(rows: Project[]): Project[] {
  return rows.filter((row) => row.designed);
}

/** The five cells: done when the flag is set, "in progress" at the bot's own stage. */
export function stageStates(draft: Draft): Record<StageId, StageState> {
  const current = nextStage(draft);
  const done: Record<StageId, boolean> = {
    design: designComplete(draft),
    backtest: draft.backtestDone,
    "dry-run": draft.dryRunDone,
    deploy: draft.deployed,
    // Improve never finishes: it is always the stage after a live bot.
    improve: false,
  };
  const state = (stage: StageId): StageState =>
    done[stage] ? "done" : stage === current ? "in-progress" : "not-started";
  return {
    design: state("design"),
    backtest: state("backtest"),
    "dry-run": state("dry-run"),
    deploy: state("deploy"),
    improve: state("improve"),
  };
}
