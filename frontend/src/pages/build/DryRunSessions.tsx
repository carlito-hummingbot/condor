/**
 * Build → Bots: the Dry Run sessions table, and the in-page analysis.
 *
 * A dry run is a loop, not a step: run a paper session, read it, change one
 * thing, run the next one. The Bots table above answers "which bot is furthest
 * along"; this table answers "how did the last paper sessions go, and what
 * should the next one change". Sessions are numbered per bot, each one is
 * measured against the one before it, and any of them can be opened at the Dry
 * Run stage, analysed, or repeated as the next session.
 *
 * The analysis lives here rather than in the top nav: it is about one session
 * of one bot, so it is a row action that opens a panel. Nothing is added to
 * Build's stage bar.
 *
 * Sample data only (`sample/dryRunSessions.ts`): no session runs, nothing is
 * paper-traded, and the analysis is canned text rather than a model.
 */

import {
  Activity,
  ArrowRight,
  CircleStop,
  FlaskConical,
  Play,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useEscapeKey } from "@/hooks/useEscapeKey";

import type { Project } from "./projectModel";
import type { StageId } from "./types";
import {
  DRY_RUN_SESSIONS,
  SESSION_STATUS_LABEL,
  analyzeSession,
  bestSession,
  formatDelta,
  formatUsd,
  nextSessionNumber,
  pnlDelta,
  readyToDeploy,
  type DryRunSession,
  type SessionStatus,
} from "./sample/dryRunSessions";

const TH =
  "px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]";
