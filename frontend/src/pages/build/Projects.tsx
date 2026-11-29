/**
 * Build → Projects: the first tab, and the page's front door.
 *
 * One row per bot the user has worked on, with the five stages as status cells
 * so the whole lifecycle of every bot reads at a glance. It is a table because
 * the question it answers is a comparison ("which of these is furthest along?"),
 * and a table keeps the columns lined up for the eye.
 *
 * Every stage cell is a button to that stage for that bot, so the table is not
 * only an overview: it is the fastest way back into one bot's next step. The
 * name opens the bot where it stopped (`nextStage`).
 *
 * The table is wider than a phone. It scrolls inside its own box rather than
 * making the page scroll sideways, and the name column stays put while the
 * stages scroll, so a row is never just a row of statuses with no owner.
 *
 * Showcase only: sample bots are labelled, and nothing here calls the API.
 */

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import { STAGE_LABEL, STAGES } from "./draftStore";
import {
  STAGE_STATE_LABEL,
  STAGE_STATE_MARK,
  isWorking,
  stageStates,
  type Project,
} from "./projectModel";
import type { Draft } from "./types";

const TH =
  "px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]";
const TD = "whitespace-nowrap px-2 py-2 text-[12.5px] text-[var(--color-text)]";

export function Projects({
  rows,
  working,
  onOpen,
  onNew,
}: {
  rows: Project[];
  /** The draft the stages are on, so its row can say so. */
  working: Draft;
  /** Open a bot at the step it stopped on, and make it the one being worked on. */
  onOpen: (row: Project) => void;
  /** Start a fresh Design. */
  onNew: () => void;
}) {
  return (
    <section aria-labelledby="bots-heading" className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id="bots-heading" className="text-[16px] font-semibold text-[var(--color-text)]">
            Bots
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Every bot you have worked on. Open one by its name to carry on where it stopped.
          </p>
        </div>
        <Button onClick={onNew} className="shrink-0">
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          New bot
        </Button>
      </div>

      {rows.length === 0 ? (
        <Card className="mt-3">
          <p className="text-[13px] text-[var(--color-text)]">No bots yet.</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Start with a design: name the bot and say how it trades. Everything after that builds on it.
          </p>
        </Card>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          <table className="w-full min-w-[780px] border-collapse">
            <caption className="sr-only">
              Your bots, with how far each one got in Design, Backtest, Dry Run, Deploy and
              Improve.
            </caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th scope="col" className={`${TH} sticky left-0 z-10 bg-[var(--color-surface)]`}>
                  Name
                </th>
                <th scope="col" className={TH}>
                  Bot type
                </th>
                <th scope="col" className={TH}>
                  Trading Style
                </th>
                <th scope="col" className={TH}>
                  Exchange
                </th>
                <th scope="col" className={TH}>
                  Pairs
                </th>
                {STAGES.map((stage) => (
                  <th key={stage} scope="col" className={`${TH} px-1.5`}>
                    {STAGE_LABEL[stage]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const states = stageStates(row.draft);
                const current = isWorking(row, working);
                return (
                  <tr
                    key={row.id}
                    className="border-b border-[var(--color-border)] last:border-0 align-top"
                  >
                    <th
                      scope="row"
                      className={`${TD} sticky left-0 z-10 bg-[var(--color-surface)] font-normal`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(row)}
                        aria-label={`Open ${row.name}`}
                        className="rounded text-left font-semibold text-[var(--color-text)] underline decoration-[var(--color-text-muted)] underline-offset-2 hover:decoration-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                      >
                        {row.name}
                      </button>
                      {current && (
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-green-strong)]">
                          · Working on
                        </span>
                      )}
                    </th>
                    <td className={TD}>{row.draft.botKind === "agent" ? "Agent" : "Strategy"}</td>
                    <td className={TD}>{row.draft.strategyType ?? "—"}</td>
                    <td className={TD}>{row.draft.exchange ?? "—"}</td>
                    <td className={`${TD} max-w-[130px] whitespace-normal`}>
                      {row.draft.pairsDynamic
                        ? "Dynamic"
                        : row.draft.pairs.length > 0
                          ? row.draft.pairs.join(", ")
                          : "—"}
                    </td>
                    {STAGES.map((stage) => {
                      const state = states[stage];
                      return (
                        <td key={stage} className={`${TD} px-1.5`}>
                          <span
                            className={`inline-flex items-center gap-1 px-1 py-0.5 text-[11px] ${
                              state === "done"
                                ? "font-semibold text-[var(--color-green-strong)]"
                                : state === "in-progress"
                                  ? "font-semibold text-[var(--color-primary)]"
                                  : "text-[var(--color-text-muted)]"
                            }`}
                          >
                            <span aria-hidden="true">{STAGE_STATE_MARK[state]}</span>
                            <span>{STAGE_STATE_LABEL[state]}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
