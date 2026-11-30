/**
 * The Dashboard header: whether the circle shows beside the title, and the title
 * and name a person changed there.
 *
 * Showcase only. There is no upload and no profile write: the choices live in
 * `localStorage` under a key declared in `lib/sessionState`, so they survive a
 * reload, and an empty title or name means "use the one from the account".
 *
 * The circle always shows the Hummingbird logo; the only choice about it is
 * whether it is there at all. Records written by the earlier version held an
 * `avatar` id ("logo", "condor" or "initials") instead of `showAvatar`; those
 * read as shown, so an old saved value never breaks the page.
 */

import { DASHBOARD_HEADER_KEY } from "@/lib/sessionState";

/** The one picture the circle shows. */
export const AVATAR_SRC = "/hummingbot-logo.png";

export interface HeaderEdits {
  /** False hides the circle in both layouts. */
  showAvatar: boolean;
  /** Empty: keep the account's Dashboard title. */
  title: string;
  /** Empty: keep the account's display name. */
  name: string;
}

export const DEFAULT_HEADER: HeaderEdits = { showAvatar: true, title: "", name: "" };

/** The longest title and name the header will hold, in characters. */
export const HEADER_MAX = 40;

export function readHeaderEdits(): HeaderEdits {
  try {
    const raw = globalThis.localStorage?.getItem(DASHBOARD_HEADER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_HEADER;
    const row = parsed as Record<string, unknown>;
    return {
      // Only an explicit false hides it: an older record's `avatar` id, and any
      // value that is not a boolean, read as shown.
      showAvatar: row.showAvatar !== false,
      title: typeof row.title === "string" ? row.title.slice(0, HEADER_MAX) : "",
      name: typeof row.name === "string" ? row.name.slice(0, HEADER_MAX) : "",
    };
  } catch {
    return DEFAULT_HEADER;
  }
}

export function writeHeaderEdits(edits: HeaderEdits): void {
  try {
    globalThis.localStorage?.setItem(DASHBOARD_HEADER_KEY, JSON.stringify(edits));
  } catch {
    // A browser with storage off keeps the header for this visit only.
  }
}
