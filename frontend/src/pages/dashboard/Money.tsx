/** The two components of hide balances: the provider and the masked amount. */
import type { ReactNode } from "react";

import { BALANCE_MASK, HiddenBalances, useHideBalances } from "./balances";

export function BalancesProvider({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return <HiddenBalances.Provider value={hidden}>{children}</HiddenBalances.Provider>;
}

/** A formatted amount: masked while balances are hidden. The mask never wraps,
 *  so a narrow card breaks the line beside it rather than splitting the mask. */
export function Money({ children }: { children: string }) {
  return useHideBalances() ? <span className="whitespace-nowrap">{BALANCE_MASK}</span> : <>{children}</>;
}
