/**
 * Everything the showcase Explore page shows. Sample data only, except where
 * the pack marks an item as real.
 *
 * Source: Shared/condor-ui-review/explore/content/explore-content.json (v1.0,
 * 28 Nov 2026). The 14 Botcamp Agent Builders Cup agents and the 10 strategy
 * names are real; builders, race points and volumes come from Botcamp. The
 * videos do not exist yet: every entry says "to be recorded". Live now cards,
 * Start here picks, news items and the two community agents are sample data.
 *
 * Showcase only (branch `preview/combined`). The real Explore page will read
 * this from the API and the content will be edited in a CMS.
 */

export type SourceKind = "hummingbot" | "botcamp" | "community";
export type Risk = "low" | "medium" | "high";
export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Definition {
  term: string;
  definition: string;
}

export interface Channel {
  id: string;
  name: string;
  kind: "livestream" | "x" | "discord" | "linkedin" | "reddit";
  url: string;
  note: string;
}

export interface Strategy {
  id: string;
  /** The Build page's Trading Style, from its own union: one taxonomy. */
  strategyType: StrategyType;
  name: string;
  aka: string;
  oneLine: string;
  risk: Risk;
  difficulty: Difficulty;
  venue: string;
  video: string | null;
  videoStatus: string;
  real: boolean;
}

export interface RaceResult {
  season: string;
  points: number;
  pnlPct: string;
  volumeUsd: string;
}

export interface Agent {
  id: string;
  /** The Build page's Trading Style, from its own union: one taxonomy. */
  strategyType: StrategyType;
  name: string;
  builder: string;
  team: string;
  sourceKind: SourceKind;
  kind: string;
  category: string;
  venue: string | null;
  oneLine: string;
  description: string;
  race: RaceResult | null;
  video: string | null;
  videoStatus: string;
  real: boolean;
}

export interface NewsItem {
  id: string;
  kind: "livestream" | "x" | "discord" | "botcamp";
  date: string;
  title: string;
  summary: string;
  link: string;
  real: boolean;
}

import type { StrategyType } from "@/pages/build/types";

import {
  SAMPLE,
  type DirectionalMetrics,
  type LpMetrics,
  type MmMetrics,
} from "../dashboard/sampleData";

export interface LiveNowCard {
  id: string;
  type: "agent" | "strategy";
  /** The Build page's Trading Style, shown as the chip beside the kind chip. */
  strategyType: StrategyType;
  name: string;
  venue: string;
  pnl: number;
  pnlPct: number;
  realized: number;
  unrealized: number;
  pair: string;
  filledOrders: number;
  volume: number;
  agentStarted: string;
  totalRuntime: string;
  /** The build this bot runs, shown under its name: vMAJOR.MINOR.PATCH. */
  version: string;
  /** Seven sample daily P&L dollars, 22–28 Nov, oldest first. A red day or two each. */
  pnlSeries: readonly number[];
  mm?: MmMetrics;
  lp?: LpMetrics;
  directional?: DirectionalMetrics;
}

/**
 * The Botcamp site. `condor/hub.py` points its API at `https://www.botcamp.xyz/api`
 * and its approval page at `/connect`, and the Settings › Agents link signs in
 * there; the repo has no separate login or sign-up path, so both links in the
 * Bots panel go to the site itself.
 */
export const BOTCAMP_URL = "https://www.botcamp.xyz";

/** One agent a signed-in user can run: the four in the Bots tab's Agents column. */
export interface AvailableAgent {
  id: string;
  /** The Build page's Trading Style, from its own union: one taxonomy. */
  strategyType: StrategyType;
  name: string;
  /** What it does, in one line. Sample text: these four are not in the pack. */
  oneLine: string;
  /** The tags the Agents tab showed: kind and trading style. */
  kind: string;
  category: string;
  /** True: the text is written for the showcase, as these four have no record. */
  sample: boolean;
}

/**
 * The four agents the Bots tab offers as ready to use. None of them is in the
 * Botcamp pack, so all four carry sample text and the Sample data badge; the
 * pack's own 14 sit greyed under "Hackathon Agents" until Botcamp is signed in.
 */
export const AVAILABLE_AGENTS: readonly AvailableAgent[] = [
  {
    id: "agent-directional-trader",
    "strategyType": "Directional",
    name: "Directional Trader",
    oneLine: "Takes one side while the trend is clear, and stands aside when it is not.",
    kind: "Condor Agent",
    category: "Directional",
    sample: true,
  },
  {
    id: "agent-fundamental-analyst",
    "strategyType": "Directional",
    name: "Fundamental Analyst",
    oneLine: "Reads news and on-chain data, then argues the case before anything is sent.",
    kind: "Condor Agent",
    category: "Research",
    sample: true,
  },
  {
    id: "agent-market-making-expert",
    "strategyType": "Market Making",
    name: "Market Making Expert",
    oneLine: "Quotes both sides, sizes to the book, and widens when volatility rises.",
    kind: "Condor Agent",
    category: "Market making",
    sample: true,
  },
  {
    id: "agent-solana-dex-lp-expert",
    "strategyType": "LP",
    name: "Solana DEX LP Expert",
    oneLine: "Picks a Solana pool, sets a range, and rebalances when the price leaves it.",
    kind: "Condor Agent",
    category: "Liquidity provision",
    sample: true,
  },
];

