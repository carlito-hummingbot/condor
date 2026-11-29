/**
 * Build → Bots: every bot the user has worked on, and how far each got.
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

import { emptyDraft, reachedStage, STAGE_LABEL } from "./draftStore";
import { DESIGN_STEPS, stepProblems } from "./sample/designData";
import { SAMPLE_PROJECTS, type SampleProject } from "./sample/projectData";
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

/**
 * Where a bot stands: the first stage it has not finished.
 *
 * Design is not over until the wizard is finished (`designDone`), not merely
 * until its answers are complete: a clone arrives with every answer copied and
 * the design still to be confirmed, so it starts at Design like any new bot and
 * moves on the moment "I'm done designing" is pressed.
 */
export function nextStage(draft: Draft): StageId {
  if (!draft.designDone) return "design";
  return reachedStage(draft);
}

/** Where a bot is now, and what the table's Phase cell says about it. */
export interface Phase {
  /** The stage its name opens: the phase it is in. */
  stage: StageId;
  label: string;
  /** Deploy is finished and the bot is running, so the word "Live" rides along. */
  live: boolean;
}

/**
 * One phase per bot, in the table's own words.
 *
 * A bot that finished Deploy is live: its phase is Deploy, and Improve — which
 * any live bot can be taken into — is not a stage it sits in. Everything else is
 * simply the first stage it has not finished.
 */
export function phaseOf(draft: Draft): Phase {
  if (draft.deployed) return { stage: "deploy", label: STAGE_LABEL.deploy, live: true };
  const stage = nextStage(draft);
  return { stage, label: STAGE_LABEL[stage], live: false };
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
  return { id, name, sample, draft, stage: phaseOf(draft).stage, designed: designComplete(draft) };
}

/**
 * The rows, in the order the table shows them: seeded samples first (they are
 * what makes the showcase look alive), then the user's own drafts, then — only
 * when it belongs to none of them — the draft the stages are on.
 *
 * A bot appears exactly once. The working draft remembers which row it was
 * opened from (`projectId`), and that row is redrawn from the working draft, in
 * its own place, so edits show and the selection does not make it jump. Only a
 * bot of one's own — New bot, or a draft from before this field existed — gets
 * the extra row, and only once it holds something worth listing.
 */
export function projectList(
  saved: SavedDraft[],
  working: Draft,
  workingName: string,
  /** Seeded bots this session has deleted (`readHiddenSamples`). */
  hidden: readonly string[] = [],
): Project[] {
  const listed: Project[] = [
    ...SAMPLE_PROJECTS.filter((row) => !hidden.includes(row.id)).map((row) =>
      project(row.id, row.name, row.draft, true),
    ),
    ...saved.map((entry) => project(entry.id, entry.title, entry.draft, false)),
  ];

  // The row this draft came from, if it is still listed.
  const from = working.projectId ?? null;
  const covered = from !== null && listed.some((row) => row.id === from);
  if (covered) {
    return listed.map((row) =>
      row.id === from ? project(row.id, workingName, working, row.sample) : row,
    );
  }

  if (workingName !== "Untitled" || designComplete(working)) {
    listed.push(project(WORKING_ID, workingName, working, false));
  }
  return listed;
}

/** Which row is the one the stages are on: the row holding the working draft. */
export function isWorking(row: Project, working: Draft): boolean {
  return row.draft === working;
}

/**
 * The Bots row a name refers to, when a seeded sample carries that name.
 *
 * Build's entry links (a Live Bots card's "Open Improve", a catalogue row) reach
 * it with an item id and build a draft from that item; the dashboard's fields
 * name the bot "<Card> v1", which is exactly the sample bot's name, so the draft
 * can adopt that row's identity instead of arriving as a stranger beside it.
 */
export function sampleIdForName(name: string): string | null {
  return sampleForName(name)?.id ?? null;
}

/** The seeded bot of that name, with its whole Design — or null. */
export function sampleForName(name: string): SampleProject | null {
  return SAMPLE_PROJECTS.find((sample) => sample.name === name.trim()) ?? null;
}

/**
 * The name a clone takes: "<name> copy", then " 2", " 3"… so two clones of one
 * bot never share a name.
 */
export function copyName(base: string, taken: readonly string[]): string {
  const first = `${base} copy`;
  if (!taken.includes(first)) return first;
  for (let n = 2; n < 100; n += 1) {
    const next = `${first} ${n}`;
    if (!taken.includes(next)) return next;
  }
  return `${first} ${taken.length + 2}`;
}

/**
 * A new bot from another one's Design answers: the nine settings copy over, the
 * rest does not. It is its own bot (no `projectId`, so it gets its own row), the
 * Starting point is "Start from scratch" so step 1 of the wizard is answered and
 * Next works at once, and every later phase starts again.
 */
export function cloneDraft(source: Draft, name: string): Draft {
  const copy = emptyDraft();
  return {
    ...copy,
    botKind: source.botKind,
    strategyType: source.strategyType,
    exchange: source.exchange,
    marketType: source.marketType,
    pair: source.pair,
    pairs: [...source.pairs],
    pairsText: source.pairsText,
    pairsDynamic: source.pairsDynamic,
    spreads: source.spreads,
    targetProfit: source.targetProfit,
    stopLoss: source.stopLoss,
    maxPositions: source.maxPositions,
    maxPositionsMode: source.maxPositionsMode,
    startingPoint: "scratch",
    title: name,
  };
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
