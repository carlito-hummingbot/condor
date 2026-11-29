/**
 * The answer rows of "Your draft", as data.
 *
 * They are built here rather than in `DraftBox` because two places show the
 * same answers: the box beside the Design wizard, and the config card above
 * Backtest / Dry Run / Deploy. One list, one order, one wording.
 */

import {
  parsePairs,
  parseSpreads,
  spreadsShown,
  type DesignStepId,
} from "../sample/designData";
import type { Draft } from "../types";

export interface DraftRow {
  /** The step the answer belongs to, which is also where a click goes. */
  step: DesignStepId;
  label: string;
  value: React.ReactNode;
  /** Nothing answered yet: the row reads "Not set yet". */
  empty: boolean;
}

/**
 * The answer rows, in step order, from the draft as it stands. Exported so the
 * config card above Backtest / Dry Run / Deploy shows the same answers, in the
 * same order, as the box beside the wizard — one rule, two places.
 */
export function draftAnswerRows(
  draft: Draft,
  /** The box pads its values to the right; a tight grid reads better flush left. */
  chips: "end" | "start" = "end",
): DraftRow[] {
  const pairs = parsePairs(draft.pairsText).valid;
  const spreads = parseSpreads(draft.spreads).valid;
  const chipRow = chips === "end" ? "justify-end" : "justify-start";
  const rows: DraftRow[] = [
    {
      step: "starting",
      label: "Starting point",
      value: draft.startingPoint === "import" ? "Import" : draft.startingPoint === "scratch" ? "From scratch" : null,
      empty: !draft.startingPoint,
    },
    {
      step: "style",
      label: "Bot type",
      value: draft.botKind === "agent" ? "Agent" : draft.botKind === "strategy" ? "Strategy" : null,
      empty: !draft.botKind,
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
        <span className={`flex flex-wrap gap-1 ${chipRow}`}>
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
          <span className={`flex flex-wrap gap-1 ${chipRow}`}>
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