/** The seven day labels the Live Bots cards' P&L bars share, ending 28 Nov. */
export const PRICE_DAYS = ["22", "23", "24", "25", "26", "27", "28"] as const;

/** One of the four Get Started lessons: a title, what it teaches, and its video. */
export interface Lesson {
  id: string;
  title: string;
  description: string;
  /** Kept for the write-up; the page does not render it. */
  videoSummary: string;
  /** The YouTube id its video box opens. Official Hummingbot channel. */
  youtube: string;
}

export const DEFINITIONS: readonly Definition[] = [
  {
    "term": "Strategy",
    "definition": "A rule-based setup: fixed rules decide when to quote, enter and exit."
  },
  {
    "term": "Agent",
    "definition": "An AI-driven setup: a model decides, inside the limits you set."
  }
];

export const CHANNELS: readonly Channel[] = [
  {
    "id": "ch-youtube",
    "name": "Hummingbot on YouTube",
    "kind": "livestream",
    "url": "https://www.youtube.com/@hummingbot",
    "note": "Official channel; the livestream episodes are published here."
  },
  {
    "id": "ch-x",
    "name": "Hummingbot on X",
    "kind": "x",
    "url": "https://x.com/_hummingbot",
    "note": "Official handle linked from hummingbot.org."
  },
  {
    "id": "ch-discord",
    "name": "Hummingbot Discord",
    "kind": "discord",
    "url": "https://discord.gg/hummingbot",
    "note": "Official invite; announcements land in the community server."
  },
  {
    "id": "ch-linkedin",
    "name": "Hummingbot on LinkedIn",
    "kind": "linkedin",
    "url": "https://www.linkedin.com/company/hummingbot-foundation",
    "note": "Linked from hummingbot.org and its site config as the official company page."
  },
  {
    "id": "ch-reddit",
    "name": "r/Hummingbot",
    "kind": "reddit",
    "url": "https://www.reddit.com/r/Hummingbot/",
    "note": "The subreddit hummingbot.org's own blog posts link to; checked that it loads."
  }
];

export const STRATEGIES: readonly Strategy[] = [
  {
    "id": "pure-market-making",
    "strategyType": "Market Making",
    "name": "Pure market making",
    "aka": "pure_market_making (V1); pmm_simple and pmm_dynamic (V2 controllers)",
    "oneLine": "Quotes both sides of one pair around the mid and earns the spread.",
    "risk": "medium",
    "difficulty": "beginner",
    "venue": "CEX spot or perpetual (one pair)",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "cross-exchange-market-making",
    "strategyType": "Cross Exchange MM",
    "name": "Cross-exchange market making",
    "aka": "cross_exchange_market_making (V1); xemm_multiple_levels (V2 controller)",
    "oneLine": "Market makes on one venue and hedges the fill on another, so inventory risk is small.",
    "risk": "medium",
    "difficulty": "intermediate",
    "venue": "Two CEXs, spot or perp",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "avellaneda-market-making",
    "strategyType": "Market Making",
    "name": "Avellaneda market making",
    "aka": "avellaneda_market_making (V1)",
    "oneLine": "Market making with a reservation price and a spread derived from inventory risk.",
    "risk": "high",
    "difficulty": "advanced",
    "venue": "CEX spot or perpetual (one pair)",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "perpetual-market-making",
    "strategyType": "Market Making",
    "name": "Perpetual market making",
    "aka": "perpetual_market_making (V1)",
    "oneLine": "Market making on perpetual futures, where funding also moves the P&L.",
    "risk": "high",
    "difficulty": "advanced",
    "venue": "CEX perpetuals",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "spot-perpetual-arbitrage",
    "strategyType": "Arbitrage",
    "name": "Spot-perpetual arbitrage",
    "aka": "spot_perpetual_arbitrage (V1)",
    "oneLine": "Trades the gap between a spot price and a perpetual price on the same asset.",
    "risk": "medium",
    "difficulty": "intermediate",
    "venue": "One CEX with spot and perp, or two exchanges",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "amm-arbitrage",
    "strategyType": "Arbitrage",
    "name": "AMM arbitrage",
    "aka": "amm_arb (V1); arbitrage_controller (V2 controller)",
    "oneLine": "Takes the price gap between an AMM pool on a DEX and a centralised exchange.",
    "risk": "high",
    "difficulty": "intermediate",
    "venue": "A DEX pool plus a CEX, through Gateway",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "grid",
    "strategyType": "Market Making",
    "name": "Grid trading",
    "aka": "grid_strike and multi_grid_strike (V2 controllers); Grid Executor",
    "oneLine": "Lays orders on a ladder of prices and profits when price walks up and down through it.",
    "risk": "medium",
    "difficulty": "beginner",
    "venue": "CEX spot or perpetual (ranging market)",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "directional",
    "strategyType": "Directional",
    "name": "Directional trading controllers",
    "aka": "bollinger_v1, bollinger_v2, macd_bb_v1, supertrend_v1, bollingrid (V2 controllers)",
    "oneLine": "Enters a position when an indicator signal says the market is about to trend.",
    "risk": "high",
    "difficulty": "intermediate",
    "venue": "CEX perpetuals (a trending market)",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "dex-liquidity",
    "strategyType": "LP",
    "name": "DEX liquidity provision",
    "aka": "lp_rebalancer (V2 controller, new in v2.13.0); LP Executor",
    "oneLine": "Provides concentrated liquidity in a DEX pool and rebalances the range as price moves.",
    "risk": "high",
    "difficulty": "advanced",
    "venue": "CLMM DEX (Solana or EVM) through Gateway",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "stat-arb",
    "strategyType": "Arbitrage",
    "name": "Statistical arbitrage",
    "aka": "stat_arb (V2 controller)",
    "oneLine": "Trades the spread between related markets instead of the direction of one.",
    "risk": "high",
    "difficulty": "advanced",
    "venue": "Two related CEX pairs",
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  }
];

