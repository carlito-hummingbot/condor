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
  /** The person's own picture, as a small data URL, or empty for the logo. */
  avatarImage: string;
  /** Empty: keep the account's Dashboard title. */
  title: string;
  /** Empty: keep the account's display name. */
  name: string;
}

export const DEFAULT_HEADER: HeaderEdits = { showAvatar: true, avatarImage: "", title: "", name: "" };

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
      // Only a picture this panel wrote is used: an image data URL, nothing else.
      avatarImage:
        typeof row.avatarImage === "string" && row.avatarImage.startsWith("data:image/")
          ? row.avatarImage
          : "",
      title: typeof row.title === "string" ? row.title.slice(0, HEADER_MAX) : "",
      name: typeof row.name === "string" ? row.name.slice(0, HEADER_MAX) : "",
    };
  } catch {
    return DEFAULT_HEADER;
  }
}

/** Writes the record. False when the browser refused it, which an uploaded
 *  picture can cause by filling the storage, so the panel can say so. */
export function writeHeaderEdits(edits: HeaderEdits): boolean {
  try {
    globalThis.localStorage?.setItem(DASHBOARD_HEADER_KEY, JSON.stringify(edits));
    return true;
  } catch {
    return false;
  }
}
