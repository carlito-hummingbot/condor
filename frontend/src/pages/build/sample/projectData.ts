/**
 * The four sample bots in Build → Projects.
 *
 * The showcase has one real draft and no history, so the overview table would
 * be nearly empty. These four stand in for work that has been done: one only
 * designed, one backtested, one through a dry run, one live. Each is a complete
 * Design (every step answered) so it can be picked and carried into the later
 * stages, and each is flagged `sample: true` in the table.
 *
 * ── To remove them ──
 * Delete this file and the one import in `../projectModel.ts` (`SAMPLE_PROJECTS`),
 * and the first line of `projectList`'s rows. Nothing else refers to them, and
 * no draft is stored: these live in code only, so a real draft can never be
 * confused with one.
 *
 * Sample data only: no bot exists, nothing trades.
 */

import { emptyDraft } from "../draftStore";
import type { Draft } from "../types";

/** A complete Design, with only the answers that differ from a blank one. */
function sampleDraft(over: Partial<Draft>): Draft {
  return {
    ...emptyDraft(),
    startingPoint: "scratch",
    ...over,
  };
}

export interface SampleProject {
  id: string;
  name: string;
  draft: Draft;
}

export const SAMPLE_PROJECTS: readonly SampleProject[] = [
  {
    id: "sample-churn",
    name: "Stable Churn v1",
    // Designed, not tested: the row that shows "In progress" on Backtest.
    draft: sampleDraft({
      botKind: "agent",
      strategyType: "Market Making",
      exchange: "Binance",
      marketType: "Spot",
      pair: "USDC-USDT",
      pairs: ["USDC-USDT"],
      pairsText: "USDC-USDT",
      spreads: "0.1, 0.3",
      targetProfit: 1.5,
      stopLoss: 3,
      maxPositions: 3,
      maxPositionsMode: "fixed",
      title: "Stable Churn v1",
      designDone: true,
    }),
  },
  {
    id: "sample-basis",
    name: "Funding Basis v2",
    // Backtested: Dry Run is where this bot stands.
    draft: sampleDraft({
      botKind: "strategy",
      strategyType: "Funding Rate",
      exchange: "Bybit",
      marketType: "Perps",
      pair: "BTC-USDT",
      pairs: ["BTC-USDT", "ETH-USDT"],
      pairsText: "BTC-USDT, ETH-USDT",
      targetProfit: 2,
      stopLoss: 4,
      maxPositionsMode: "dynamic",
      title: "Funding Basis v2",
      designDone: true,
      backtestDone: true,
    }),
  },
  {
    id: "sample-grid",
    name: "Range Grid v3",
    // Through its dry run: ready to deploy.
    draft: sampleDraft({
      botKind: "strategy",
      strategyType: "Market Making",
      exchange: "KuCoin",
      marketType: "Spot",
      pair: "SOL-USDT",
      pairs: ["SOL-USDT"],
      pairsText: "SOL-USDT",
      spreads: "0.2",
      targetProfit: 0.8,
      stopLoss: 2.5,
      maxPositions: 5,
      maxPositionsMode: "fixed",
      title: "Range Grid v3",
      designDone: true,
      backtestDone: true,
      dryRunDone: true,
    }),
  },
  {
    id: "sample-arb",
    name: "Cross-Venue Arb v1",
    // Live: only Improve is left, and it never finishes.
    draft: sampleDraft({
      botKind: "strategy",
      strategyType: "Arbitrage",
      exchange: "Gate",
      marketType: "Spot",
      pair: "BTC-USDT",
      pairs: ["BTC-USDT"],
      pairsText: "BTC-USDT",
      targetProfit: 1.2,
      stopLoss: 1.8,
      maxPositions: 4,
      maxPositionsMode: "fixed",
      title: "Cross-Venue Arb v1",
      designDone: true,
      backtestDone: true,
      dryRunDone: true,
      deployed: true,
    }),
  },
];