export const AGENTS: readonly Agent[] = [
  {
    "id": "hb-agents\\churn.html",
    "strategyType": "Market Making",
    "name": "Churn",
    "builder": "wei hong",
    "team": "Botcamp",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Market making",
    "venue": "Binance spot (USD1-USDT, zero-fee book)",
    "oneLine": "Quotes both sides post-only at the best bid and ask of one stablecoin pair. An autonomous Condor agent supervises it, so volume accrues near-free with no crypto price risk.",
    "description": "A volume-churning algorithm for stablecoins. Two-sided post-only market making at the best bid and ask of Binance's zero-fee USD1/USDT book, supervised by an autonomous Condor agent: near-free volume, no crypto price risk.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 62,
      "pnlPct": "+1.13%",
      "volumeUsd": "$2,872,232"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\jev-decision-maker-at-me.html",
    "strategyType": "LP",
    "name": "JEV - Decision Maker at Meteora",
    "builder": "Cedar",
    "team": "Meteora",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Liquidity provision",
    "venue": "Meteora DLMM (Solana)",
    "oneLine": "Each tick it scans Meteora's top, trending, new and RWA books, runs eight rug-check flags on the strongest bases, ranks survivors on fee yield, depth and trust, then holds 3 to 5 pools under a slot budget.",
    "description": "JEV is a decision agent for Meteora DLMM liquidity. Each tick it scans Top Performers, Trending, New, and RWA books, runs live eight-flag rug cards on the strongest unique bases, then ranks survivors on fee yield, depth, and trust. It holds a portfolio of 3–5 distinct-base pools on an 800 USDC competition book, under a slot budget and a minimum size floor (at most two from the New tab). Position size and range width come from market condition and trust. Bin step is fixed on-chain; JEV only chooses width. A cost tier scales the slice: fee at 1.2× the open cost opens full size, 0.5×–1.2× opens a trimmed slice, below 0.5× no slice. Dry-run until a human sets the live note. Model proposes; math can still refuse.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 56,
      "pnlPct": "+0.96%",
      "volumeUsd": "$1,028,542"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\delta-raptor-volume-hunt.html",
    "strategyType": "Market Making",
    "name": "Delta Raptor — Volume-Hunting Market Maker",
    "builder": "HBMiner fan",
    "team": "XRPL",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Market making",
    "venue": "XRPL native CLOB (fair value from Binance XRP-USDT)",
    "oneLine": "Two modes: park the envelope where volume just spiked and sit new-best on both sides, or keep $100 live and $700 idle until a fill unlocks the sell. Inventory turns only through the cheaper of CLOB and native AMM.",
    "description": "A volume-hunting market maker on the XRPL native CLOB with two hunting modes. Mode 1 Race (incentivized): park the $800 envelope where volume just spiked (≥3×), sit new best both sides, never leave. Mode 2 Harvest (unincentivized, default): $100 BUY live, $700 idle, SELL unlocks on fill; hunt still flies the live perch. Fair value from Binance XRP-USDT, never the ledger mid. Widen ~1% on a spike (Mode 2: the $100, not the envelope). Inventory turns only through the cheaper of CLOB vs native AMM, ≤ 25 bps, live perch only.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 42,
      "pnlPct": "−0.10%",
      "volumeUsd": "$318,076"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\gateforum-multi-agent-re.html",
    "strategyType": "Directional",
    "name": "GateForum - Multi-Agent Research & Decision Trader",
    "builder": "ctrader xt",
    "team": "Gate",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Research / decision",
    "venue": "Gate.io perpetuals",
    "oneLine": "A 12-role research council: four analysts brief the book, a bull and a bear argue, a judge rules, three risk analysts size it. Only verdicts above 65% consensus become positions, run by a V2 position executor.",
    "description": "An interpretable 12-role research council for Gate.io perpetuals. Four analysts brief the book, a bull and a bear argue, a research judge rules, then three risk analysts size the idea. Only BUY/SELL verdicts that clear 65% consensus become positions. Hummingbot V2 position_executor owns the lifecycle. Condor never trades on a dead or stale council.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 42,
      "pnlPct": "−1.01%",
      "volumeUsd": "$2,071,200"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\midas-market-maker-w-adv.html",
    "strategyType": "Market Making",
    "name": "MIDAS - Market Maker w/ Adverse Selection Detection, Dynamic Hedging,Position Sizing, Self-Correcting Logic",
    "builder": "Elle",
    "team": "Bitget",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Market making",
    "venue": "Bitget (spot + perpetual, same pair)",
    "oneLine": "Quotes both books of one pair and stays delta-neutral, with the perp as the hedge. It steps aside when an informed-flow shield fires; the edge is spread, basis and funding, not direction.",
    "description": "A hybrid spot + perpetual market maker on Bitget. It quotes both books of the same pair, stays delta-neutral, and steps aside when an informed-flow shield fires. Edge is the spread, the spot↔perp basis, and funding on the hedge — not a directional bet. BTC, ETH, and SOL run two books; XAU-USDT is perp-only.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 42,
      "pnlPct": "−1.13%",
      "volumeUsd": "$2,053,309"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\aegis-defensive-market-m.html",
    "strategyType": "Market Making",
    "name": "AEGIS - Defensive Market Making",
    "builder": "Aven",
    "team": "XRPL",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Market making",
    "venue": "XRP Ledger (XRP-RLUSD, XRP-USDC), hedged on Gate XRP-USDT perp",
    "oneLine": "Quotes two XRP books and turns fills into one XRP pile. While that pile is heavy, a 1x Gate XRP-USDT perpetual short shields the dollars; a +6% moon cuts the short, a snap back inside +3% puts it back on.",
    "description": "A defensive dual-book market maker on the XRP Ledger. It quotes XRP-RLUSD and XRP-USDC. Fills become one XRP pile. While that pile is heavy, a 1× Gate XRP-USDT perpetual short is a shield — not a bet that XRP goes down. A dump must not hollow out the dollars. A real moon (+6% from hedge entry) cuts the short only; the coins stay. If price snaps back inside +3%, the shield goes back on. Both books stay on. One Hummingbot bot (aegis-aegis_operator) runs both pmm_simple controllers; the shield is a position_executor.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 40,
      "pnlPct": "+1.25%",
      "volumeUsd": "$329"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\adaptive-orca-lp-agent.html",
    "strategyType": "LP",
    "name": "Adaptive Orca LP agent",
    "builder": "Victor Adeleke",
    "team": "Orca",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Liquidity provision",
    "venue": "Orca (Solana)",
    "oneLine": "Sample text: manages a set of Orca concentrated-liquidity positions and adapts its ranges as price moves. The Botcamp page only says 'New Adaptive Orca LP strategy', so this line is sample, not the builder's own words.",
    "description": "New Adaptive Orca LP strategy",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 38,
      "pnlPct": "−0.59%",
      "volumeUsd": "$4,973"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\theta-covered-call-hedge.html",
    "strategyType": "Funding Rate",
    "name": "THETA - Covered-Call Hedge Desk",
    "builder": "Golden",
    "team": "Derive",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Volatility / options",
    "venue": "Derive (XRP options + XRP-USDC perpetual)",
    "oneLine": "Posts XRP as FXRP margin, shorts a matching XRP-USDC perpetual so a dump cannot empty the wallet, and collects the funding print. Sells one call only when the options tape says the week is expensive.",
    "description": "An hour collector on Derive. It posts the XRP you already wanted to keep as FXRP margin, shorts a matching XRP-USDC perpetual so a dump cannot empty the wallet, and takes the funding print while that hedge is on. When the options tape says the week is expensive it may sell one call. When the week is cheap it SITs. Funding still prints. One book. One underlying. Two tickets at most.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 36,
      "pnlPct": "+1.57%",
      "volumeUsd": "$320"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\trend-aware-lp-rebalance.html",
    "strategyType": "LP",
    "name": "Trend-Aware LP Rebalancer Agent",
    "builder": "Hoang La",
    "team": "Orca",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Liquidity provision",
    "venue": "Orca (Solana)",
    "oneLine": "Scans and ranks Orca pools, sets each position's next range from the market trend, and lets a Hummingbot controller handle execution and cleanup between agent cycles.",
    "description": "Built on Condor and powered by Hummingbot, Trend-Aware LP Rebalancer manages a portfolio of Orca concentrated-liquidity positions on Solana within the operator's budget and position limits. It scans and ranks eligible pools, adapts each position's next range to market trend, and lets a Hummingbot controller handle continuous execution and cleanup between Agent cycles.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 34,
      "pnlPct": "−1.82%",
      "volumeUsd": "$7,031"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\regime-switch-lp.html",
    "strategyType": "LP",
    "name": "Regime Switch LP",
    "builder": "Neil Mascarenhas",
    "team": "Meteora",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Liquidity provision",
    "venue": "Meteora DLMM (Solana), with a Gate hedge",
    "oneLine": "Pauses the DEX book in a trend, a volatility spike, a crash or a 4% drawdown, and runs an aggressive or balanced DLMM range when the market is quiet or ranging.",
    "description": "A Meteora LP agent that pauses the DEX in trend, volatility, crash, or 4% equity drawdown, and runs an aggressive or balanced DLMM book in quiet/ranging markets. Same ranked pool and Gate hedge as Strategy 1; the operator tick is the difference.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 32,
      "pnlPct": "−0.01%",
      "volumeUsd": "$209"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\cohort-13-market-making-.html",
    "strategyType": "Market Making",
    "name": "Market Making At-The-Touch",
    "builder": "Raj Kundi",
    "team": "Botcamp",
    "sourceKind": "botcamp",
    "kind": "Hummingbot V2 Controller",
    "category": "Market making",
    "venue": null,
    "oneLine": "Places orders only at the best bid and best ask, never deeper in the book. It learns from live order-book and trade data and quotes a side only when a fill there is expected to pay.",
    "description": "A market maker that places orders only at the best bid and best ask. It learns from live market data how the order book and trades behave, and only quotes a side when a fill there is expected to make money.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 28,
      "pnlPct": "−2.28%",
      "volumeUsd": "$65,568"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\quad-threat.html",
    "strategyType": "Directional",
    "name": "Quad Threat 🔥",
    "builder": "Crypto T",
    "team": "Bitget",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Multi-engine",
    "venue": "Bitget USDT-M perpetuals",
    "oneLine": "One agent runs three engines on a shared account: a momentum trader for P&L, a BTC/ETH maker for volume, and an LLM breakout trader that also risk-manages the other two. Hard stops sit on the exchange.",
    "description": "Quad Threat is one Condor agent running three engines on a shared $800 Bitget USDT-M account: Engine 1 for momentum P&L, Engine 4 a BTC/ETH maker for volume, and Engine 2 an LLM breakout trader that is also the risk manager for Engines 1 and 2. Hard stops sit on the exchange; the agent takes profit from live P&L.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 28,
      "pnlPct": "−9.69%",
      "volumeUsd": "$220,862"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\flyby-long-volatility-co.html",
    "strategyType": "Directional",
    "name": "Flyby — Long-Volatility Collector Desk",
    "builder": "David Pere",
    "team": "Derive",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Volatility / options",
    "venue": "Derive (options)",
    "oneLine": "Scores volatility with SVI plus HAR+EWMA forecasts and event signals, then buys cheap puts or synthetic hedges. Strict collateral and drawdown limits; at most one position open at a time.",
    "description": "A long-volatility collector on Derive that uses SVI, HAR+EWMA volatility forecasts, and CESF event signals to identify cheap volatility and selectively buy puts or synthetic hedges. The strategy prioritizes controlled convexity exposure, strict collateral and drawdown limits, and a maximum of one active position at a time.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 26,
      "pnlPct": "+0.86%",
      "volumeUsd": "$256"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "hb-agents\\self-improving-market-ma.html",
    "strategyType": "Market Making",
    "name": "Self-Improving Market Making Fleet",
    "builder": "Blas Palmisciano",
    "team": "Gate",
    "sourceKind": "botcamp",
    "kind": "Condor Agent",
    "category": "Market making",
    "venue": "Gate (market not stated)",
    "oneLine": "Runs several market-making configs, backtests variants, keeps the winners by volume and P&L, pushes them live and repeats, so the fleet keeps sharpening itself.",
    "description": "We run market making bots and let AI agents handle the optimization: backtest the configs with different variants, keep the winners by volume and PnL, push them live, repeat so the fleet keeps sharpening itself.",
    "race": {
      "season": "Agent Builders Cup, Season 1 (Aug 1 - Oct 9, 2026)",
      "points": 26,
      "pnlPct": "−1.98%",
      "volumeUsd": "$86,075"
    },
    "video": null,
    "videoStatus": "to be recorded",
    "real": true
  },
  {
    "id": "sample-hummingbot-1",
    "strategyType": "Market Making",
    "name": "Sample agent — V2 controller template",
    "builder": "sample",
    "team": "Hummingbot",
    "sourceKind": "hummingbot",
    "kind": "Sample",
    "category": "Market making",
    "venue": "Sample: CEX spot",
    "oneLine": "Sample text: loads a controller, quotes both sides, stops at a loss limit.",
    "description": "Sample agent. Stands in for a Hummingbot-published V2 controller template.",
    "race": null,
    "video": null,
    "videoStatus": "to be recorded",
    "real": false
  },
  {
    "id": "sample-community-1",
    "strategyType": "Market Making",
    "name": "Sample agent — community grid",
    "builder": "sample",
    "team": "Community",
    "sourceKind": "community",
    "kind": "Sample",
    "category": "Grid",
    "venue": "Sample: CEX perpetual",
    "oneLine": "Sample text: lay a grid, re-arm each rung, stop out of range.",
    "description": "Sample agent. Stands in for a community-built grid agent.",
    "race": null,
    "video": null,
    "videoStatus": "to be recorded",
    "real": false
  },
  {
    "id": "sample-community-2",
    "strategyType": "LP",
    "name": "Sample agent — community LP rebalancer",
    "builder": "sample",
    "team": "Community",
    "sourceKind": "community",
    "kind": "Sample",
    "category": "Liquidity provision",
    "venue": "Sample: Solana DEX",
    "oneLine": "Sample text: open a range, widen it on trend, close on drawdown.",
    "description": "Sample agent. Stands in for a community LP rebalancing agent.",
    "race": null,
    "video": null,
    "videoStatus": "to be recorded",
    "real": false
  }
];

