/**
 * One bot's card, on the Dashboard page and on the Live Bots page alike.
 *
 * The header says where the bot stands at the top left — a green dot while it
 * runs, a grey dot and "Stopped today 10:15" once it does not — and the top right
 * carries the one thing to do with it: stop it while it runs, or open it in
 * Build's Improve stage once it is stopped. Under the name, two chips say what it
 * is: a tinted type chip with an icon (Agent or Strategy) and a neutral chip with
 * its Trading Style, both words from the Design stage's own vocabulary.
 *
 * The body is the caller's: the Dashboard's numbers by trading style, or the Live
 * Bots page's activity feed. A stopped card is drawn muted, with no live indicator.
 */

import { Ban, Rocket, Wand2 } from "lucide-react";
import { Link } from "react-router-dom";

import { BotChips } from "@/components/ui/BotChips";

import type { AgentCard } from "./sampleData";
import { AgentActivity } from "./AgentActivity";
import { LiveBotCardBody } from "./LiveBotCardBody";
import { cardId, stoppedLabel } from "./stoppedBots";

/** The underlined text link both stopped-card controls use. */
const LINK =
  "inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11.5px] font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/40 underline-offset-2 hover:decoration-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

export function BotCard({
  agent,
  feed = false,
  stoppedAt,
  onStop,
}: {
  agent: AgentCard;
  /** Live Bots page: an activity feed instead of the Dashboard's numbers. */
  feed?: boolean;
  /** Set when the bot is stopped: when, in epoch milliseconds. */
  stoppedAt?: number;
  /**
   * Stop this bot. Only the bot-status page offers it, so this is what puts the
   * button on the card at all: the Dashboard page passes nothing, and its cards
   * have nothing at the top right.
   */
  onStop?: (agent: AgentCard) => void;
}) {
  const stopped = stoppedAt !== undefined;
  const now = new Date();

  return (
    <article
      data-dash-card=""
      className={`relative flex h-full min-w-0 flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 pb-2 pt-4 ${
        stopped ? "opacity-75" : ""
      }`}
    >
      {/* Top left: live or stopped. Top right: stop it, or improve it. */}
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
          <span
            role="img"
            aria-label={stopped ? "Stopped" : "Live"}
            className={`h-[9px] w-[9px] shrink-0 rounded-full ${
              stopped
                ? "bg-[var(--color-text-muted)]/70"
                : "bg-[var(--color-green)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-green)_26%,transparent)]"
            }`}
          />
          {stopped ? stoppedLabel(stoppedAt, now) : "Live"}
        </span>
        {stopped ? (
          /* Two ways on from a stopped bot, both underlined: improve it, or take
             it back through Deploy. Showcase only: the links go to Build, and
             nothing here deploys anything. */
          <span className="flex shrink-0 items-center gap-2.5">
            <Link
              to={`/build?stage=improve&from=dashboard&item=${encodeURIComponent(cardId(agent.title))}`}
              aria-label={`Improve ${agent.title}`}
              className={LINK}
            >
              <Wand2 aria-hidden="true" className="h-3.5 w-3.5" />
              Improve
            </Link>
            <Link
              to={`/build?stage=deploy&from=dashboard&item=${encodeURIComponent(cardId(agent.title))}`}
              aria-label={`Re-deploy ${agent.title}`}
              className={LINK}
            >
              <Rocket aria-hidden="true" className="h-3.5 w-3.5" />
              Re-deploy
            </Link>
          </span>
        ) : onStop ? (
          <button
            type="button"
            data-stop={cardId(agent.title)}
            onClick={() => onStop?.(agent)}
            aria-label={`Stop ${agent.title}`}
            title="Stop"
            /* Red at rest, so the one control on a live card reads as a stop
               before it is hovered; the tint on hover lifts it further, and the
               label and tooltip mean the colour is never the only signal. */
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-semibold text-[var(--color-red)] hover:bg-[var(--color-red)]/10 focus-visible:ring-2 focus-visible:ring-[var(--color-red)]/60 focus-visible:outline-none sm:h-9"
          >
            <Ban aria-hidden="true" className="h-4 w-4" />
            Stop
          </button>
        ) : null}
      </div>

      <h3 className="text-center text-[19px] font-bold tracking-tight">{agent.title}</h3>
      {/* What the bot is, in one line: a tinted type chip and a plain style chip.
          Static labels, not controls; the pair's name is on the group, so a
          reader hears "Agent, Market Making" rather than two loose words. */}
      <BotChips kind={agent.botKind} style={agent.strategyType} className="mb-2" />

      {/* The Live Bots page shows what happened, not the numbers the Dashboard
          already carries: same header, an activity feed instead of the body. */}
      {feed ? (
        <div className="pb-2">
          <AgentActivity bot={agent.title} stoppedAt={stoppedAt} />
        </div>
      ) : (
        <LiveBotCardBody
          strategyType={agent.strategyType}
          exchange={agent.subtitle}
          pair={agent.pair}
          volume={agent.volume}
          agentStarted={agent.agentStarted}
          totalRuntime={agent.totalRuntime}
          pnl={agent.pnl}
          pnlPct={agent.pnlPct}
          realized={agent.realized}
          unrealized={agent.unrealized}
          filledOrders={agent.filledOrders}
          pnlSeries={agent.pnlSeries}
          mm={agent.mm}
          lp={agent.lp}
          directional={agent.directional}
        />
      )}
    </article>
  );
}
