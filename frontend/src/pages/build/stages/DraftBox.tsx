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

import { DESIGN_STEPS, parsePairs, parseSpreads, spreadsShown, type DesignStepId } from "../sample/designData";
import type { Draft } from "../types";

interface Row {
  /** The step the answer belongs to, which is also where a click goes. */
  step: DesignStepId;
  label: string;
  value: React.ReactNode;
  /** Nothing answered yet: the row reads "Not set yet". */
  empty: boolean;
}

/** The answer rows, in step order, from the draft as it stands. */
function rowsFor(draft: Draft): Row[] {
  const pairs = parsePairs(draft.pairsText).valid;
  const spreads = parseSpreads(draft.spreads).valid;
  const rows: Row[] = [
    {
      step: "starting",
      label: "Bot type",
      value: draft.botKind === "agent" ? "Agent" : draft.botKind === "strategy" ? "Strategy" : null,
      empty: !draft.botKind,
    },
    {
      step: "starting",
      label: "Starting point",
      value: draft.startingPoint === "import" ? "Import" : draft.startingPoint === "scratch" ? "From scratch" : null,
      empty: !draft.startingPoint,
    },
    {
      step: "style",
      label: "Trading Style",
      value: draft.strategyType,
      empty: !draft.strategyType,
    },
    { step: "markets", label: "Exchange", value: draft.exchange, empty: !draft.exchange },
    { step: "markets", label: "Market type", value: draft.marketType, empty: !draft.marketType },
    {
      step: "markets",
      label: "Pairs",
      value: draft.pairsDynamic ? (
        "Dynamic (chosen by the agent)"
      ) : pairs.length > 0 ? (
        <span className="flex flex-wrap justify-end gap-1">
          {pairs.map((pair) => (
            <span
              key={pair}
              className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-1.5 py-0.5 text-[11px]"
            >
              {pair}
            </span>
          ))}
        </span>
      ) : null,
      empty: !draft.pairsDynamic && pairs.length === 0,
    },
  ];

  if (spreadsShown(draft)) {
    rows.push({
      step: "limits",
      label: "Spreads",
      value:
        spreads.length > 0 ? (
          <span className="flex flex-wrap justify-end gap-1">
            {spreads.map((spread) => (
              <span
                key={spread}
                className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-1.5 py-0.5 text-[11px]"
              >
                {spread}%
              </span>
            ))}
          </span>
        ) : null,
      empty: spreads.length === 0,
    });
  }

  rows.push(
    {
      step: "limits",
      label: "Target profit",
      value: draft.targetProfit === null ? null : `${draft.targetProfit}%`,
      empty: draft.targetProfit === null,
    },
    {
      step: "limits",
      label: "Stop loss",
      value: draft.stopLoss === null ? null : `${draft.stopLoss}%`,
      empty: draft.stopLoss === null,
    },
    {
      step: "limits",
      label: "Max positions",
      value:
        draft.maxPositionsMode === "dynamic"
          ? "Dynamic (depends on budget)"
          : draft.maxPositionsMode === "fixed" && draft.maxPositions !== null
            ? `Fixed: ${draft.maxPositions}`
            : null,
      empty: !draft.maxPositionsMode || (draft.maxPositionsMode === "fixed" && draft.maxPositions === null),
    },
  );

  return rows;
}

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
  const rows = rowsFor(draft);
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