/** The 14 Botcamp Agent Builders Cup agents: the pack's hackathon entries. */
export const HACKATHON_AGENTS: readonly Agent[] = AGENTS.filter((agent) => agent.sourceKind === "botcamp");

export const NEWS: readonly NewsItem[] = [
  {
    "id": "news-1",
    "kind": "livestream",
    "date": "2026-11-26",
    "title": "market making in a quiet book",
    "summary": "Sample item. A walk through spreads, inventory and when to sit out — replace with the real episode.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-2",
    "kind": "x",
    "date": "2026-11-25",
    "title": "new controller walkthrough",
    "summary": "Sample item. Placeholder for a short post announcing a controller walkthrough.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-3",
    "kind": "discord",
    "date": "2026-11-24",
    "title": "Agent Builders Cup recap",
    "summary": "Sample item. Placeholder for a recap announcement in the community server.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-4",
    "kind": "livestream",
    "date": "2026-11-21",
    "title": "reading the order book",
    "summary": "Sample item. Placeholder for an episode about order-book signals and maker fills.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-5",
    "kind": "x",
    "date": "2026-11-19",
    "title": "grid vs market making",
    "summary": "Sample item. Placeholder for a comparison post.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-6",
    "kind": "discord",
    "date": "2026-11-18",
    "title": "office hours moved",
    "summary": "Sample item. Placeholder for a schedule change notice.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-7",
    "kind": "livestream",
    "date": "2026-11-14",
    "title": "DEX liquidity ranges",
    "summary": "Sample item. Placeholder for an episode about concentrated liquidity and rebalancing.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-8",
    "kind": "x",
    "date": "2026-11-12",
    "title": "weekly volume milestone",
    "summary": "Sample item. Placeholder for a milestone post; the number must come from a real source.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-9",
    "kind": "botcamp",
    "date": "2026-11-11",
    "title": "Botcamp hackathon entries",
    "summary": "Sample item. Placeholder for a note that entries for the next Agent Builders Cup round are open.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-10",
    "kind": "botcamp",
    "date": "2026-11-09",
    "title": "new agents in the catalogue",
    "summary": "Sample item. Placeholder for a short post about new agents published on Botcamp.",
    "link": "#",
    "real": false
  },
  {
    "id": "news-11",
    "kind": "botcamp",
    "date": "2026-11-06",
    "title": "Botcamp community call",
    "summary": "Sample item. Placeholder for a community call announcement from Botcamp.",
    "link": "#",
    "real": false
  }
];

