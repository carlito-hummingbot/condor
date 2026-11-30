/**
 * Hide balances: the mask, where the choice is kept, and the one context every
 * Dashboard tab reads it from.
 *
 * The choice lives in `localStorage` under a key declared in `lib/sessionState`
 * and is read once by the Dashboard, which hands it down through this context so
 * no page has to know where it is kept. `<Money>` (in `Money.tsx`) is what masks
 * a formatted amount, with a fixed width so a hidden page does not jump when it
 * is toggled.
 *
 * Market prices are not balances and are never masked: BTC, the price axis of a
 * coin chart, Fear and Greed, Sentiments and News all keep their numbers.
 */

import { createContext, useContext } from "react";

import { DASHBOARD_HIDE_BALANCES_KEY } from "@/lib/sessionState";

/** The one mask every hidden amount shows. Wide enough for six digits. */
export const BALANCE_MASK = "$ ••••••";

/** What a reader hears instead of a hidden amount. */
export const BALANCE_MASKED = "Amount hidden";

/** True while balances are hidden; the Dashboard provides it. */
export const HiddenBalances = createContext(false);

export function useHideBalances(): boolean {
  return useContext(HiddenBalances);
}

/** The text an aria label should carry for an amount, hidden or not. */
export function balanceText(text: string, hidden: boolean): string {
  return hidden ? BALANCE_MASKED : text;
}

export function readHideBalances(): boolean {
  try {
    return globalThis.localStorage?.getItem(DASHBOARD_HIDE_BALANCES_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeHideBalances(hidden: boolean): void {
  try {
    globalThis.localStorage?.setItem(DASHBOARD_HIDE_BALANCES_KEY, String(hidden));
  } catch {
    // A browser with storage off keeps the choice for this visit only.
  }
}
