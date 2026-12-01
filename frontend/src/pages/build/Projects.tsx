/**
 * Build → Bots: the first tab, and the page's front door.
 *
 * One row per bot the user has worked on: what it is (name, type, style,
 * exchange, pairs), the phase it is in now, and two small actions — clone it,
 * or delete it. It is a table because the question it answers is a comparison
 * ("which of these is furthest along?"), and a table lines the answers up.
 *
 * A name opens its bot at the phase it is in and makes it the one being worked
 * on; the phase cell says the same stage in a word, so the two never disagree.
 * Nothing else in a row is a control.
 *
 * Cloning copies a bot's Design answers into a new bot and opens it on step 1;
 * deleting asks first, in a real dialog, and can be undone for the seeded
 * samples with "Restore sample bots" while any of them is hidden.
 *
 * The table is wider than a phone: it scrolls inside its own box rather than
 * making the page scroll sideways, and the name column stays put, so a row is
 * never a set of actions with no owner.
 *
 * Showcase only: the seeded samples are labelled on the page, and nothing here
 * calls the API.
 */

import { Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import { BacktestRuns } from "./BacktestRuns";
import { DeleteBotDialog } from "./DeleteBotDialog";
import { DryRunSessions } from "./DryRunSessions";
import { isWorking, phaseOf, type Project } from "./projectModel";
import type { Draft, StageId } from "./types";

const TH =
  "px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]";
const TD = "whitespace-nowrap px-2 py-2 text-[12.5px] text-[var(--color-text)]";
/** A row action: 44 px on a phone, 36 px from `sm` up. */
const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none sm:h-9 sm:w-9";

export function Projects({
  rows,
  working,
  hiddenSamples,
  onOpen,
  onNew,
  onClone,
  onDelete,
  onRestoreSamples,
  onOpenAt,
}: {
  rows: Project[];
  /** The draft the stages are on, so its row can say so. */
  working: Draft;
  /** How many seeded bots this session has hidden, for the Restore line. */
  hiddenSamples: number;
  /** Open a bot at the phase it is in, and make it the one being worked on. */
  onOpen: (row: Project) => void;
  /** Start a fresh Design. */
  onNew: () => void;
  /** A new bot from this one's Design answers. */
  onClone: (row: Project) => void;
  /** Remove it, having asked. */
  onDelete: (row: Project) => void;
  /** Bring the seeded bots back. */
  onRestoreSamples: () => void;
  /** Open one bot at a stage of the lifecycle, from the Dry Run table. */
  onOpenAt: (row: Project, stage: StageId) => void;
}) {
  const [confirming, setConfirming] = useState<Project | null>(null);
  const [status, setStatus] = useState("");
  // Where focus goes once the dialog has closed, by stable id: the opener, the
  // next row's X, or the table itself when the last row went. A ref, not state,
  // so the hand-back is a DOM write in an effect rather than another render.
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    // Still open: nothing to hand back yet.
    if (confirming) return;
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    // Runs after the close (and any removal) has committed, so this is the node
    // that exists now — not the one that had focus when the dialog opened.
    const target =
      document.getElementById(id) ??
      document.getElementById("bots-table") ??
      document.getElementById("bots-heading");
    target?.focus();
  }, [confirming, rows]);

  return (
    <section aria-labelledby="bots-heading" className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          {/* The tab is "Bots" (one of the page's doors) and this table is the
              Design list: every bot, and how far its design got. The id stays
              `bots-heading` because focus returns to it after a delete. */}
          <h2
            id="bots-heading"
            tabIndex={-1}
            className="text-[16px] font-semibold text-[var(--color-text)] focus-visible:outline-none"
          >
            Design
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
        <div
          id="bots-table"
          tabIndex={-1}
          className="mt-3 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
        >
          <table className="w-full min-w-[820px] border-collapse">
            <caption className="sr-only">
              Your bots, the phase each one is in, and the actions for each row.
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
                <th scope="col" className={TH}>
                  Phase
                </th>
                <th scope="col" className={`${TH} text-center`}>
                  Clone
                </th>
                <th scope="col" className={`${TH} text-center`}>
                  Delete
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const phase = phaseOf(row.draft);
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
                    <td className={TD}>
                      {/* The word, a glyph and a colour: never colour alone. */}
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)]">
                        <span aria-hidden="true">›</span>
                        <span>{phase.label}</span>
                      </span>
                      {phase.live && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[var(--color-green-strong)]">
                          Live
                        </span>
                      )}
                    </td>
                    <td className={`${TD} px-1 text-center`}>
                      <button
                        type="button"
                        onClick={() => onClone(row)}
                        aria-label={`Clone ${row.name}`}
                        title="Clone"
                        className={ICON_BUTTON}
                      >
                        <Copy aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </td>
                    <td className={`${TD} px-1 text-center`}>
                      <button
                        type="button"
                        id={`delete-${row.id}`}
                        onClick={() => setConfirming(row)}
                        aria-label={`Delete ${row.name}`}
                        title="Delete"
                        className={`${ICON_BUTTON} hover:text-[var(--color-red)]`}
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {hiddenSamples > 0 && (
        <button
          type="button"
          onClick={onRestoreSamples}
          className="mt-2 rounded text-[11.5px] text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
        >
          Restore sample bots
        </button>
      )}

      {/* One polite line, so a screen reader hears what left the table. */}
      <p role="status" className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
        {status}
      </p>

      {/* In stage order: the Design list, then what each bot did on past
          candles, then its paper sessions on live data. */}
      <BacktestRuns rows={rows} onOpenAt={onOpenAt} />
      <DryRunSessions rows={rows} onOpenAt={onOpenAt} />

      {confirming && (
        <DeleteBotDialog
          name={confirming.name}
          onCancel={() => {
            const opener = confirming.id;
            setConfirming(null);
            focusAfter.current = `delete-${opener}`;
          }}
          onConfirm={() => {
            const index = rows.findIndex((row) => row.id === confirming.id);
            // The row that will sit where this one was, so focus does not fall
            // to the document when it goes.
            const next = rows[index + 1] ?? rows[index - 1] ?? null;
            const name = confirming.name;
            setConfirming(null);
            onDelete(confirming);
            setStatus(`${name} deleted`);
            focusAfter.current = next ? `delete-${next.id}` : "bots-table";
          }}
        />
      )}
    </section>
  );
}