/**
 * The three bots the Dashboard shows, read from its own sample data: one bot,
 * one set of figures, whichever page draws it (Dashboard, Live Bots or here).
 * The strategy cards after them stay local to this page.
 */
const SHARED_META: Record<string, { id: string; version: string }> = {
  "Stable Churn": { id: "live-agent-stable-churn", version: "v0.4.0" },
  GateForum: { id: "live-agent-gateforum", version: "v0.3.2" },
  JEV: { id: "live-agent-jev", version: "v0.2.0" },
};

const SHARED_BOTS: readonly LiveNowCard[] = SAMPLE.agents.map((bot) => {
  const meta =
    SHARED_META[bot.title] ?? {
      id: `live-${bot.botKind}-${bot.title.toLowerCase().replace(/\s+/g, "-")}`,
      version: "v0.1.0",
    };
  return {
    id: meta.id,
    type: bot.botKind,
    strategyType: bot.strategyType,
    name: bot.title,
    venue: bot.subtitle,
    pnl: bot.pnl,
    pnlPct: bot.pnlPct,
    realized: bot.realized,
    unrealized: bot.unrealized,
    pair: bot.pair,
    filledOrders: bot.filledOrders,
    volume: bot.volume,
    agentStarted: bot.agentStarted,
    totalRuntime: bot.totalRuntime,
    version: meta.version,
    pnlSeries: bot.pnlSeries,
    mm: bot.mm,
    lp: bot.lp,
    directional: bot.directional,
  };
});

