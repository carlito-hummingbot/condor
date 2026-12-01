/**
 * Build > Bots: the Backtest table, between Design and Dry Run.
 *
 * A backtest answers one question: did this design work on that history, after
 * costs. A bot gets more than one run, because the point of a rerun is to
 * change one thing and read the result beside the run before it. So this table
 * is built like Dry Run's: one row per bot, and that row opens into the bot's
 * runs.
 *
 * Nothing on a bot row is an action; its row is a button holding the bot's name
 * and a one-line summary of how its runs went. Open and Dry Run sit on the run
 * rows, where they mean something: Open goes back to the Backtest stage for
 * that bot, and Dry Run carries the run you accept on to a paper session, which
 * is the next stage of the same lifecycle.
 *
 * With every bot closed there is no run row to show figures for, so the table
 * keeps only the column that carries the bot's own name and summary, and the
 * other eight headers leave the DOM rather than hide in CSS. One open bot
 * brings them back.
 *
 * Sample data only (`sample/backtestRuns.ts`): nothing is replayed or fetched.
 */

import { Activity, CircleStop, ChevronRight, FlaskConical, Play, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/agent/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

import { phaseOf, type Project } from "./projectModel";
import type { StageId } from "./types";
import {
  BACKTEST_RUNS,
  BACKTEST_STATUS_LABEL,
  bestRun,
  formatSignedPct,
  formatSignedUsd,
  type BacktestRun,
  type BacktestStatus,
} from "./sample/backtestRuns";

const TH =
  "px-1.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]";
const TD = "whitespace-nowrap px-1.5 py-2 text-[12.5px] text-[var(--color-text)]";
/** A row action: 44 px on a phone, 36 px from `sm` up. */
const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none sm:h-9 sm:w-9";
/** Columns a run row needs: Bot / run, status, period, venue, four figures and actions. */
const RUN_COLUMNS = 9;

/** A stable id fragment for one bot's run group. */
function groupId(bot: string): string {
  return `backtest-runs-${bot.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
}

/** Status: a word, a glyph and a colour, never colour alone. */
function StatusCell({ status }: { status: BacktestStatus }) {
  const tone =
    status === "done"
      ? "text-[var(--color-green-strong)]"
      : status === "failed"
        ? "text-[var(--color-red)]"
        : "text-[var(--color-primary)]";
  const Icon = status === "done" ? null : status === "failed" ? CircleStop : Activity;
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${tone}`}>
      {Icon ? <Icon aria-hidden="true" className="h-3.5 w-3.5" /> : <span aria-hidden="true">✓</span>}
      {BACKTEST_STATUS_LABEL[status]}
    </span>
  );
}

/** Net P&L with its sign and the percent underneath, or a dash while running. */
function PnlCell({ run, align = "end" }: { run: BacktestRun; align?: "end" | "start" }) {
  if (run.netPnl === null) return <span className="text-[var(--color-text-muted)]">—</span>;
  const up = run.netPnl > 0;
  return (
    <span className={`inline-flex flex-col ${align === "end" ? "items-end text-right" : "items-start"}`}>
      <span
        className={`font-semibold tabular-nums ${
          run.netPnl === 0
            ? "text-[var(--color-text)]"
            : up
              ? "text-[var(--color-green-strong)]"
              : "text-[var(--color-red)]"
        }`}
      >
        {up ? "▲ " : run.netPnl < 0 ? "▼ " : ""}
        {formatSignedUsd(run.netPnl)}
      </span>
      <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">{formatSignedPct(run.netPct)}</span>
    </span>
  );
}

/** The one-line summary a bot's row carries whether it is open or closed. */
function botSummary(runs: readonly BacktestRun[]): string {
  const latest = runs[runs.length - 1];
  const best = bestRun(runs);
  const count = `${runs.length} run${runs.length === 1 ? "" : "s"}`;
  const bestText = best && (best.netPnl ?? 0) > 0 ? `best ${formatSignedUsd(best.netPnl ?? 0)}` : "no profitable run yet";
  return `${count} · latest ${BACKTEST_STATUS_LABEL[latest.status]} · ${bestText}`;
}

