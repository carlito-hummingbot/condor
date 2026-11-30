/**
 * What a bot is, in two chips: the tinted Agent or Strategy chip with its icon,
 * and the neutral chip with its Trading Style. Both words come from the Design
 * stage's own vocabulary (`pages/build/types.ts`).
 *
 * One component for every card that shows them, so the Dashboard's Live Bots
 * cards and Learn's Live Bots and Bots Hub cards cannot drift: the Dashboard
 * moved its local pair here unchanged.
 *
 * `BotChips` is the pair with one accessible name, "Agent, Market Making", so a
 * reader hears the two words as one description rather than two loose labels.
 */

import { Bot, SlidersHorizontal } from "lucide-react";

import type { BotKind, StrategyType } from "@/pages/build/types";

const KIND_LABEL: Record<BotKind, string> = { agent: "Agent", strategy: "Strategy" };

/** The tinted kind chip: gold tint, rounded, with the Bot or Sliders icon. */
export function BotKindChip({ kind, className = "" }: { kind: BotKind; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-bot-chip="kind"
      className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)] ${className}`}
    >
      {kind === "agent" ? <Bot className="h-3 w-3" /> : <SlidersHorizontal className="h-3 w-3" />}
      {KIND_LABEL[kind]}
    </span>
  );
}

/** The neutral Trading Style chip beside it. The label is the signal, not the colour. */
export function BotStyleChip({ style, className = "" }: { style: StrategyType; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-bot-chip="style"
      className={`inline-flex items-center rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)] ${className}`}
    >
      {style}
    </span>
  );
}

/**
 * The pair, centred by default. `className` carries the caller's margin and
 * alignment, so a card keeps its own layout.
 */
export function BotChips({
  kind,
  style,
  className = "",
  align = "center",
}: {
  kind: BotKind;
  style: StrategyType;
  className?: string;
  align?: "center" | "start";
}) {
  return (
    <div
      role="group"
      aria-label={`${KIND_LABEL[kind]}, ${style}`}
      className={`flex flex-wrap items-center gap-1.5 ${align === "center" ? "justify-center" : ""} ${className}`}
    >
      <BotKindChip kind={kind} />
      <BotStyleChip style={style} />
    </div>
  );
}