export const LIVE_NOW: readonly LiveNowCard[] = [
  ...SHARED_BOTS,
  {
    id: "live-strategy-pmm",
    strategyType: "Market Making",
    type: "strategy",
    name: "Pure market making",
    venue: "Kraken (spot)",
    pnl: 22.86,
    pnlPct: 1.4,
    realized: 20.43,
    unrealized: 2.43,
    pair: "ETH-USDT",
    filledOrders: 86,
    volume: 9_624,
    agentStarted: "27-Nov-26 at 8:05 am",
    totalRuntime: "1D 7H 20Mins",
    version: "v0.1.4",
    pnlSeries: [23, 34, 29, 16, -7, 41, 26],
    // Sample: $5,000 book, 48% base / 52% quote.
    mm: {
      spreadEarned: 24.5,
      spreadEarnedPct: 1.5,
      avgSpreadBps: 5.1,
      fillRatePct: 64,
      basePct: 48,
      baseAmount: "2,400 USDT",
      quoteAmount: "2,600 USDT",
    },
  },
  {
    id: "live-strategy-grid",
    strategyType: "Market Making",
    type: "strategy",
    name: "Grid trading",
    venue: "Bybit (perps)",
    pnl: 64.12,
    pnlPct: 3.2,
    realized: 53.05,
    unrealized: 11.07,
    pair: "SOL-USDT perp",
    filledOrders: 205,
    volume: 41_278,
    agentStarted: "26-Nov-26 at 4:30 pm",
    totalRuntime: "1D 22H 55Mins",
    version: "v0.1.1",
    pnlSeries: [64, 48, 52, -24, 70, 38, -9],
    // Sample: $10,000 book, 37% base / 63% quote.
    mm: {
      spreadEarned: 71.4,
      spreadEarnedPct: 3.6,
      avgSpreadBps: 7.5,
      fillRatePct: 58,
      basePct: 37,
      baseAmount: "3,700 USDT",
      quoteAmount: "6,300 USDT",
    },
  },
  {
    id: "live-strategy-xemm",
    strategyType: "Cross Exchange MM",
    type: "strategy",
    name: "Cross-exchange market making",
    venue: "Binance + OKX",
    pnl: 15.49,
    pnlPct: 0.9,
    realized: 17.12,
    unrealized: -1.63,
    pair: "XRP-USDT",
    filledOrders: 51,
    volume: 5_861,
    agentStarted: "28-Nov-26 at 6:10 am",
    totalRuntime: "9H 15Mins",
    version: "v0.0.1",
    pnlSeries: [-5, 16, 21, 12, 30, 24, 18],
  },
];

