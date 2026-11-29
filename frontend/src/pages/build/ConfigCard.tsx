/**
 * The config card: what the selected bot is, above Backtest, Dry Run and Deploy.
 *
 * The later stages read the draft, but a user arriving at Backtest should not
 * have to remember what they designed. This is the same answer set the "Your
 * draft" box shows beside the wizard — literally the same rows, from
 * `draftAnswerRows` — without the starting point, which is a Design question
 * and not a setting of the bot.
 *
 * One line of label/value pairs on a wide screen; on a phone the card folds
 * behind a Show/Hide button so it does not push the stage's own form below the
 * fold. The state is in the button's `aria-expanded`, and the labels are real
 * `<dt>`s, so the pairs read out as "Trading Style: Market Making".
 */

import { useState } from "react";

import { Badge } from "@/components/ui/Badge";

import { draftAnswerRows } from "./stages/draftRows";
import type { Draft } from "./types";

/** The rows worth repeating to the later stages: everything but the starting point. */
const HIDDEN = new Set(["Starting point"]);

export function ConfigCard({ draft, sample }: { draft: Draft; sample: boolean }) {
  const [open, setOpen] = useState(true);
  const rows = draftAnswerRows(draft, "start").filter((row) => !HIDDEN.has(row.label));

  return (
    <section
      aria-labelledby="config-heading"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="config-heading"
          className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]"
        >
          Designed settings
        </h2>
        <div className="flex items-center gap-2">
          {sample && <Badge tone="primary">Sample data</Badge>}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="config-rows"
            onClick={() => setOpen((value) => !value)}
            className="rounded border border-[var(--color-border)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--color-text)] sm:hidden"
          >
            {open ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <dl
        id="config-rows"
        className={`mt-2 grid-cols-2 gap-x-4 gap-y-1.5 sm:grid sm:grid-cols-3 lg:grid-cols-5 ${
          open ? "grid" : "hidden"
        }`}
      >
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-[10.5px] uppercase tracking-wide text-[var(--color-text-muted)]">
              {row.label}
            </dt>
            <dd className="m-0 break-words text-[12.5px] font-medium text-[var(--color-text)]">
              {row.empty ? (
                <span className="font-normal text-[var(--color-text-muted)]">Not set yet</span>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