const TD = "whitespace-nowrap px-2 py-2 text-[12.5px] text-[var(--color-text)]";
/** A row action: 44 px on a phone, 36 px from `sm` up. */
const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none sm:h-9 sm:w-9";
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Status: a word, a glyph and a colour, never colour alone. */
function StatusCell({ status }: { status: SessionStatus }) {
  const tone =
    status === "running"
      ? "text-[var(--color-green-strong)]"
      : status === "stopped"
        ? "text-[var(--color-red)]"
        : "text-[var(--color-text)]";
  const Icon = status === "running" ? Activity : status === "stopped" ? CircleStop : null;
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${tone}`}>
      {Icon ? <Icon aria-hidden="true" className="h-3.5 w-3.5" /> : <span aria-hidden="true">✓</span>}
      {SESSION_STATUS_LABEL[status]}
    </span>
  );
}

export function DryRunSessions({
  rows,
  onOpenAt,
}: {
  /** The Bots table's rows: a session is only listed for a bot that is there. */
  rows: readonly Project[];
  /** Open one bot at a stage of the lifecycle (Dry Run, Deploy, Improve). */
  onOpenAt: (row: Project, stage: StageId) => void;
}) {
  const [sessions, setSessions] = useState<DryRunSession[]>(() => [...DRY_RUN_SESSIONS]);
  const [analyzing, setAnalyzing] = useState<{
    row: Project;
    session: DryRunSession;
    /** The Analyze button, so focus goes back to it when the panel closes. */
    opener: HTMLElement;
  } | null>(null);
  const [status, setStatus] = useState("");

  const byName = new Map(rows.map((row) => [row.name, row]));
  const order = new Map(rows.map((row, index) => [row.name, index]));
  const shown = sessions
    .filter((session) => byName.has(session.bot))
    .sort((a, b) => (order.get(a.bot) ?? 0) - (order.get(b.bot) ?? 0) || a.session - b.session);

  const startSession = useCallback(
    (bot: string) => {
      const session = nextSessionNumber(bot, sessions);
      const next: DryRunSession = {
        id: `s-new-${bot.replace(/\s+/g, "-").toLowerCase()}-${session}`,
        bot,
        session,
        status: "running",
        started: "just now",
        runtime: "0m",
        pnl: 0,
        maxDdPct: 0,
        fills: 0,
        note: "Started from the Dry Run table",
        tag: "adjusted",
      };
      setSessions((current) => [...current, next]);
      setStatus(`Session ${session} started for ${bot} (sample)`);
    },
    [sessions],
  );

  return (
    <section aria-labelledby="dry-run-heading" className="mt-7 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="dry-run-heading"
            tabIndex={-1}
            className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[var(--color-text)] focus-visible:outline-none"
          >
            Dry Run
            <Badge tone="primary">Sample data</Badge>
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Paper sessions, numbered per bot. Open one at the Dry Run stage, analyse it, or run the next one
            with one change.
          </p>
        </div>
      </div>

      {shown.length === 0 ? (
        <Card className="mt-3">
          <p className="text-[13px] text-[var(--color-text)]">No dry runs yet.</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Open a bot, run its first paper session, and it appears here with its P&L and fills.
          </p>
        </Card>
      ) : (
        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] sm:block">
          <table className="w-full min-w-[760px] border-collapse">
            <caption className="sr-only">
              Dry run sessions per bot: session number, status, when it ran, its P&L against the previous
              session, drawdown and fills, with Open, Analyze and New session for each row.
            </caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th scope="col" className={`${TH} sticky left-0 z-10 bg-[var(--color-surface)]`}>
                  Session
                </th>
                <th scope="col" className={TH}>
                  Bot
                </th>
                <th scope="col" className={TH}>
                  Status
                </th>
                <th scope="col" className={`${TH} hidden sm:table-cell`}>
                  Started
                </th>
                <th scope="col" className={`${TH} hidden sm:table-cell`}>
                  Runtime
                </th>
                <th scope="col" className={`${TH} text-right`}>
                  P&L
                </th>
                <th scope="col" className={`${TH} hidden text-right sm:table-cell`}>
                  vs prior
                </th>
                <th scope="col" className={`${TH} hidden text-right sm:table-cell`}>
                  Max DD
                </th>
                <th scope="col" className={`${TH} hidden text-right sm:table-cell`}>
                  Fills
                </th>
                <th scope="col" className={`${TH} text-center`}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((session) => {
                const row = byName.get(session.bot)!;
                const delta = pnlDelta(session, sessions);
                const best = bestSession(session.bot, sessions);
                // "Best" only when it is a run worth calling best: the bot's
                // own top P&L, and in profit. The best of two losing sessions
                // is still a losing session.
                const run = shown.filter((s) => s.bot === session.bot);
                const isBest = !!best && best.id === session.id && run.length > 1 && best.pnl > 0;
                return (
                  <tr key={session.id} className="border-b border-[var(--color-border)] last:border-0 align-top">
                    <th
                      scope="row"
                      className={`${TD} sticky left-0 z-10 bg-[var(--color-surface)] font-semibold`}
                    >
                      <span className="sm:hidden">S{session.session}</span>
                      <span className="hidden sm:inline">Session {session.session}</span>
                    </th>
                    <td className={`${TD} max-w-[96px] whitespace-normal sm:max-w-[190px]`}>
                      <button
                        type="button"
                        onClick={() => onOpenAt(row, "dry-run")}
                        aria-label={`Open ${session.bot} at the Dry Run stage`}
                        className="max-w-full truncate rounded text-left font-medium underline decoration-[var(--color-text-muted)] underline-offset-2 hover:decoration-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                      >
                        {session.bot}
                      </button>
                      <span className="mt-0.5 hidden text-[11px] text-[var(--color-text-muted)] sm:block">
                        <span className="mr-1 font-semibold uppercase tracking-wide text-[10px]">
                          {session.tag}
                        </span>
                        {session.note}
                      </span>
                    </td>
                    <td className={TD}>
                      <StatusCell status={session.status} />
                    </td>
                    <td className={`${TD} hidden sm:table-cell`}>{session.started}</td>
                    <td className={`${TD} hidden sm:table-cell`}>{session.runtime}</td>
                    <td className={`${TD} text-right`}>
                      <span
                        className={`inline-flex items-center justify-end gap-0.5 font-semibold tabular-nums ${
                          session.pnl > 0
                            ? "text-[var(--color-green-strong)]"
                            : session.pnl < 0
                              ? "text-[var(--color-red)]"
                              : "text-[var(--color-text)]"
                        }`}
                      >
                        {session.pnl > 0 ? (
                          <span aria-hidden="true">▲</span>
                        ) : session.pnl < 0 ? (
                          <span aria-hidden="true">▼</span>
                        ) : null}
                        {formatUsd(session.pnl)}
                      </span>
                      {isBest && (
                        <Badge tone="success" className="ml-1.5 align-middle">
                          best
                        </Badge>
                      )}
                    </td>
                    <td className={`${TD} hidden text-right tabular-nums sm:table-cell`}>
                      {delta === null ? (
                        <span className="text-[var(--color-text-muted)]">first run</span>
                      ) : (
                        <span className={delta >= 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}>
                          {formatDelta(delta)}
                        </span>
                      )}
                    </td>
                    <td className={`${TD} hidden text-right tabular-nums sm:table-cell`}>
                      {session.maxDdPct.toFixed(1)}%
                    </td>
                    <td className={`${TD} hidden text-right tabular-nums sm:table-cell`}>{session.fills}</td>
                    <td className={`${TD} px-1 text-center`}>
                      <span className="inline-flex items-center gap-0.5">
                        {/* On a phone the bot's name is the way into the stage,
                            so the two icon buttons wait for `sm`. */}
                        <button
                          type="button"
                          onClick={() => onOpenAt(row, "dry-run")}
                          aria-label={`Open ${session.bot} at the Dry Run stage`}
                          title="Open the Dry Run stage"
                          className={`${ICON_BUTTON} hidden sm:inline-flex`}
                        >
                          <Play aria-hidden="true" className="h-4 w-4" />
                        </button>
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={(event) => setAnalyzing({ row, session, opener: event.currentTarget })}
                          aria-label={`Analyze session ${session.session} of ${session.bot}`}
                        >
                          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                          Analyze
                        </Button>
                        <button
                          type="button"
                          onClick={() => startSession(session.bot)}
                          aria-label={`New dry run session for ${session.bot}`}
                          title="New session"
                          className={`${ICON_BUTTON} hidden sm:inline-flex`}
                        >
                          <Plus aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Below `sm` the table's five required columns would need a sideways
          scroll, so each session becomes a card: session and bot, status, P&L,
          and the two actions that matter on a phone. */}
      <ul className="mt-3 space-y-2 sm:hidden">
        {shown.map((session) => {
          const row = byName.get(session.bot)!;
          const best = bestSession(session.bot, sessions);
          const run = shown.filter((s) => s.bot === session.bot);
          const isBest = !!best && best.id === session.id && run.length > 1 && best.pnl > 0;
          return (
            <li
              key={session.id}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                    Session {session.session}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAt(row, "dry-run")}
                    aria-label={`Open ${session.bot} at the Dry Run stage`}
                    className="max-w-full truncate rounded text-left text-[13px] font-medium text-[var(--color-text)] underline decoration-[var(--color-text-muted)] underline-offset-2 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                  >
                    {session.bot}
                  </button>
                  <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                    {session.started} · {session.runtime} · {session.fills} fills
                  </p>
                </div>
                <StatusCell status={session.status} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`text-[13px] font-semibold tabular-nums ${
                    session.pnl > 0
                      ? "text-[var(--color-green-strong)]"
                      : session.pnl < 0
                        ? "text-[var(--color-red)]"
                        : "text-[var(--color-text)]"
                  }`}
                >
                  {session.pnl > 0 ? "▲ " : session.pnl < 0 ? "▼ " : ""}
                  {formatUsd(session.pnl)}
                  {isBest && (
                    <Badge tone="success" className="ml-1.5 align-middle">
                      best
                    </Badge>
                  )}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={(event) => setAnalyzing({ row, session, opener: event.currentTarget })}
                    aria-label={`Analyze session ${session.session} of ${session.bot}`}
                  >
                    <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                    Analyze
                  </Button>
                  <button
                    type="button"
                    onClick={() => startSession(session.bot)}
                    aria-label={`New dry run session for ${session.bot}`}
                    title="New session"
                    className={ICON_BUTTON}
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" />
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {/* One polite line, so a screen reader hears what was added. */}
      <p role="status" className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
        {status}
      </p>

      {analyzing && (
        <AnalyzePanel
          row={analyzing.row}
          session={analyzing.session}
          returnFocusTo={analyzing.opener}
          onClose={() => setAnalyzing(null)}
          onImprove={() => {
            setAnalyzing(null);
            onOpenAt(analyzing.row, "improve");
          }}
          onDeploy={() => {
            setAnalyzing(null);
            onOpenAt(analyzing.row, "deploy");
          }}
          onRunAgain={() => {
            startSession(analyzing.session.bot);
            setAnalyzing(null);
          }}
        />
      )}
    </section>
  );
}

/**
 * The canned analysis for one session, in a panel beside the table.
 *
 * A dialog: focus moves in on open and back to the opener on close, Tab stays
 * inside, Escape closes. It is not modal over the page in the visual sense —
 * the table stays readable behind it — but the keyboard behaves like one,
 * because there is nothing useful to do behind it while it is open.
 */
function AnalyzePanel({
  row,
  session,
  returnFocusTo,
  onClose,
  onImprove,
  onDeploy,
  onRunAgain,
}: {
  row: Project;
  session: DryRunSession;
  /** Where focus goes on close: the button that opened the panel. */
  returnFocusTo?: HTMLElement | null;
  onClose: () => void;
  onImprove: () => void;
  onDeploy: () => void;
  onRunAgain: () => void;
}) {
  const suggestions = analyzeSession(session);
  const deployable = readyToDeploy(session);
  const rootId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEscapeKey(true, onClose);

  const returnRef = useRef(returnFocusTo);
  useEffect(() => {
    returnRef.current = returnFocusTo;
  });
  useEffect(() => {
    opener.current = document.activeElement;
    panelRef.current?.focus();
    return () => {
      const wanted = returnRef.current;
      const target = wanted && wanted.isConnected ? wanted : (opener.current as HTMLElement | null);
      if (target && target.isConnected) target.focus();
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const inside = !!panelRef.current?.contains(active);
    if (e.shiftKey && (active === first || !inside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !inside)) {
      e.preventDefault();
      first.focus();
    }
  };

  const titleId = `${rootId}-title`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[420px] flex-col overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-2xl focus-visible:outline-none sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={titleId} className="flex items-center gap-2 text-[15px] font-semibold text-[var(--color-text)]">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-[var(--color-primary)]" />
              Analysis · Session {session.session}
            </h3>
            <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-muted)]">
              {session.bot} · {session.runtime} · {session.fills} fills
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close analysis" className={ICON_BUTTON}>
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--color-text)]">
          <span className="font-semibold tabular-nums">{formatUsd(session.pnl)}</span>
          <span className="text-[var(--color-text-muted)]">
            on {session.status === "running" ? "a running session" : `a ${session.runtime} session`}, max drawdown{" "}
            {session.maxDdPct.toFixed(1)}%
          </span>
        </p>

        <Badge tone="neutral" className="mt-2 self-start">
          Sample analysis · not a live model
        </Badge>

        <ol className="mt-3 space-y-2">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
            >
              <p className="flex items-start gap-2 text-[13px] font-medium text-[var(--color-text)]">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-fill)] text-[10px] font-bold text-[var(--on-primary)]">
                  {index + 1}
                </span>
                {suggestion.title}
              </p>
              <p className="mt-1 pl-6 text-[11.5px] leading-relaxed text-[var(--color-text-muted)]">
                {suggestion.detail}
              </p>
              <p className="mt-1.5 pl-6 text-[11.5px] text-[var(--color-text)]">
                Expected: <span className="font-medium">{suggestion.impact}</span>
                <Badge
                  tone={suggestion.risk === "low" ? "success" : suggestion.risk === "medium" ? "warning" : "danger"}
                  className="ml-2 align-middle"
                >
                  {suggestion.risk} risk
                </Badge>
              </p>
            </li>
          ))}
        </ol>

        {session.status === "done" && (
          <div className="mt-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
            <p className="text-[12px] font-semibold text-[var(--color-text)]">Before Deploy</p>
            <ul className="mt-1 space-y-1 text-[11.5px] text-[var(--color-text-muted)]">
              <li className="flex items-center gap-1.5">
                <span aria-hidden="true" className={session.pnl > 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}>
                  {session.pnl > 0 ? "✓" : "✕"}
                </span>
                P&L positive ({formatUsd(session.pnl)})
              </li>
              <li className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={session.maxDdPct <= 5 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}
                >
                  {session.maxDdPct <= 5 ? "✓" : "✕"}
                </span>
                Drawdown inside the 5% guardrail ({session.maxDdPct.toFixed(1)}%)
              </li>
              <li className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-[var(--color-green-strong)]">✓</span>
                Session finished on its own clock
              </li>
            </ul>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <Button variant="primary" onClick={onImprove}>
            Apply in Improve
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={onRunAgain}>
              <FlaskConical aria-hidden="true" className="h-4 w-4" />
              Run again
            </Button>
            {deployable && (
              <Button variant="ghost" className="flex-1" onClick={onDeploy}>
                Continue to Deploy
              </Button>
            )}
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)]">
            {row.name} · sample suggestions; nothing here changes the draft or a live bot.
          </p>
        </div>
      </div>
    </div>
  );
}