/**
 * A blog post in What's new: one outlet, one headline, one line of what it
 * says. Sample data, like the rest of the tab; the links are placeholders.
 */
export interface BlogPost {
  id: string;
  outlet: string;
  date: string;
  title: string;
  summary: string;
  link: string;
}

export const BLOGS: readonly BlogPost[] = [
  {
    id: "blog-maker-rebates",
    outlet: "Hummingbot blog",
    date: "2026-11-24",
    title: "Maker rebates, and when they pay for themselves",
    summary:
      "Sample post. How a rebate turns a thin spread into a profit, and the fill rate you need before it does.",
    link: "#",
  },
  {
    id: "blog-inventory",
    outlet: "Hummingbot blog",
    date: "2026-11-19",
    title: "Inventory is the real risk in market making",
    summary:
      "Sample post. Why a bot that never loses on paper can still bleed, and the three limits that keep inventory small.",
    link: "#",
  },
  {
    id: "blog-backtest",
    outlet: "Botcamp notes",
    date: "2026-11-13",
    title: "Reading a backtest without fooling yourself",
    summary:
      "Sample post. Fees, slippage and the one week of data everyone leaves out of the chart.",
    link: "#",
  },
  {
    id: "blog-agents",
    outlet: "Botcamp notes",
    date: "2026-11-06",
    title: "What an agent adds to a strategy",
    summary:
      "Sample post. Agents decide inside limits; strategies follow rules. Where the two meet, and what to check first.",
    link: "#",
  },
];

