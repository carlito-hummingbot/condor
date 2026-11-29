/**
 * "Your draft": the answers so far, beside the Design wizard.
 *
 * The old one-page guide kept this box and it was the easy way to see what had
 * been answered; it comes back here for the five-step wizard, in the same card
 * and the same label/value rows, one row per answer in step order.
 *
 * A row for a step the user has already been through is a button back to that
 * step — the same rule as the progress dots, never forward. The rows of the
 * step on screen are marked (a left border, a marker glyph and `aria-current`,
 * so the highlight is not colour alone).
 *
 * No `aria-live`: the box changes on every keystroke and announcing each one
 * would be noise. `Design` carries the one polite message, when a step changes.
 */

import { Card } from "@/components/ui/Card";

import { DESIGN_STEPS, type DesignStepId } from "../sample/designData";
import type { Draft } from "../types";
import { draftAnswerRows } from "./draftRows";

export function DraftBox({
  draft,
  step,
  onJump,
}: {
  draft: Draft;
  /** The step on screen; its rows are marked. */
  step: DesignStepId;
  /** Go back to a step. Only earlier steps are offered. */
  onJump: (index: number) => void;
}) {
  const rows = draftAnswerRows(draft);
  const current = DESIGN_STEPS.findIndex((s) => s.id === step);

  return (
    <section aria-label="Your draft" className="min-w-0">
      <Card className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-md font-semibold text-[var(--color-text)]">Your draft</h3>
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
            Live
          </span>
        </div>
        <dl className="m-0 mt-3 space-y-1.5">
          {rows.map((row) => {
            const rowStep = DESIGN_STEPS.findIndex((s) => s.id === row.step);
            const isCurrent = row.step === step;
            const canGoBack = rowStep < current;
            const label = (
              <>
                {isCurrent && <span aria-hidden="true">› </span>}
                {row.label}
              </>
            );
            const value = row.empty ? (
              <span className="text-[var(--color-text-muted)]">Not set yet</span>
            ) : (
              row.value
            );
            return (
              <div
                key={row.label}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex items-baseline justify-between gap-3 border-l-2 pl-2 text-[12.5px] ${
                  isCurrent ? "border-[var(--color-primary)]" : "border-transparent"
                }`}
              >
                <dt className={`shrink-0 ${isCurrent ? "font-semibold text-[var(--color-text)]" : "text-[var(--color-text-muted)]"}`}>
                  {canGoBack ? (
                    <button
                      type="button"
                      onClick={() => onJump(rowStep)}
                      aria-label={`Back to step ${rowStep + 1}, ${DESIGN_STEPS[rowStep].title}`}
                      className="text-left underline decoration-[var(--color-border)] underline-offset-2 hover:text-[var(--color-text)] hover:decoration-[var(--color-text-muted)]"
                    >
                      {label}
                    </button>
                  ) : (
                    label
                  )}
                </dt>
                <dd className="m-0 min-w-0 text-right font-medium text-[var(--color-text)]">{value}</dd>
              </div>
            );
          })}
        </dl>
      </Card>
    </section>
  );
}
