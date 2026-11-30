/**
 * Dashboard layouts: which cards a Dashboard shows and in what order.
 *
 * A layout belongs to a style, because the two styles have different cards: it
 * only chooses among the cards that style already draws. The style picks the
 * look and the set of cards; the layout picks which of them are shown and where.
 *
 * "Default" is built in and never stored; a saved layout is a named list of the
 * card ids in order plus the ones switched off. A card that is not mentioned at
 * all (one added to the page later) is drawn at the end, shown, so an old layout
 * never hides something new.
 *
 * Showcase only: the records live in `localStorage` under a key declared in
 * `lib/sessionState`.
 */

import { DASHBOARD_LAYOUTS_KEY } from "@/lib/sessionState";

import type { DashboardStyle } from "./dashboardStyle";

export interface DashboardCard {
  id: string;
  name: string;
}

/** The cards each style draws on the Dashboard tab, in their default order. */
export const STYLE_CARDS: Record<DashboardStyle, readonly DashboardCard[]> = {
  "dashboard-1": [
    { id: "funds", name: "Combined Funds" },
    { id: "pnl", name: "Combined P&L" },
    { id: "meter", name: "BTC Meter" },
    { id: "timeframes", name: "BTC Price Timeframes" },
    { id: "daily", name: "Daily P&L (Combined)" },
    { id: "hourly", name: "Hourly P&L (Combined)" },
    { id: "btc-hourly", name: "BTC Hourly" },
    { id: "news", name: "Top News" },
    { id: "live-bots", name: "Live Bots" },
  ],
  "dashboard-2": [
    { id: "funds", name: "Combined Funds" },
    { id: "pnl", name: "Combined P&L" },
    { id: "hourly", name: "Hourly P&L (Combined)" },
    { id: "live-bots", name: "Live Bots" },
  ],
};

export const DEFAULT_LAYOUT_ID = "default";
export const DEFAULT_LAYOUT_NAME = "Default";
export const LAYOUT_NAME_MAX = 30;

export interface SavedLayout {
  id: string;
  name: string;
  style: DashboardStyle;
  /** The card ids in the order they are drawn. */
  order: string[];
  /** The card ids switched off. */
  hidden: string[];
}

export interface LayoutStore {
  /** The layout last saved for each style; "default" when none was chosen. */
  active: Record<DashboardStyle, string>;
  layouts: SavedLayout[];
}

export const DEFAULT_STORE: LayoutStore = {
  active: { "dashboard-1": DEFAULT_LAYOUT_ID, "dashboard-2": DEFAULT_LAYOUT_ID },
  layouts: [],
};

/** What the page draws: the order to follow and what to leave out. */
export interface LayoutView {
  order: string[];
  hidden: string[];
}

/** The cards of a style, in their default order. */
export function defaultView(style: DashboardStyle): LayoutView {
  return { order: STYLE_CARDS[style].map((card) => card.id), hidden: [] };
}

/** The card a layout's stored id names, or undefined when the id is unknown. */
function knownCards(style: DashboardStyle): Set<string> {
  return new Set(STYLE_CARDS[style].map((card) => card.id));
}

/**
 * The order and hidden list to draw. Unknown ids are dropped, and a card the
 * layout does not mention is added at the end, shown.
 */
export function viewFor(style: DashboardStyle, layout: LayoutView | null): LayoutView {
  const known = knownCards(style);
  const base = layout ?? defaultView(style);
  const order = base.order.filter((id) => known.has(id));
  for (const card of STYLE_CARDS[style]) {
    if (!order.includes(card.id)) order.push(card.id);
  }
  const hidden = base.hidden.filter((id) => known.has(id) && order.includes(id));
  return { order, hidden };
}

/** The layouts saved for one style, oldest first. */
export function layoutsFor(store: LayoutStore, style: DashboardStyle): SavedLayout[] {
  return store.layouts.filter((layout) => layout.style === style);
}

/** The layout a style is pointing at, or null for Default. */
export function activeLayout(store: LayoutStore, style: DashboardStyle): SavedLayout | null {
  const id = store.active[style] ?? DEFAULT_LAYOUT_ID;
  return store.layouts.find((layout) => layout.id === id && layout.style === style) ?? null;
}

/** What a style should draw with the given store. */
export function viewForStore(store: LayoutStore, style: DashboardStyle): LayoutView {
  const layout = activeLayout(store, style);
  return viewFor(style, layout ? { order: layout.order, hidden: layout.hidden } : null);
}

