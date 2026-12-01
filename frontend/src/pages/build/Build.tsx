/**
 * Build: the bots a user has worked on (Bots), then one bot's life —
 * Design, Backtest, Dry Run, Deploy — and Improve, which any live bot can be
 * taken into at any time.
 *
 * The shell owns everything around the stages: the tab row (`BuildNav`), the
 * draft (`useDraft`), the origin banner for the two entry points (Explore,
 * Dashboard), the resume card, "My drafts", and the gentle notice a stage
 * shows when the one before it is unfinished. Nothing is ever locked: the demo
 * must be free to jump.
 *
 * Showcase only. Every value the stages show is sample data, labelled as such,
 * and no stage calls the API: the navigation is real, the trading is not.
 */

import { X } from "lucide-react";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useSavedDashboardStyle } from "@/pages/dashboard/style2Chrome";

import { BuildNav } from "./BuildNav";
import { Projects } from "./Projects";
import {
  cloneDraft,
  copyName,
  designComplete,
  isWorking,
  projectList,
  sampleForName,
  WORKING_ID,
} from "./projectModel";
import { StageGate } from "./StageGate";
import {
  draftName,
  emptyDraft,
  readHiddenSamples,
  readStage,
  writeHiddenSamples,
  STAGE_HINT,
} from "./draftStore";
import { findCatalogItem, findDashboardAgent, pickCatalogItem } from "./sample/catalog";
import { useDraft, type Seed } from "./useDraft";
import type { StageId, StageProps } from "./types";

/**
 * The stages whose own component is on the branch. A stage that is not here
 * draws `Placeholder`, so the page works while the other designers finish.
 */
const STAGE_COMPONENTS: Partial<Record<StageId, ComponentType<StageProps>>> = {
  design: Design,
  backtest: Backtest,
  "dry-run": DryRun,
  deploy: Deploy,
  improve: Improve,
};

import Backtest from "./stages/Backtest";
import Deploy from "./stages/Deploy";
import Design from "./stages/Design";
import DryRun from "./stages/DryRun";
import Improve from "./stages/Improve";
import Placeholder from "./stages/Placeholder";

const CARD = "rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]";

/** The draft a link from Explore or Dashboard starts from, or null. */
function seedFromLink(from: string | null, item: string | null, intent: string | null): Seed | null {
  if (from === "explore") {
    const improve = intent === "improve";
    const fields = pickCatalogItem(item, improve ? "v2" : "copy");
    const catalogue = findCatalogItem(item);
    if (!fields || !catalogue) return null;
    return {
      draft: {
        ...emptyDraft(),
        ...fields,
        // Explore is a catalogue of running things: the draft starts as an
        // import, with the design still to be agreed.
        startingPoint: "import",
        // "Improve this" opens the stage's chat rather than its guide, and the
        // chat is the stage's own state: it is open once the design is agreed,
        // which is what an improvement starts from. "Edit guide" brings the
        // form back, and the design stays done.
        designDone: improve,
      },
      origin: {
        from: "explore",
        itemId: catalogue.id,
        label: `Based on ${catalogue.name} (Learn, sample)`,
        chat: improve,
        // Use as starting point: skip to Markets; earlier steps stay reachable.
        startAt: improve ? undefined : "markets",
      },
      stage: "design",
    };
  }
  if (from === "dashboard") {
    const live = findDashboardAgent(item);
    if (!live) return null;
    const origin = {
      from: "dashboard" as const,
      itemId: live.id,
      label: `Improving your live bot ${live.fields.title} (Dashboard, sample)`,
    };
    // The card's bot is one of the seeded Bots rows: arrive as *that* bot, with
    // its own identity and its whole Design, so the table shows the bot once in
    // its own place and the stage agrees with its Phase.
    const listed = sampleForName(live.fields.title);
    if (listed) {
      return {
        draft: {
          // That bot's own Design answers, and the lifecycle a *live* card has
          // been through: the Bots row is redrawn from this draft, so the card
          // it came from and the row agree.
          ...listed.draft,
          projectId: listed.id,
          designDone: true,
          backtestDone: true,
          dryRunDone: true,
          deployed: true,
        },
        origin,
        stage: "improve",
      };
    }
    // No listed twin: a bot of its own, seeded from the card, with one row.
    return {
      draft: {
        ...emptyDraft(),
        ...live.fields,
        // A live bot has been through everything the lifecycle has.
        designDone: true,
        backtestDone: true,
        dryRunDone: true,
        deployed: true,
      },
      origin,
      stage: "improve",
    };
  }
  return null;
}

/** The tabs: the overview first, then the four numbered stages and Improve. */
export type BuildTab = "projects" | StageId;

