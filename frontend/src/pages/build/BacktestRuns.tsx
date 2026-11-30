/**
 * Build > Bots: the Backtest table, between Design and Dry Run.
 *
 * A backtest answers one question: did this design work on that history, after
 * costs. So the row carries the conditions the answer belongs to (period,
 * venue, pair), the figures a trader glances at (net P&L, drawdown, Sharpe,
 * fills) and the one line that says what the run tested or why it stopped.
 * Dry Run stays the place for paper sessions on live data; nothing here is a
 * live session.
 *
 * One row per bot: the table reads as a column of the same bots the Design
 * table lists, at the stage after it. A run that is still going or that failed
 * says so in words, a glyph and a colour, never colour alone.
 *
 * Sample data only (`sample/backtestRuns.ts`): nothing is replayed or fetched.
 */

import { AlertTriangle, Check, Play, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import type { Project } from "./projectModel";
import type { StageId } from "./types";
import {
  BACKTEST_RUNS,
  BACKTEST_STATUS_LABEL,
  formatSignedPct,
  formatSignedUsd,
  runIsGood,
  runsSummary,
  type BacktestRun,
  type BacktestStatus,
} from "./sample/backtestRuns";

const TH =
  "px-1.5 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]";
const TD = "whitespace-nowrap px-1.5 py-2 text-[12.5px] text-[var(--color-text)]";
/** A row action: 44 px on a phone, 36 px from `sm` up. */
const ICON_BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none sm:h-9 sm:w-9";

/** Status: a word, a glyph and a colour, never colour alone. */
function StatusCell({ status }: { status: BacktestStatus }) {
  const tone =
    status === "done"
      ? "text-[var(--color-green-strong)]"
      : status === "failed"
        ? "text-[var(--color-red)]"
        : "text-[var(--color-primary)]";
  const Icon = status === "done" ? Check : status === "failed" ? AlertTriangle : null;
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${tone}`}>
      {Icon ? (
        <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      ) : (
        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none" />
      )}
      {BACKTEST_STATUS_LABEL[status]}
    </span>
  );
}

/** Net P&L with its sign and a direction arrow, and the percent beside it. */
function PnlCell({ run }: { run: BacktestRun }) {
  if (run.netPnl === null) {
    return <span className="text-[var(--color-text-muted)]">—</span>;
  }
  const up = run.netPnl > 0;
  const flat = run.netPnl === 0;
  return (
    <span className="inline-flex flex-col items-end">
      <span
        className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
          flat ? "text-[var(--color-text)]" : up ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"
        }`}
      >
        {flat ? null : up ? (
          <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
        ) : (
          <TrendingDown aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        {formatSignedUsd(run.netPnl)}
      </span>
      <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">{formatSignedPct(run.netPct)}</span>
    </span>
  );
}

export function BacktestRuns({
  rows,
  onOpenAt,
}: {
  /** The Design table's rows: a run is only listed for a bot that is there. */
  rows: readonly Project[];
  /** Open one bot at a stage of the lifecycle (Backtest). */
  onOpenAt: (row: Project, stage: StageId) => void;
}) {
  const [runs, setRuns] = useState<BacktestRun[]>(() => [...BACKTEST_RUNS]);
  const [status, setStatus] = useState("");

  const byName = new Map(rows.map((row) => [row.name, row]));
  const order = new Map(rows.map((row, index) => [row.name, index]));
  const shown = runs
    .filter((run) => byName.has(run.bot))
    .sort((a, b) => (order.get(a.bot) ?? 0) - (order.get(b.bot) ?? 0));

  const rerun = (run: BacktestRun) => {
    setRuns((current) =>
      current.map((item) =>
        item.id === run.id
          ? { ...item, status: "running", sharpe: null, note: "Re-run started, sample only" }
          : item,
      ),
    );
    setStatus(`Re-running the backtest for ${run.bot} (sample)`);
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
            One run per bot on past candles, before any paper session: what the design would have done, after
            costs.
          </p>
        </div>
        {shown.length > 0 && (
          <p className="text-[11.5px] text-[var(--color-text-muted)]">{runsSummary(shown)}</p>
        )}
      </div>

      {shown.length === 0 ? (
        <Card className="mt-3">
          <p className="text-[13px] text-[var(--color-text)]">No backtests yet.</p>
          <p className="mt-0.5 text-[12.5px] text-[var(--color-text-muted)]">
            Open a bot and run its Design on a past period. The run appears here with its P&amp;L, drawdown and
            fills.
          </p>
        </Card>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] sm:block">
            <table className="w-full min-w-[860px] border-collapse">
              <caption className="sr-only">
                One backtest run per bot: status, the period and venue it assumed, its net profit and loss,
                drawdown, Sharpe and fills, with Open and Re-run for each row.
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className={`${TH} sticky left-0 z-10 bg-[var(--color-surface)]`}>
                    Bot
                  </th>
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
                </tr>
              </thead>
              <tbody>
                {shown.map((run) => {
                  const row = byName.get(run.bot)!;
                  const good = runIsGood(run);
                  return (
                    <tr
                      key={run.id}
                      data-backtest-row={run.id}
                      className="border-b border-[var(--color-border)] last:border-0 align-top"
                    >
                      <th
                        scope="row"
                        className={`${TD} sticky left-0 z-10 max-w-[200px] whitespace-normal bg-[var(--color-surface)] font-normal`}
                      >
                        <span className="font-semibold">{run.bot}</span>
                        <span className="mt-0.5 block text-[11px] text-[var(--color-text-muted)]">{run.note}</span>
                      </th>
                      <td className={TD}>
                        <StatusCell status={run.status} />
                      </td>
                      <td className={`${TD} whitespace-normal`}>{run.period}</td>
                      <td className={`${TD} whitespace-normal`}>{run.venue}</td>
                      <td className={`${TD} text-right`}>
                        <span className="inline-flex items-center justify-end gap-1.5">
                          <PnlCell run={run} />
                          {good && <Badge tone="success">Ready</Badge>}
                        </span>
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
                        <span className="inline-flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onOpenAt(row, "backtest")}
                            aria-label={`Open ${run.bot} at the Backtest stage`}
                            title="Open the Backtest stage"
                            className={ICON_BUTTON}
                          >
                            <Play aria-hidden="true" className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => rerun(run)}
                            aria-label={`Re-run the backtest for ${run.bot}`}
                            title="Re-run"
                            disabled={run.status === "running"}
                            className={`${ICON_BUTTON} disabled:cursor-not-allowed disabled:opacity-40`}
                          >
                            <RotateCcw aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Below `sm` a run is a card: bot and status, the conditions, then
              the two figures that decide whether to run it again. */}
          <ul className="mt-3 space-y-2 sm:hidden">
            {shown.map((run) => {
              const row = byName.get(run.bot)!;
              const good = runIsGood(run);
              return (
                <li
                  key={run.id}
                  data-backtest-card={run.id}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--color-text)]">{run.bot}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">{run.period}</p>
                    </div>
                    <StatusCell status={run.status} />
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                    {run.venue}
                    <span className="mx-1" aria-hidden="true">
                      ·
                    </span>
                    {run.note}
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div>
                      <PnlCell run={run} />
                      <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                        {run.maxDdPct === null ? "no drawdown yet" : `${run.maxDdPct.toFixed(1)}% max DD`}
                        {run.sharpe === null ? "" : ` · Sharpe ${run.sharpe.toFixed(1)}`}
                        {run.trades === null ? "" : ` · ${run.trades.toLocaleString("en-US")} fills`}
                      </p>
                      {good && (
                        <Badge tone="success" className="mt-1">
                          Ready
                        </Badge>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <Button
                        size="sm"
                        variant="soft"
                        onClick={() => onOpenAt(row, "backtest")}
                        aria-label={`Open ${run.bot} at the Backtest stage`}
                      >
                        <Play aria-hidden="true" className="h-3.5 w-3.5" />
                        Open
                      </Button>
                      <button
                        type="button"
                        onClick={() => rerun(run)}
                        aria-label={`Re-run the backtest for ${run.bot}`}
                        title="Re-run"
                        disabled={run.status === "running"}
                        className={`${ICON_BUTTON} disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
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
    </section>
  );
}
