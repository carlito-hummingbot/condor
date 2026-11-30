/** The two components of hide balances: the provider and the masked amount. */
import type { ReactNode } from "react";

import { BALANCE_MASK, HiddenBalances, useHideBalances } from "./balances";

export function BalancesProvider({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return <HiddenBalances.Provider value={hidden}>{children}</HiddenBalances.Provider>;
}

/** A formatted amount: masked while balances are hidden. */
export function Money({ children }: { children: string }) {
  return <>{useHideBalances() ? BALANCE_MASK : children}</>;
}