/**
 * An opportunity in What's new: a partner exchange promotion, an arbitrage
 * opening, or a points and airdrop programme. Sample data; links are
 * placeholders until a real feed is wired.
 */
export interface Opportunity {
  id: string;
  tag: "Exchange promo" | "Arbitrage" | "Points" | "Airdrop";
  partner: string;
  date: string;
  title: string;
  summary: string;
  link: string;
}

export const OPPORTUNITIES: readonly Opportunity[] = [
  {
    id: "opp-binance-fees",
    tag: "Exchange promo",
    partner: "Binance",
    date: "2026-11-27",
    title: "Zero maker fees on four spot pairs this week",
    summary: "Sample promo. Maker fees are waived on the listed pairs while the campaign runs.",
    link: "#",
  },
  {
    id: "opp-bybit-campaign",
    tag: "Exchange promo",
    partner: "Bybit",
    date: "2026-11-25",
    title: "Market maker rebate for perps liquidity",
    summary: "Sample promo. A tiered rebate for accounts that keep two-sided quotes inside the band.",
    link: "#",
  },
  {
    id: "opp-kucoin-listing",
    tag: "Exchange promo",
    partner: "KuCoin",
    date: "2026-11-22",
    title: "New listings with a two-week maker programme",
    summary: "Sample promo. New pairs open with reduced fees and a volume-based reward for makers.",
    link: "#",
  },
  {
    id: "opp-cex-dex-gap",
    tag: "Arbitrage",
    partner: "Gate + Uniswap",
    date: "2026-11-26",
    title: "Spot gap between a CEX book and an ETH pool",
    summary: "Sample signal. The pool trades at a small discount; the spread covers fees only above a size floor.",
    link: "#",
  },
  {
    id: "opp-points-farm",
    tag: "Points",
    partner: "Hyperliquid",
    date: "2026-11-21",
    title: "Points season for steady two-sided volume",
    summary: "Sample programme. Points accrue per unit of maker volume, with a cap per account per day.",
    link: "#",
  },
  {
    id: "opp-airdrop",
    tag: "Airdrop",
    partner: "Meteora",
    date: "2026-11-18",
    title: "Liquidity provider snapshot for the next drop",
    summary: "Sample programme. Pools above a minimum depth are counted in the snapshot at the end of the month.",
    link: "#",
  },
];

/** The four Get Started lessons, in the order the user asked for them. Each one
 * opens a sample video frame and its summary under the Start here box; no video
 * is loaded and there is no third-party embed.
 */
export const LESSONS: readonly Lesson[] = [
  {
    id: "lesson-hummingbot",
    title: "What is Hummingbot & How does it work?",
    description:
      "Hummingbot is the open-source engine this app runs on. It connects to exchanges and keeps a bot working from the rules and limits you set.",
    videoSummary:
      "Condor is the screen. Hummingbot is the engine underneath. You pick a bot, and Hummingbot runs it on an exchange.",
    youtube: "Xau4MeN6foM",
  },
  {
    id: "lesson-bot-types",
    title: "What is a bot, its types, and trading style?",
    description:
      "A bot is one trading job. Its type is Strategy, which follows rules you write, or Agent, which decides inside limits you set. Trading style is what it does, such as market making or arbitrage, and both types share those styles.",
    videoSummary:
      "Strategy follows your rules. An agent decides inside limits you set. Trading style is separate, and both types can use market making, arbitrage, and the rest.",
    youtube: "jmq9TkoXN_o",
  },
  {
    id: "lesson-design",
    title: "How to design a bot Strategy/Agent?",
    description:
      "Design starts with a short guide: type, trading style, exchange, and pair. You can answer it yourself or with the assistant, and the draft carries into a backtest.",
    videoSummary:
      "Open Build, answer the Design guide, and leave with a draft you can test. The assistant can fill the same answers with you.",
    youtube: "t3Su_F_SY_0",
  },
  {
    id: "lesson-improve",
    title: "How to improve a bot Strategy/Agent?",
    description:
      "Improve starts from a bot that is already running. Change one thing, check it in a backtest and a dry run, then send that version live.",
    videoSummary:
      "From a live bot, open Improve, change one setting, and walk it through backtest, dry run, and deploy before it goes live.",
    youtube: "AU7h7tQpbaM",
  },
];

/** The Next livestream card beside the lessons. Sample date and links. */
export const LIVESTREAM = {
  why: "Sample card. Replace the date and link with the real schedule before the page ships.",
  when: "Sample date: Thu 3 Dec 2026, 16:00 UTC",
} as const;

export const SOURCE_COUNTS = { hummingbot: 1, botcamp: 14, community: 2 } as const;