/**
 * Sample history for the Dry Run sessions table on Build → Bots.
 *
 * A dry run is iterative: you run a paper session, read it, change one thing,
 * run the next one. The table below the Bots list is where that loop becomes
 * visible — sessions numbered per bot, the P&L each one ended on, how it moved
 * against the session before it, and what an analysis would suggest next.
 *
 * Bot names match the seeded bots in `projectData.ts`, so a session only ever
 * appears next to a bot that exists in the table above it.
 *
 * Sample data only: no session ran, nothing was paper-traded, and the analysis
 * is canned text, not a model.
 */

export type SessionStatus = "running" | "done" | "stopped";

export const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  running: "Running",
  done: "Done",
  stopped: "Stopped",
};

export interface DryRunSession {
  id: string;
  /** The bot's name, as the Bots table shows it. */
  bot: string;
  /** 1, 2, 3 … within one bot. */
  session: number;
  status: SessionStatus;
  /** Sample clock: the session's own start, written how the table shows it. */
  started: string;
  runtime: string;
  /** Signed dollars. */
  pnl: number;
  maxDdPct: number;
  fills: number;
  /** Why this session exists, in the operator's words. */
  note: string;
  tag: "baseline" | "adjusted" | "extended";
}

export const DRY_RUN_SESSIONS: readonly DryRunSession[] = [
  {
    id: "s-churn-1",
    bot: "Stable Churn v1",
    session: 1,
    status: "done",
    started: "28 Nov, 09:10",
    runtime: "12h 00m",
    pnl: 1.75,
    maxDdPct: 0.8,
    fills: 412,
    note: "First paper run at the designed spread",
    tag: "baseline",
  },
  {
    id: "s-churn-2",
    bot: "Stable Churn v1",
    session: 2,
    status: "done",
    started: "28 Nov, 21:10",
    runtime: "12h 00m",
    pnl: 3.25,
    maxDdPct: 1.1,
    fills: 386,
    note: "Spread 0.1 → 0.12, quotes refreshed twice as often",
    tag: "adjusted",
  },
  {
    id: "s-churn-3",
    bot: "Stable Churn v1",
    session: 3,
    status: "running",
    started: "29 Nov, 09:10",
    runtime: "3h 42m",
    pnl: 1.42,
    maxDdPct: 0.3,
    fills: 121,
    note: "Same setup, longer session to see a quiet book",
    tag: "extended",
  },
  {
    id: "s-basis-1",
    bot: "Funding Basis v2",
    session: 1,
    status: "done",
    started: "28 Nov, 12:00",
    runtime: "24h 00m",
    pnl: -1.31,
    maxDdPct: 2.6,
    fills: 58,
    note: "Baseline carry, paper balance $2.7k",
    tag: "baseline",
  },
  {
    id: "s-basis-2",
    bot: "Funding Basis v2",
    session: 2,
    status: "stopped",
    started: "29 Nov, 08:00",
    runtime: "6h 15m",
    pnl: -0.33,
    maxDdPct: 1.4,
    fills: 19,
    note: "Stopped by hand: funding flipped negative for the pair",
    tag: "adjusted",
  },
  {
    id: "s-grid-1",
    bot: "Range Grid v3",
    session: 1,
    status: "done",
    started: "27 Nov, 18:30",
    runtime: "48h 00m",
    pnl: 5.02,
    maxDdPct: 3.2,
    fills: 906,
    note: "Grid 0.2% over 12 levels, paper balance $2.7k",
    tag: "baseline",
  },
];

/** Every session of one bot, in run order. */
export function sessionsFor(bot: string, all: readonly DryRunSession[] = DRY_RUN_SESSIONS): DryRunSession[] {
  return all.filter((s) => s.bot === bot).sort((a, b) => a.session - b.session);
}

/** The session this one is measured against: the same bot's previous run. */
export function priorSession(
  session: DryRunSession,
  all: readonly DryRunSession[] = DRY_RUN_SESSIONS,
): DryRunSession | null {
  const run = sessionsFor(session.bot, all);
  const index = run.findIndex((s) => s.id === session.id);
  return index > 0 ? run[index - 1] : null;
}

