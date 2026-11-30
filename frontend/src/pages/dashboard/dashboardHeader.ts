/**
 * The Dashboard 2 header: the circle beside the title, and the title and name a
 * person changed there.
 *
 * Showcase only. There is no upload and no profile write: the choices live in
 * `localStorage` under a key declared in `lib/sessionState`, so they survive a
 * reload, and an empty title or name means "use the one from the account".
 */

import { DASHBOARD_HEADER_KEY } from "@/lib/sessionState";

/** Which picture the circle shows. The two logos are the app's own images. */
export type AvatarId = "logo" | "condor" | "initials";

export interface HeaderEdits {
  avatar: AvatarId;
  /** Empty: keep the account's Dashboard title. */
  title: string;
  /** Empty: keep the account's display name. */
  name: string;
}

export const AVATARS: readonly { id: AvatarId; label: string; src?: string }[] = [
  { id: "logo", label: "Hummingbird", src: "/hummingbot-logo.png" },
  { id: "condor", label: "Condor", src: "/condor.png" },
  { id: "initials", label: "Initials" },
];

export const DEFAULT_HEADER: HeaderEdits = { avatar: "logo", title: "", name: "" };

/** The longest title and name the header will hold, in characters. */
export const HEADER_MAX = 40;

export function readHeaderEdits(): HeaderEdits {
  try {
    const raw = globalThis.localStorage?.getItem(DASHBOARD_HEADER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_HEADER;
    const row = parsed as Record<string, unknown>;
    const avatar = AVATARS.some((a) => a.id === row.avatar) ? (row.avatar as AvatarId) : DEFAULT_HEADER.avatar;
    return {
      avatar,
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

/** The image an avatar id draws, or undefined when it shows initials instead. */
export function avatarSrc(avatar: AvatarId): string | undefined {
  return AVATARS.find((a) => a.id === avatar)?.src;
}
