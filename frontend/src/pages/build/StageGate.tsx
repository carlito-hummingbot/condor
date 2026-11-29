/**
 * The gate around Backtest, Dry Run, Deploy and Improve.
 *
 * These four stages all work on one bot, and there is nothing useful to say
 * before a bot exists: a backtest needs a design to replay, a dry run needs
 * something to rehearse, and Improve is about a live bot. So the form stays on
 * screen — the process is the interesting part, and hiding it teaches nothing —
 * but it is greyed out and inert until a designed bot is selected.
 *
 * One rule only: a bot whose Design is finished (`designComplete`, the
 * wizard's own test) is selected. No stage requires the one before it; a user
 * may jump anywhere the demo wants to go.
 *
 * Three states, in order:
 * 1. no designed bot anywhere → "Pick or design a bot first." and one button;
 * 2. designed bots, none selected → "Choose a bot to start." and the picker;
 * 3. a designed bot selected → its designed settings, then the stage, live.
 *
 * The greyed form is not tabbable and is hidden from assistive technology by
 * `inert`, with `aria-disabled` saying why, so a screen reader is not walked
 * through controls that cannot be used.
 *
 * It lives in the shell rather than in each stage file, so the four stages keep
 * their own contents and the rule is written once.
 */

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

import { ConfigCard } from "./ConfigCard";
import { designComplete, designedOnly, type Project } from "./projectModel";
import { ProjectPicker } from "./ProjectPicker";
import type { Draft } from "./types";

export function StageGate({
  draft,
  rows,
  current,
  onPick,
  onDesign,
  config = true,
  children,
}: {
  /** The draft the stages are on: the selected bot. */
  draft: Draft;
  /** Every bot on the Bots page: the picker offers the designed ones. */
  rows: Project[];
  /** The row for the selected bot, when there is one. */
  current: Project | null;
  onPick: (row: Project) => void;
  /** Start a fresh Design. */
  onDesign: () => void;
  /** Show the designed settings above the stage (not for Improve). */
  config?: boolean;
  /** The stage's own form. */
  children: ReactNode;
}) {
  const ready = designComplete(draft);
  const designed = designedOnly(rows);

  if (ready) {
    return (
      <div className="min-w-0 space-y-3">
        {config && <ConfigCard draft={draft} sample={Boolean(current?.sample)} />}
        {children}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/8 px-3 py-2">
        {designed.length === 0 ? (
          <>
            <p className="min-w-0 text-[13px] text-[var(--color-text)]">
              <strong className="font-semibold">Pick or design a bot first.</strong>{" "}
              <span className="text-[var(--color-text-muted)]">
                This stage works on one bot, so it needs a design to start from.
              </span>
            </p>
            <Button variant="primary" size="sm" onClick={onDesign} className="ml-auto shrink-0">
              Design a bot
            </Button>
          </>
        ) : (
          <div className="min-w-0">
            <p className="text-[13px] text-[var(--color-text)]">
              <strong className="font-semibold">Choose a bot to start.</strong>{" "}
              <span className="text-[var(--color-text-muted)]">
                {designed.length} designed {designed.length === 1 ? "bot is" : "bots are"} ready.
              </span>
            </p>
            <div className="mt-2">
              {/* The list is the one control a stage keeps: it is how a user
                  with nothing selected picks a bot. Starting a new one, or
                  switching a selected one, belongs to the Bots page. */}
              <ProjectPicker rows={designed} current={current} onPick={onPick} />
            </div>
          </div>
        )}
      </div>

      {/* The default form, so the process is visible — greyed, untabbable, and
          out of the accessibility tree until a bot is chosen. */}
      <div
        data-gated="true"
        inert
        aria-disabled="true"
        className="pointer-events-none mt-3 select-none opacity-45"
      >
        <Badge tone="neutral" className="mb-2">
          Not active yet
        </Badge>
        {children}
      </div>
    </div>
  );
}