/** P&L against the previous session, or null for a first run. */
export function pnlDelta(
  session: DryRunSession,
  all: readonly DryRunSession[] = DRY_RUN_SESSIONS,
): number | null {
  const prior = priorSession(session, all);
  return prior ? session.pnl - prior.pnl : null;
}

/** The best P&L this bot has reached so far, done or not. */
export function bestSession(
  bot: string,
  all: readonly DryRunSession[] = DRY_RUN_SESSIONS,
): DryRunSession | null {
  const run = sessionsFor(bot, all);
  if (run.length === 0) return null;
  return run.reduce((best, s) => (s.pnl > best.pnl ? s : best), run[0]);
}

/** The next session number for a bot. */
export function nextSessionNumber(
  bot: string,
  all: readonly DryRunSession[] = DRY_RUN_SESSIONS,
): number {
  const run = sessionsFor(bot, all);
  return run.length === 0 ? 1 : run[run.length - 1].session + 1;
}

/** "+$11.90", "−$4.80", "$0.00" — the sign is always shown, per the house rule. */
export function formatUsd(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDelta(value: number | null): string {
  if (value === null) return "—";
  if (value === 0) return "no change";
  return `${formatUsd(value)}`;
}

/** A finished session with every check clear can go on to Deploy. */
export function readyToDeploy(session: DryRunSession): boolean {
  return session.status === "done" && session.pnl > 0 && session.maxDdPct <= 5;
}

export interface Suggestion {
  id: string;
  title: string;
  /** Why the analysis says so, from this session's own numbers. */
  detail: string;
  impact: string;
  risk: "low" | "medium" | "high";
}

/**
 * The canned analysis. Three suggestions that follow from the session's own
 * numbers, so the panel never contradicts the row it was opened from.
 * Deterministic and pure: the same session always reads the same way.
 */
export function analyzeSession(session: DryRunSession): Suggestion[] {
  const thin = session.fills < 150;
  const loss = session.pnl < 0;
  const deep = session.maxDdPct > 2;
  return [
    {
      id: "spread",
      title: thin ? "Widen the spread before the next session" : "Tighten the spread one step",
      detail: thin
        ? `Only ${session.fills} fills against ${session.runtime} of paper trading: the quotes are outside the touch too often for this pair.`
        : `${session.fills} fills in ${session.runtime} means the quotes are inside the touch most of the day; a step tighter is still fillable.`,
      impact: thin ? "More fills, slightly less edge per fill" : "About +$2 to +$4 a day on the same balance",
      risk: thin ? "low" : "medium",
    },
    {
      id: "balance",
      title: session.status === "running" ? "Let the session finish" : "Run once more at a larger paper balance",
      detail:
        session.status === "running"
          ? `Session ${session.session} is still running (${session.runtime} so far). A verdict now would be reading ${session.fills} fills as a sample.`
          : `A 12–24 hour paper session sees one regime. A larger balance at the same size shows whether the edge survives more inventory.`,
      impact: session.status === "running" ? "A verdict you can act on" : "Confidence, not P&L",
      risk: "low",
    },
    {
      id: "drawdown",
      title: deep ? "Tighten the drawdown guard" : "Keep the stop where it is",
      detail: deep
        ? `Max drawdown reached ${session.maxDdPct.toFixed(1)}% against the 5% guardrail; a 3% guard would have stopped this session early.`
        : `Max drawdown stayed at ${session.maxDdPct.toFixed(1)}%, well inside the 5% guardrail, so the stop did not clip a working session.`,
      impact: deep ? "Cuts the worst case, may clip a recovery" : "Nothing to change before Deploy",
      risk: deep ? "medium" : "low",
    },
    ...(loss
      ? [
          {
            id: "pair",
            title: "Try the same setup on the second pair",
            detail: `This session ended at ${formatUsd(session.pnl)}. The same rules on a deeper book is the cheapest way to tell a bad pair from a bad rule.`,
            impact: "A comparison, not a fix",
            risk: "low" as const,
          },
        ]
      : []),
  ];
}
