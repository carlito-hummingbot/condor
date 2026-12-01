/**
 * The two bot sections the Dashboard and its Live Bots page share: the grid of
 * running bots, and the grid of stopped ones underneath.
 *
 * Both pages draw the same cards from the same sample bots and the same stopped
 * state, so the sections live here rather than twice in `Dashboard`. The page
 * keeps its own heading row (the Dashboard's `Live Bots` with its running count;
 * the Live Bots page's header with its badge and line) and hands the grid in
 * below it.
 *
 * Nothing here is a feed or a socket: stopping is a showcase gesture, kept for
 * the session in `stoppedBots`.
 */

import { RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";

import type { AgentCard } from "./sampleData";
import { BotCard } from "./BotCard";

/** The running bots, newest look: a wrapped grid of cards. */
export function LiveBotsGrid({
  agents,
  feed,
  onStop,
  stoppedHref,
}: {
  agents: readonly AgentCard[];
  /** The Live Bots page: the cards carry the activity feed. */
  feed?: boolean;
  onStop?: (agent: AgentCard) => void;
  /**
   * Where this section's page keeps the stopped bots. The Dashboard page hides
   * that section, so its empty state offers the way to it; the Live Bots page
   * has the section right below and needs no link.
   */
  stoppedHref?: string;
}) {
  if (agents.length === 0) {
    return (
      <div>
        <p className="text-[13px] text-[var(--color-text-muted)]">No live bots running.</p>
        {stoppedHref && (
          <Link
            to={stoppedHref}
            className="mt-1 inline-block text-[12.5px] font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/40 underline-offset-2 hover:decoration-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
          >
            See stopped bots
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {agents.map((agent) => (
        <BotCard key={agent.title} agent={agent} feed={feed} onStop={onStop} />
      ))}
    </div>
  );
}

/**
 * The stopped bots, under the running ones: the same cards, muted, each with the
 * time it stopped and a way into Build's Improve stage.
 *
 * "Restart sample bots" appears only while there is a bot the *user* stopped —
 * the one the showcase starts stopped stays stopped, since it is sample data and
 * not a choice anyone made.
 */
export function StoppedBotsSection({
  stopped,
  feed,
  now,
  canRestart,
  onRestart,
}: {
  /** The stopped bots, oldest first, with when each stopped. */
  stopped: readonly { agent: AgentCard; stoppedAt: number }[];
  feed?: boolean;
  /** The clock the stop times are read against (once, when the page drew). */
  now: Date;
  /** True while any bot the user stopped is in the list. */
  canRestart: boolean;
  onRestart: () => void;
}) {
  return (
    <section aria-label="Stopped bots" className="mt-6">
      <div className="mb-2.5 flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">Stopped Bots</h2>
        <span className="rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
          {stopped.length} stopped
        </span>
      </div>

      {stopped.length === 0 ? (
        <p className="text-[13px] text-[var(--color-text-muted)]">
          No stopped bots. Bots you stop will appear here.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {stopped.map(({ agent, stoppedAt }) => (
            <BotCard
              key={agent.title}
              agent={agent}
              feed={feed}
              stoppedAt={stoppedAt}
            />
          ))}
        </div>
      )}

      {canRestart && (
        <button
          type="button"
          onClick={onRestart}
          title="Restarts the bots you stopped in this session"
          className="mt-2 inline-flex items-center gap-1.5 rounded px-1 py-0.5 text-[11.5px] text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
        >
          <RotateCcw aria-hidden="true" className="h-3 w-3" />
          Restart sample bots
        </button>
      )}

      <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
        Nothing is stopped for real.
      </p>
      {/* The time labels are read against a clock taken when the page drew. */}
      <span className="hidden">{now.toISOString()}</span>
    </section>
  );
}
