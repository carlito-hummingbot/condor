/**
 * Which Dashboard layout the person picked: the one the showcase opens with
 * (Dashboard 1) or Dashboard 2, the shorter one built for this demo.
 *
 * Showcase only: it changes which sample cards draw, nothing else. The choice is
 * kept in `localStorage` so a reload holds it, which is all the demo needs.
 */

import { DASHBOARD_STYLE_KEY } from "@/lib/sessionState";

export type DashboardStyle = "dashboard-1" | "dashboard-2";

export interface StyleOption {
  id: DashboardStyle;
  name: string;
  /** One line under the name, in the person's words. */
  note: string;
}

/** The picker's two choices, in order. The first is the default. */
export const DASHBOARD_STYLES: readonly StyleOption[] = [
  { id: "dashboard-1", name: "Dashboard 1", note: "Funds, P&L, BTC meter and news. The default." },
  { id: "dashboard-2", name: "Dashboard 2", note: "Hourly P&L instead of the BTC cards, and a shorter page." },
];

export const DEFAULT_STYLE: DashboardStyle = "dashboard-1";

export function readDashboardStyle(): DashboardStyle {
  try {
    const raw = globalThis.localStorage?.getItem(DASHBOARD_STYLE_KEY);
    return DASHBOARD_STYLES.some((s) => s.id === raw) ? (raw as DashboardStyle) : DEFAULT_STYLE;
  } catch {
    return DEFAULT_STYLE;
  }
}

export function writeDashboardStyle(style: DashboardStyle): void {
  try {
    globalThis.localStorage?.setItem(DASHBOARD_STYLE_KEY, style);
  } catch {
    // A browser with storage off just keeps the default for this visit.
  }
}

/** The option a style id names, for the picker and its trigger label. */
export function styleOption(style: DashboardStyle): StyleOption {
  return DASHBOARD_STYLES.find((s) => s.id === style) ?? DASHBOARD_STYLES[0];
}
