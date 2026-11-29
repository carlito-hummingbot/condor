/**
 * "Recent activity": what a live bot has been doing, in the assistant's voice.
 *
 * The Dashboard's cards carry the numbers. This is the part a number cannot
 * say — a fill at 14:05, an order that was rejected, two partial fills, the
 * quiet hour that paid for the week, one thing worth changing — so a user can
 * check in now and then and learn something the card above does not repeat.
 *
 * It is a chat: the assistant's avatar, one short opening line, then a real
 * list of one-line bullets, each starting with a plain-word tag (Fill, Error,
 * Issue, Insight, Tip) and an icon from the app's set, so meaning never rests
 * on colour. Times are computed from the render time, so the feed always reads
 * as recent. Older entries sit behind a real expander.
 *
 * No live region: nothing here changes on its own, and reading it out on load
 * would be noise.
 *
 * Showcase only: every line is sample text (`activityData`).
 */

import { useState } from "react";
import {
  ArrowLeftRight,
  CircleAlert,
  Lightbulb,
  Sparkles,
  Square,
  TriangleAlert,
} from "lucide-react";
import { Link } from "react-router-dom";

import { AssistantAvatar, AssistantBubble } from "@/components/chat/assistant";

import { ACTIVITY, stampFor, type ActivityEntry, type ActivityTag } from "./activityData";

const TAGS: Record<ActivityTag, { icon: typeof CircleAlert; tone: string }> = {
  Fill: { icon: ArrowLeftRight, tone: "text-[var(--color-text-muted)]" },
  Error: { icon: CircleAlert, tone: "text-[var(--color-red)]" },
  Issue: { icon: TriangleAlert, tone: "text-[var(--color-yellow)]" },
  Insight: { icon: Lightbulb, tone: "text-[var(--color-primary)]" },
  Tip: { icon: Sparkles, tone: "text-[var(--color-primary)]" },
};

/** The card's own id, the same one Build's Improve link uses. */
const cardId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const BULLET = "flex items-start gap-2 py-1 text-[12.5px] leading-snug";

export function AgentActivity({ bot, stoppedAt }: { bot: string; stoppedAt?: number }) {
  const entries = ACTIVITY[cardId(bot)] ?? [];
  const shown = entries.filter((entry) => !entry.earlier);
  const earlier = entries.filter((entry) => entry.earlier);
  const [open, setOpen] = useState(false);
  // One clock for the whole card, taken when it is drawn: "Today 14:05" and the
  // footer's "just now" then agree. A card's bot never changes under it.
  const [now] = useState(() => new Date());

  const stamp = (entry: ActivityEntry) =>
    stampFor(new Date(now.getTime() - entry.minutesAgo * 60_000), now);

  const row = (entry: ActivityEntry) => {
    const { icon: Icon, tone } = TAGS[entry.tag];
    return (
      <li key={`${entry.tag}-${entry.minutesAgo}`} className={BULLET}>
        <Icon aria-hidden="true" className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${tone}`} />
        <span className="min-w-0 flex-1">
          <span className="font-semibold text-[var(--color-text)]">{entry.tag}</span>{" "}
          <span className="text-[var(--color-text)]">{entry.text}</span>{" "}
          {entry.improve ? (
            <Link
              to={`/build?stage=improve&from=dashboard&item=${encodeURIComponent(cardId(bot))}`}
              className="font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/40 underline-offset-2 hover:decoration-[var(--color-primary)]"
            >
              Open Improve
            </Link>
          ) : null}{" "}
          <span className="whitespace-nowrap text-[11.5px] text-[var(--color-text-muted)]">
            · {stamp(entry)}
          </span>
        </span>
      </li>
    );
  };

  return (
    <section aria-label={`Recent activity for ${bot}`} className="min-w-0">
      {/* One assistant turn: the avatar, then what it says and saw. */}
      <div className="flex gap-2">
        <AssistantAvatar />
        <div className="min-w-0 flex-1">
          <AssistantBubble className="border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]">
            <p>Here&rsquo;s what happened with {bot} lately.</p>
          </AssistantBubble>
          <div className="mt-1">
          <ul className="m-0 list-none p-0">
            {/* A bot the user stopped says so first, in its own words. */}
            {stoppedAt !== undefined && (
              <li className={BULLET}>
                <Square
                  aria-hidden="true"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-[var(--color-text)]">Stopped by you</span>{" "}
                  <span className="whitespace-nowrap text-[11.5px] text-[var(--color-text-muted)]">
                    · {stampFor(new Date(stoppedAt), now)}
                  </span>
                </span>
              </li>
            )}
            {shown.map(row)}
            {open && earlier.map(row)}
          </ul>
          {earlier.length > 0 && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="mt-1 rounded px-1.5 py-0.5 text-[11.5px] font-semibold text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
            >
              {open ? "Hide earlier" : `Show earlier (${earlier.length})`}
            </button>
          )}
          </div>
        </div>
      </div>
      <p className="mt-2 pl-8 text-[11px] text-[var(--color-text-muted)]">
        Updated just now · Sample data
      </p>
    </section>
  );
}
