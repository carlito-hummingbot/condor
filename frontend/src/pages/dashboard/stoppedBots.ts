/**
 * The Dashboard's stopped bots: which ones the user stopped, and when.
 *
 * Stopping is a showcase gesture — nothing is really stopped, no order is
 * cancelled — but the state is real for the session: it lives in
 * `sessionStorage` under a key declared in `lib/sessionState`, so a bot stays
 * stopped across navigation and a reload, and a new tab starts the demo fresh.
 *
 * One bot starts stopped (`Range Grid v3`, one of Build's samples) so the
 * section has something in it on first view; the user's own stops join it, and
 * "Restart sample bots" removes only theirs.
 */

import { DASHBOARD_STOPPED_BOTS_KEY } from "@/lib/sessionState";

import { stampFor } from "./activityData";

export interface StoppedBot {
  /** The card's own id: the same slug Build's entry links use. */
  id: string;
  /** When it was stopped, in epoch milliseconds (sample data: nothing stopped). */
  stoppedAt: number;
}

/** The bot the showcase starts with already stopped. */
export const SEEDED_STOPPED_ID = "range-grid-v3";

/** The card id for a bot's title: "Range Grid v3" → "range-grid-v3". */
export function cardId(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function readStoppedBots(): StoppedBot[] {
  try {
    const raw = globalThis.sessionStorage?.getItem(DASHBOARD_STOPPED_BOTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is StoppedBot =>
        typeof row === "object" &&
        row !== null &&
        typeof (row as StoppedBot).id === "string" &&
        typeof (row as StoppedBot).stoppedAt === "number",
    );
  } catch {
    // A browser with storage off still gets a working demo.
    return [];
  }
}

export function writeStoppedBots(list: readonly StoppedBot[]): void {
  try {
    globalThis.sessionStorage?.setItem(DASHBOARD_STOPPED_BOTS_KEY, JSON.stringify(list));
  } catch {
    // Ignored: see `readStoppedBots`.
  }
}

/** Yesterday evening, relative to now: the seeded bot's stop time. */
export function seededStoppedAt(now: Date): number {
  const at = new Date(now);
  at.setDate(at.getDate() - 1);
  at.setHours(18, 20, 0, 0);
  return at.getTime();
}

/**
 * Everything stopped, the seeded bot first and then the user's own, newest
 * first — the order both sections show.
 */
export function stoppedList(user: readonly StoppedBot[], now: Date): StoppedBot[] {
  const own = user
    .filter((row) => row.id !== SEEDED_STOPPED_ID)
    .slice()
    .sort((a, b) => b.stoppedAt - a.stoppedAt);
  return [{ id: SEEDED_STOPPED_ID, stoppedAt: seededStoppedAt(now) }, ...own];
}

/** "Stopped today 10:15", "Stopped yesterday 18:20", "Stopped Nov 27 09:12". */
export function stoppedLabel(stoppedAt: number, now: Date): string {
  const stamp = stampFor(new Date(stoppedAt), now);
  return `Stopped ${stamp.charAt(0).toLowerCase()}${stamp.slice(1)}`;
}