export function BacktestRuns({
  rows,
  onOpenAt,
}: {
  /** The Design table's rows: a run is only listed for a bot that is there. */
  rows: readonly Project[];
  /** Open one bot at a stage of the lifecycle (Backtest, Dry Run). */
  onOpenAt: (row: Project, stage: StageId) => void;
}) {
  const [runs, setRuns] = useState<BacktestRun[]>(() => [...BACKTEST_RUNS]);
  // Open on load: every bot with a run still going, because that is the one an
  // operator is watching. Everything else stays closed until asked.
  const [openBots, setOpenBots] = useState<Record<string, boolean>>(() => {
    const open: Record<string, boolean> = {};
    for (const run of BACKTEST_RUNS) {
      if (run.status === "running") open[run.bot] = true;
    }
    return open;
  });
  const [status, setStatus] = useState("");
  const [pendingDelete, setPendingDelete] = useState<BacktestRun | null>(null);

  // Only bots whose Design phase is Backtest. Later phases leave this list.
  const groups = rows
    .filter((row) => phaseOf(row.draft).stage === "backtest")
    .map((row) => ({
      row,
      runs: runs.filter((run) => run.bot === row.name).sort((a, b) => a.run - b.run),
    }))
    .filter((group) => group.runs.length > 0);

  const isOpen = (bot: string) => openBots[bot] === true;
  const anyOpen = groups.some((group) => isOpen(group.row.name));
  const toggle = (bot: string) => setOpenBots((current) => ({ ...current, [bot]: !current[bot] }));

  const toDryRun = (bot: string, run: number) =>
    setStatus(`Run ${run} of ${bot} accepted, opening Forward Test (sample)`);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const { id, bot, run } = pendingDelete;
    setRuns((current) => current.filter((r) => r.id !== id));
    setPendingDelete(null);
    setStatus(`Run ${run} of ${bot} removed (sample).`);
  };

  return (
    <section aria-labelledby="backtest-heading" className="mt-7 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="backtest-heading"
            tabIndex={-1}
            className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[var(--color-text)] focus-visible:outline-none"
          >
            Backtest
            <Badge tone="primary">Sample data</Badge>
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            One row per bot. Open a bot to see its runs on past candles, then open one again or send the run you
            accept on to Forward Test.
          </p>
        </div>
      </div>

      {groups.length === 0 ? (
        <Card className="mt-3">
          <p className="text-[13px] text-[var(--color-text)]">No backtests yet.</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Open a bot and run its Design on a past period. The run appears here with its P&amp;L, drawdown and
            fills.
          </p>
        </Card>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] xl:block">
            <table className="w-full min-w-[880px] border-collapse">
              <caption className="sr-only">
                Backtests grouped by bot. One row per bot; its runs are listed under it. Each run row carries its
                status, the period and venue it assumed, its figures, and Open and Forward Test.
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className={`${TH} sticky left-0 z-10 bg-[var(--color-surface)]`}>
                    Bot / run
                  </th>
                  {anyOpen && (
                    <>
                      <th scope="col" className={TH}>
                        Status
                      </th>
                      <th scope="col" className={TH}>
                        Period
                      </th>
                      <th scope="col" className={TH}>
                        Venue
                      </th>
                      <th scope="col" className={`${TH} text-right`}>
                        Net P&amp;L
                      </th>
                      <th scope="col" className={`${TH} text-right`}>
                        Max DD
                      </th>
                      <th scope="col" className={`${TH} text-right`}>
                        Sharpe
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
              {groups.map(({ row, runs: botRuns }) => {
                const open = isOpen(row.name);
                const id = groupId(row.name);
                const best = bestRun(botRuns);
                return (
                  <tbody key={row.id} id={id}>
                    {/* The bot's own row: a name that opens its runs, and a
                        summary. No action buttons here on purpose. */}
                    <tr
                      data-backtest-bot={row.name}
                      className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/40"
                    >
                      <th
                        scope="colgroup"
                        colSpan={anyOpen ? RUN_COLUMNS : 1}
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
                            {botSummary(botRuns)}
                          </span>
                        </button>
                      </th>
                    </tr>
                    {open &&
                      botRuns.map((run) => {
                        const isBest = !!best && best.id === run.id && botRuns.length > 1 && (best.netPnl ?? 0) > 0;
                        return (
                          <tr
                            key={run.id}
                            data-run-row={run.id}
                            className="border-b border-[var(--color-border)] align-top last:border-0"
                          >
                            <th
                              scope="row"
                              className={`${TD} sticky left-0 z-10 max-w-[260px] whitespace-normal bg-[var(--color-surface)] pl-7 font-normal`}
                            >
                              <span className="text-[12px] font-semibold text-[var(--color-text)]">Run {run.run}</span>
                              {isBest && (
                                <Badge tone="success" className="ml-1.5 align-middle">
                                  best
                                </Badge>
                              )}
                              <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">
                                <span className="mr-1 font-semibold uppercase tracking-wide text-[10px]">
                                  {run.tag}
                                </span>
                                {run.note}
                              </span>
                            </th>
                            <td className={TD}>
                              <StatusCell status={run.status} />
                            </td>
                            <td className={`${TD} whitespace-normal`}>{run.period}</td>
                            <td className={`${TD} whitespace-normal`}>{run.venue}</td>
                            <td className={`${TD} text-right`}>
                              <PnlCell run={run} />
                            </td>
                            <td className={`${TD} text-right tabular-nums`}>
                              {run.maxDdPct === null ? "—" : `${run.maxDdPct.toFixed(1)}%`}
                            </td>
                            <td className={`${TD} text-right tabular-nums`}>
                              {run.sharpe === null ? (
                                <span className="text-[var(--color-text-muted)]">—</span>
                              ) : (
                                run.sharpe.toFixed(1)
                              )}
                            </td>
                            <td className={`${TD} text-right tabular-nums`}>
                              {run.trades === null ? "—" : run.trades.toLocaleString("en-US")}
                            </td>
                            <td className={`${TD} px-1 text-center`}>
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    toDryRun(run.bot, run.run);
                                    onOpenAt(row, "dry-run");
                                  }}
                                  aria-label={`Send run ${run.run} of ${run.bot} to Forward Test`}
                                  title="Send this run on to Forward Test"
                                  className={ICON_BUTTON}
                                >
                                  <FlaskConical aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenAt(row, "backtest")}
                                  aria-label={`Open the Backtest stage for ${run.bot}`}
                                  title="Open the Backtest stage"
                                  className={ICON_BUTTON}
                                >
                                  <Play aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDelete(run)}
                                  aria-label={`Delete run ${run.run} of ${run.bot}`}
                                  title="Delete this sample run"
                                  className={ICON_BUTTON}
                                >
                                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                                </button>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                );
              })}
            </table>
          </div>

          {/* Below `xl` the table needs a sideways scroll, so a bot is a card
              that opens into its runs. The table returns at 1280 px and up. */}
          <ul className="mt-3 space-y-2 xl:hidden">
            {groups.map(({ row, runs: botRuns }) => {
              const open = isOpen(row.name);
              const id = `${groupId(row.name)}-cards`;
              const best = bestRun(botRuns);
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
                        {botSummary(botRuns)}
                      </span>
                    </span>
                  </button>
                  {open && (
                    <ul id={id} className="space-y-2 border-t border-[var(--color-border)] p-2">
                      {botRuns.map((run) => {
                        const isBest = !!best && best.id === run.id && botRuns.length > 1 && (best.netPnl ?? 0) > 0;
                        const quietParts = [
                          run.sharpe === null ? null : `Sharpe ${run.sharpe.toFixed(1)}`,
                          run.maxDdPct === null ? null : `${run.maxDdPct.toFixed(1)}% max DD`,
                          run.trades === null ? null : `${run.trades.toLocaleString("en-US")} fills`,
                        ].filter(Boolean);
                        return (
                          <li
                            key={run.id}
                            data-run-card={run.id}
                            className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[var(--color-text)]">
                                  Run {run.run}
                                  {isBest && <Badge tone="success">best</Badge>}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                                  {run.period} · {run.venue}
                                </p>
                                <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                                  <span className="mr-1 font-semibold uppercase tracking-wide text-[10px]">
                                    {run.tag}
                                  </span>
                                  {run.note}
                                </p>
                              </div>
                              <StatusCell status={run.status} />
                            </div>
                            <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                              <PnlCell run={run} align="start" />
                              <span className="inline-flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    toDryRun(run.bot, run.run);
                                    onOpenAt(row, "dry-run");
                                  }}
                                  aria-label={`Send run ${run.run} of ${run.bot} to Forward Test`}
                                  title="Send this run on to Forward Test"
                                  className={ICON_BUTTON}
                                >
                                  <FlaskConical aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenAt(row, "backtest")}
                                  aria-label={`Open the Backtest stage for ${run.bot}`}
                                  title="Open the Backtest stage"
                                  className={ICON_BUTTON}
                                >
                                  <Play aria-hidden="true" className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDelete(run)}
                                  aria-label={`Delete run ${run.run} of ${run.bot}`}
                                  title="Delete this sample run"
                                  className={ICON_BUTTON}
                                >
                                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                                </button>
                              </span>
                            </div>
                            {quietParts.length > 0 && (
                              <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)]">
                                {quietParts.join(" · ")}
                              </p>
                            )}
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

      {/* One polite line, so a screen reader hears what changed. */}
      <p role="status" className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
        {status}
      </p>

      <ConfirmDialog
        open={!!pendingDelete}
        title={pendingDelete ? `Delete run ${pendingDelete.run} of ${pendingDelete.bot}?` : "Delete run?"}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      >
        This removes that sample run. The bot stays.
      </ConfirmDialog>
    </section>
  );
}