/** Why a layout name cannot be used, or null when it can. */
export function nameProblem(
  name: unknown,
  style: DashboardStyle,
  store: LayoutStore,
  ignoreId?: string,
): string | null {
  // Anything that is not a real string, and the words a scripted fill tends to
  // leave behind, are refused as if the field were empty.
  if (typeof name !== "string") return "Give the layout a name.";
  const trimmed = name.trim();
  if (!trimmed) return "Give the layout a name.";
  if (trimmed === "undefined" || trimmed === "null") return "Give the layout a name.";
  if (trimmed.length > LAYOUT_NAME_MAX) return `Keep the name to ${LAYOUT_NAME_MAX} characters or fewer.`;
  if (trimmed.toLowerCase() === DEFAULT_LAYOUT_NAME.toLowerCase()) return "Default is already taken.";
  const clash = layoutsFor(store, style).some(
    (layout) => layout.id !== ignoreId && layout.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  return clash ? "That name is already used." : null;
}

/** A short id for a new layout, unique among the saved ones. */
export function newLayoutId(store: LayoutStore): string {
  let n = store.layouts.length + 1;
  while (store.layouts.some((layout) => layout.id === `layout-${n}`)) n += 1;
  return `layout-${n}`;
}

/** A new store with the layout added, or replaced when its id already exists. */
export function withLayout(store: LayoutStore, layout: SavedLayout): LayoutStore {
  const layouts = store.layouts.some((row) => row.id === layout.id)
    ? store.layouts.map((row) => (row.id === layout.id ? layout : row))
    : [...store.layouts, layout];
  return { ...store, layouts };
}

/** A new store without the layout; a style pointing at it falls back to Default. */
export function withoutLayout(store: LayoutStore, id: string): LayoutStore {
  const gone = store.layouts.find((layout) => layout.id === id);
  return {
    layouts: store.layouts.filter((layout) => layout.id !== id),
    active: {
      ...store.active,
      ...(gone && store.active[gone.style] === id ? { [gone.style]: DEFAULT_LAYOUT_ID } : {}),
    },
  };
}

/** A new store with a style pointing at a layout. */
export function withActive(store: LayoutStore, style: DashboardStyle, id: string): LayoutStore {
  return { ...store, active: { ...store.active, [style]: id } };
}

/** Move one card in an order by a step, keeping it in place at the ends. */
export function moveCard(order: readonly string[], id: string, step: -1 | 1): string[] {
  const at = order.indexOf(id);
  const to = at + step;
  if (at < 0 || to < 0 || to >= order.length) return [...order];
  const next = [...order];
  next[at] = order[to];
  next[to] = order[at];
  return next;
}

// ---- storage ------------------------------------------------------------

function isStyle(value: unknown): value is DashboardStyle {
  return value === "dashboard-1" || value === "dashboard-2";
}

function isLayout(value: unknown): value is SavedLayout {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.name === "string" &&
    isStyle(row.style) &&
    Array.isArray(row.order) &&
    row.order.every((id) => typeof id === "string") &&
    Array.isArray(row.hidden) &&
    row.hidden.every((id) => typeof id === "string")
  );
}

/** Reads the store; anything unreadable falls back to Default for both styles. */
export function readLayouts(): LayoutStore {
  try {
    const raw = globalThis.localStorage?.getItem(DASHBOARD_LAYOUTS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_STORE;
    const row = parsed as Record<string, unknown>;
    const layouts = Array.isArray(row.layouts) ? row.layouts.filter(isLayout) : [];
    const activeRow = typeof row.active === "object" && row.active !== null ? (row.active as Record<string, unknown>) : {};
    const active = {
      "dashboard-1": typeof activeRow["dashboard-1"] === "string" ? (activeRow["dashboard-1"] as string) : DEFAULT_LAYOUT_ID,
      "dashboard-2": typeof activeRow["dashboard-2"] === "string" ? (activeRow["dashboard-2"] as string) : DEFAULT_LAYOUT_ID,
    };
    return { active, layouts };
  } catch {
    return DEFAULT_STORE;
  }
}

/** Writes the store. False when the browser refused it, so the panel can say so. */
export function writeLayouts(store: LayoutStore): boolean {
  try {
    globalThis.localStorage?.setItem(DASHBOARD_LAYOUTS_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