/** Bots is the front door: `/build` with no `?stage=` opens the bots table. */
function readTab(value: string | null): BuildTab {
  if (!value || value === "projects") return "projects";
  return readStage(value);
}

export function Build() {
  const [params, setParams] = useSearchParams();
  // The entry point's link is read once, on the first render, so the seeded
  // draft is what the stage mounts with (see `useDraft`).
  const [linkSeed] = useState(() =>
    seedFromLink(params.get("from"), params.get("item"), params.get("intent")),
  );
  const state = useDraft(linkSeed);
  const { draft, setDraft } = state;
  // The entry link is read once and then taken out of the address, so it cannot
  // seed the draft a second time: a reload — or Start new, which returns to
  // Design — would otherwise bring the same bot back and add a row beside it.
  const entryUsed = useRef(false);
  useEffect(() => {
    if (entryUsed.current) return;
    entryUsed.current = true;
    if (!params.get("from") && !params.get("item") && !params.get("intent")) return;
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        copy.delete("from");
        copy.delete("item");
        copy.delete("intent");
        return copy;
      },
      { replace: true },
    );
  }, [params, setParams]);
  // A link from Explore or Dashboard lands on the stage its address names (both
  // carry `?stage=`); with no stage in the address the seed's own stage, and
  // otherwise the overview. The address wins so the tab bar keeps working after
  // an arrival: pinning it to the seed's stage would make every other tab dead.
  const tab: BuildTab = params.has("stage")
    ? readTab(params.get("stage"))
    : linkSeed
      ? linkSeed.stage
      : "projects";
  const stage: StageId = tab === "projects" ? "design" : tab;
  const [hidden, setHidden] = useState<string[]>(() => readHiddenSamples());

  const goTo = useCallback(
    (next: BuildTab) => {
      setParams(
        (current) => {
          const copy = new URLSearchParams(current);
          copy.set("stage", next);
          return copy;
        },
        { replace: false },
      );
    },
    [setParams],
  );

  const Stage = STAGE_COMPONENTS[stage];
  const rows = projectList(state.savedDrafts, draft, draftName(draft), hidden);
  // The selected bot is the draft the stages are on, so its row is the one that
  // carries the same draft object.
  const current = rows.find((row) => row.draft === draft) ?? null;
  const selected = designComplete(draft);
  // The stages that work on one bot, and so sit behind the gate.
  const gatedStage = tab !== "projects" && tab !== "design";

  // Same saved Style as Dashboard and Learn (Edit preview does not apply here).
  const style2 = useSavedDashboardStyle() === "dashboard-2";

  return (
    /* Style 2: dash2 + bleed (24 px sides). Style 1: plain page with px-4 back. */
    <div
      data-dash-frame={style2 ? "bleed" : undefined}
      className={style2 ? "dash2 text-[var(--color-text)]" : "text-[var(--color-text)]"}
    >
      <div
        className={
          style2
            ? "mx-auto w-full max-w-5xl py-5"
            : "mx-auto w-full max-w-5xl px-4 py-5 sm:px-6"
        }
      >
      <header className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0">
          {state.origin?.from === "explore" && (
            <p className="mb-0.5 text-[12px] text-[var(--color-text-muted)]">
              <Link to="/explore" className="hover:text-[var(--color-text)] hover:underline">
                Learn
              </Link>{" "}
              › <span className="text-[var(--color-text)]">{state.origin.label}</span>
            </p>
          )}
          <h1 className="text-[22px] font-bold tracking-tight text-[var(--color-text)]">Build</h1>
          <p className="mt-0.5 text-[13px] text-[var(--color-text-muted)]">
            Design it, test it, forward-test it, send it live. Improve any bot at any time.
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[var(--color-primary)]/45 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
            Sample data
          </span>
          <span className="rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[12px] text-[var(--color-text-muted)]">
            Draft: <strong className="font-semibold text-[var(--color-text)]">{draftName(draft)}</strong>
          </span>
          <span className="text-[11.5px] text-[var(--color-text-muted)]">Draft saved</span>
        </div>
      </header>

      {state.origin && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/8 px-3 py-1.5 text-[12.5px]">
          <span className="font-semibold text-[var(--color-text)]">{state.origin.label}</span>
          <button
            type="button"
            onClick={() => {
              state.dismissOrigin();
              state.discard();
            }}
            className="text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)]"
          >
            Change
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => state.dismissOrigin()}
            className="ml-auto rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mt-4">
        {/* Which bot the stages are on, said plainly: Design names the draft it
            is building ("New bot" until it has a name), and the four bot stages
            name the selected bot. Switching bots happens on the Bots page. */}
        {tab !== "projects" && (tab === "design" || selected) && (
          <div data-working-on className="mb-3 text-center">
            <p className="min-w-0 break-words text-xl font-bold tracking-tight text-[var(--color-primary)] sm:text-2xl">
              {tab === "design" ? draft.title.trim() || "New bot" : draftName(draft)}
            </p>
            <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-green-strong)]">
              Working on
            </p>
          </div>
        )}
        <BuildNav tab={tab} onStage={goTo} />
      </div>

      {state.pending && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Replace your current draft"
          className={`mt-3 p-3 ${CARD}`}
        >
          <p className="text-[13.5px] text-[var(--color-text)]">
            Replace your current draft <strong className="font-semibold">{draftName(draft)}</strong>?
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                state.replacePending();
                goTo(state.pending?.stage ?? "design");
              }}
              className="rounded-md bg-[var(--color-primary)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--on-primary)]"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => {
                state.keepBothPending();
                goTo(state.pending?.stage ?? "design");
              }}
              className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
            >
              Keep both
            </button>
            <button
              type="button"
              onClick={() => state.cancelPending()}
              className="text-[12.5px] text-[var(--color-text-muted)] underline underline-offset-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <section
        role="tabpanel"
        id={`build-panel-${tab}`}
        aria-labelledby={`build-tab-${tab}`}
        className="mt-4"
      >
        {tab === "projects" ? (
          <Projects
            rows={rows}
            working={draft}
            onOpen={(row) => {
              // The draft remembers its row, so the table shows this bot once.
              state.openProject({ ...row.draft, projectId: row.id });
              goTo(row.stage);
            }}
            onOpenAt={(row, stage) => {
              // Same selection as onOpen, then the stage the row asked for.
              state.openProject({ ...row.draft, projectId: row.id });
              goTo(stage);
            }}
            onNew={() => {
              state.startNew();
              goTo("design");
            }}
            hiddenSamples={hidden.length}
            onRestoreSamples={() => {
              setHidden([]);
              writeHiddenSamples([]);
            }}
            onClone={(row) => {
              // A new bot from this one's answers: its own row, Design step 1
              // already answered, every later phase untouched.
              const name = copyName(
                row.name,
                rows.map((other) => other.name),
              );
              state.openProject(cloneDraft(row.draft, name));
              goTo("design");
            }}
            onDelete={(row) => {
              // A deleted bot is gone from the list; if it was the one being
              // worked on, the stages go back to "nothing selected".
              if (isWorking(row, draft)) state.startNew();
              if (row.sample) {
                const next = [...new Set([...hidden, row.id])];
                setHidden(next);
                writeHiddenSamples(next);
              } else if (row.id !== WORKING_ID) {
                state.deleteSaved(row.id);
              }
            }}
          />
        ) : gatedStage ? (
          // Backtest / Dry Run / Deploy / Improve work on one bot: until a
          // designed one is selected, the form is greyed out behind the gate.
          <StageGate
            key={state.generation}
            draft={draft}
            rows={rows}
            current={current}
            onPick={(row) => state.openProject(row.draft)}
            onDesign={() => {
              state.startNew();
              goTo("design");
            }}
            // Improve is about the live bot, not about re-reading the design.
            config={tab !== "improve"}
          >
            <div data-stage={stage}>
              {Stage ? (
                <Stage draft={draft} setDraft={setDraft} goTo={goTo} />
              ) : (
                <Placeholder stage={stage} draft={draft} setDraft={setDraft} goTo={goTo} />
              )}
            </div>
          </StageGate>
        ) : Stage ? (
          <div data-stage={stage} key={state.generation}>
            <Stage draft={draft} setDraft={setDraft} goTo={goTo} />
          </div>
        ) : (
          <Placeholder stage={stage} draft={draft} setDraft={setDraft} goTo={goTo} />
        )}
      </section>

      {/* The lifecycle's way out at the end: back to the catalogue it came from.
          The Improve stage is the other designer's file, so the link lives here. */}
      {stage === "improve" && (
        <p className="mt-4 text-[13px]">
          <Link
            to="/explore"
            className="font-semibold text-[var(--color-primary)] underline-offset-2 hover:underline"
          >
            Back to Learn
          </Link>{" "}
          <span className="text-[var(--color-text-muted)]">
            to find the next thing to run.
          </span>
        </p>
      )}

      <p className="mt-6 text-[11.5px] text-[var(--color-text-muted)]">
        {tab === "projects"
          ? "Pick a bot to carry on with, or start a new one"
          : STAGE_HINT[stage]}
        . Sample data only: nothing here trades, deploys or calls the API.
      </p>
      </div>
    </div>
  );
}
