/**
 * Build > Bots: the Dry Run sessions, one row per bot that opens into its runs.
 *
 * A dry run is a loop, not a step: run a paper session, read it, change one
 * thing, run the next one. The table above answers "which bot is furthest
 * along"; this one answers "how did this bot's paper sessions go, and what
 * should the next one change". The bot is the row, because the bot is the thing
 * an operator is working on; its sessions are the detail underneath it.
 *
 * So there is one row per bot. The row is a button: it holds the bot's name and
 * a one-line summary, and it opens that bot's sessions beneath it. Nothing on a
 * bot row is an action; Open, Analyze and New session sit on the session rows,
 * where they mean something.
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
  ChevronRight,
  CircleStop,
  FlaskConical,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/agent/ConfirmDialog";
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
/** Columns a session row needs: Bot / session, status, four figures and actions. */
const SESSION_COLUMNS = 9;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A stable id fragment for one bot's session group. */
function groupId(bot: string): string {
  return `dry-run-sessions-${bot.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
}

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

/** The one-line summary a bot's row carries when its sessions are closed. */
function botSummary(runs: readonly DryRunSession[]): string {
  const latest = runs[runs.length - 1];
  const best = runs.reduce((top, run) => (run.pnl > top.pnl ? run : top), runs[0]);
  const count = `${runs.length} session${runs.length === 1 ? "" : "s"}`;
  const bestText = best.pnl > 0 ? `best ${formatUsd(best.pnl)}` : "no profitable run yet";
  return `${count} · latest ${SESSION_STATUS_LABEL[latest.status]} · ${bestText}`;
}

export function DryRunSessions({
  rows,
  onOpenAt,
}: {
  /** The Bots table's rows: sessions are only listed for a bot that is there. */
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
  const [pendingDelete, setPendingDelete] = useState<DryRunSession | null>(null);
  // Open on load: every bot with a session still running, because that is the
  // one an operator is watching. Everything else stays closed until asked.
  const [openBots, setOpenBots] = useState<Record<string, boolean>>(() => {
    const open: Record<string, boolean> = {};
    for (const session of DRY_RUN_SESSIONS) {
      if (session.status === "running") open[session.bot] = true;
    }
    return open;
  });

  const groups = rows
    .map((row) => ({
      row,
      runs: sessions.filter((s) => s.bot === row.name).sort((a, b) => a.session - b.session),
    }))
    .filter((group) => group.runs.length > 0);

  const isOpen = (bot: string) => openBots[bot] === true;
  // With every bot closed there is no session row to show figures for, so the
  // table keeps only the column that carries the bot's own name and summary.
  // One open bot brings the rest back.
  const anyOpen = groups.some((group) => isOpen(group.row.name));
  const toggle = (bot: string) => setOpenBots((current) => ({ ...current, [bot]: !current[bot] }));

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
        note: "Started from the Forward Test table",
        tag: "adjusted",
      };
      setSessions((current) => [...current, next]);
      // A new session opens its bot, so the row the operator just added is the
      // one they can see.
      setOpenBots((current) => ({ ...current, [bot]: true }));
      setStatus(`Session ${session} started for ${bot} (sample)`);
    },
    [sessions],
  );

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const { id, bot, session } = pendingDelete;
    setSessions((current) => current.filter((s) => s.id !== id));
    if (analyzing?.session.id === id) setAnalyzing(null);
    setPendingDelete(null);
    setStatus(`Session ${session} of ${bot} removed (sample).`);
  };

  return (
    <section aria-labelledby="dry-run-heading" className="mt-7 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="dry-run-heading"
            tabIndex={-1}
            className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[var(--color-text)] focus-visible:outline-none"
          >
            Forward Test
            <Badge tone="primary">Sample data</Badge>
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            One row per bot. Open a bot to see its paper sessions, then open, analyse or repeat any of them.
          </p>
        </div>
      </div>

      {groups.length === 0 ? (
        <Card className="mt-3">
          <p className="text-[13px] text-[var(--color-text)]">No forward tests yet.</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Open a bot, run its first paper session, and it appears here with its P&amp;L and fills.
          </p>
        </Card>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] xl:block">
            <table className="w-full min-w-[820px] border-collapse">
              <caption className="sr-only">
                Forward test sessions grouped by bot. One row per bot; its sessions are listed under it. Each
                session row carries Open, Analyze and New session.
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className={`${TH} sticky left-0 z-10 bg-[var(--color-surface)]`}>
                    Bot / session
                  </th>
                  {anyOpen && (
                    <>
                  <th scope="col" className={TH}>
                    Status
                  </th>
                  <th scope="col" className={TH}>
                    Started
                  </th>
                  <th scope="col" className={TH}>
                    Runtime
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    P&amp;L
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    vs prior
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Max DD
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    Fills
                  </th>
                  <th scope="col" className={`${TH} text-center`}>
                    Actions
                  </th>
                    </>
                  )}
                </tr>
              </thead>
              {groups.map(({ row, runs }) => {
                const open = isOpen(row.name);
                const id = groupId(row.name);
                return (
                  <tbody key={row.id} id={id}>
                    {/* The bot's own row: a name that opens its sessions, and a
                        summary. No action buttons here on purpose. */}
                    <tr
                      data-bot-row={row.name}
                      className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/40"
                    >
                      <th
                        scope="colgroup"
                        colSpan={anyOpen ? SESSION_COLUMNS : 1}
                        className="sticky left-0 z-10 bg-[var(--color-surface)] p-0 text-left"
                      >
                        <button
                          type="button"
                          onClick={() => toggle(row.name)}
                          aria-expanded={open}
                          aria-controls={id}
                          className="flex w-full items-center gap-2 px-2 py-2.5 text-left focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                        >
                          <ChevronRight
                            aria-hidden="true"
                            className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
                          />
                          <span className="text-[13px] font-semibold text-[var(--color-text)]">{row.name}</span>
                          <span className="truncate text-[11.5px] text-[var(--color-text-muted)]">
                            {botSummary(runs)}
                          </span>
                        </button>
                      </th>
                    </tr>
                    {open &&
                      runs.map((session) => (
                        <SessionRow
                          key={session.id}
                          session={session}
                          sessions={sessions}
                          runCount={runs.length}
                          onOpen={() => onOpenAt(row, "dry-run")}
                          onAnalyze={(opener) => setAnalyzing({ row, session, opener })}
                          onNew={() => startSession(session.bot)}
                          onDelete={() => setPendingDelete(session)}
                        />
                      ))}
                  </tbody>
                );
              })}
            </table>
          </div>

          {/* Below `xl` the table needs a sideways scroll, so a bot is a card
              that opens into its sessions. The table returns at 1280 px and up. */}
          <ul className="mt-3 space-y-2 xl:hidden">
            {groups.map(({ row, runs }) => {
              const open = isOpen(row.name);
              const id = `${groupId(row.name)}-cards`;
              return (
                <li key={row.id} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]">
                  <button
                    type="button"
                    onClick={() => toggle(row.name)}
                    aria-expanded={open}
                    aria-controls={id}
                    className="flex w-full items-start gap-2 p-3 text-left focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-[var(--color-text)]">
                        {row.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">
                        {botSummary(runs)}
                      </span>
                    </span>
                  </button>
                  {open && (
                    <ul id={id} className="space-y-2 border-t border-[var(--color-border)] p-2">
                      {runs.map((session) => {
                        const best = bestSession(session.bot, sessions);
                        const isBest =
                          !!best && best.id === session.id && runs.length > 1 && best.pnl > 0;
                        const delta = pnlDelta(session, sessions);
                        const quietParts = [
                          session.started,
                          delta === null ? "first run" : `vs prior ${formatDelta(delta)}`,
                          `${session.maxDdPct.toFixed(1)}% max DD`,
                        ];
                        return (
                          <li
                            key={session.id}
                            data-session-card={session.id}
                            className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[var(--color-text)]">
                                  Session {session.session}
                                  {isBest && <Badge tone="success">best</Badge>}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                                  {session.runtime} · {session.fills} fills
                                </p>
                                <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                                  <span className="mr-1 font-semibold uppercase tracking-wide text-[10px]">
                                    {session.tag}
                                  </span>
                                  {session.note}
                                </p>
                              </div>
                              <StatusCell status={session.status} />
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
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
                                  onClick={() => onOpenAt(row, "dry-run")}
                                  aria-label={`Open ${session.bot} at the Forward Test stage`}
                                  title="Open the Forward Test stage"
                                  className={ICON_BUTTON}
                                >
                                  <Play aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startSession(session.bot)}
                                  aria-label={`New forward test session for ${session.bot}`}
                                  title="New session"
                                  className={ICON_BUTTON}
                                >
                                  <Plus aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDelete(session)}
                                  aria-label={`Delete session ${session.session} of ${session.bot}`}
                                  title="Delete this sample session"
                                  className={ICON_BUTTON}
                                >
                                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                                </button>
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)]">
                              {quietParts.join(" · ")}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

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

      <ConfirmDialog
        open={!!pendingDelete}
        title={
          pendingDelete
            ? `Delete session ${pendingDelete.session} of ${pendingDelete.bot}?`
            : "Delete session?"
        }
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      >
        This removes that sample session. The bot stays.
      </ConfirmDialog>
    </section>
  );
}

/**
 * One session under its bot. Its number leads the row, because the bot's name
 * is on the row above and the session is what changes from run to run.
 */
function SessionRow({
  session,
  sessions,
  runCount,
  onOpen,
  onAnalyze,
  onNew,
  onDelete,
}: {
  session: DryRunSession;
  sessions: readonly DryRunSession[];
  runCount: number;
  onOpen: () => void;
  onAnalyze: (opener: HTMLElement) => void;
  onNew: () => void;
  onDelete: () => void;
}) {
  const delta = pnlDelta(session, sessions);
  const best = bestSession(session.bot, sessions);
  // "Best" only when it is a run worth calling best: the bot's top P&L, and in
  // profit. The best of two losing sessions is still a losing session.
  const isBest = !!best && best.id === session.id && runCount > 1 && best.pnl > 0;
  return (
    <tr
      data-session-row={session.id}
      className="border-b border-[var(--color-border)]/60 last:border-0 align-top"
    >
      <th
        scope="row"
        className={`${TD} max-w-[260px] border-l-2 border-[var(--color-border)] pl-6 font-normal whitespace-normal`}
      >
        <span className="font-semibold">Session {session.session}</span>
        <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide">{session.tag}</span>
          {session.note}
        </span>
      </th>
      <td className={TD}>
        <StatusCell status={session.status} />
      </td>
      <td className={TD}>{session.started}</td>
      <td className={TD}>{session.runtime}</td>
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
          {session.pnl > 0 ? <span aria-hidden="true">▲</span> : session.pnl < 0 ? <span aria-hidden="true">▼</span> : null}
          {formatUsd(session.pnl)}
        </span>
        {isBest && (
          <Badge tone="success" className="ml-1.5 align-middle">
            best
          </Badge>
        )}
      </td>
      <td className={`${TD} text-right tabular-nums`}>
        {delta === null ? (
          <span className="text-[var(--color-text-muted)]">first run</span>
        ) : (
          <span className={delta >= 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"}>
            {formatDelta(delta)}
          </span>
        )}
      </td>
      <td className={`${TD} text-right tabular-nums`}>{session.maxDdPct.toFixed(1)}%</td>
      <td className={`${TD} text-right tabular-nums`}>{session.fills}</td>
      <td className={`${TD} px-1 text-center`}>
        <span className="inline-flex items-center gap-0.5">
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Open ${session.bot} at the Forward Test stage`}
            title="Open the Forward Test stage"
            className={ICON_BUTTON}
          >
            <Play aria-hidden="true" className="h-4 w-4" />
          </button>
          <Button
            size="sm"
            variant="soft"
            onClick={(event) => onAnalyze(event.currentTarget)}
            aria-label={`Analyze session ${session.session} of ${session.bot}`}
          >
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Analyze
          </Button>
          <button
            type="button"
            onClick={onNew}
            aria-label={`New forward test session for ${session.bot}`}
            title="New session"
            className={ICON_BUTTON}
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete session ${session.session} of ${session.bot}`}
            title="Delete this sample session"
            className={ICON_BUTTON}
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </button>
        </span>
      </td>
    </tr>
  );
}

/**
 * The canned analysis for one session, in a panel beside the table.
 *
 * A dialog: focus moves in on open and back to the opener on close, Tab stays
 * inside, Escape closes. It is not modal over the page in the visual sense,
 * the table stays readable behind it, but the keyboard behaves like one,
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
                P&amp;L positive ({formatUsd(session.pnl)})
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
