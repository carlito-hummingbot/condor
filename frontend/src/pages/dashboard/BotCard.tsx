/**
 * One bot's card, on the Dashboard page and on the Live Bots page alike.
 *
 * The header says where the bot stands at the top left — a green dot while it
 * runs, a grey dot and "Stopped today 10:15" once it does not — and the top right
 * carries the one thing to do with it: stop it while it runs, or open it in
 * Build's Improve stage once it is stopped. Under the name, two chips say what it
 * is: a tinted type chip with an icon (Agent or Strategy) and a neutral chip with
 * its Trading Style, both words from the Design stage's own vocabulary.
 *
 * The body is the caller's: the Dashboard's numbers, or the Live Bots page's
 * activity feed. A stopped card is drawn muted, with no live indicator.
 */

import { Ban, Bot, Rocket, SlidersHorizontal, Wand2 } from "lucide-react";
import { Link } from "react-router-dom";

import type { AgentCard } from "./sampleData";
import { AgentActivity } from "./AgentActivity";
import { useHideBalances } from "./balances";
import { MiniPriceChart } from "./charts";
import { Money } from "./Money";
import { PRICE_DAYS } from "./sampleData";
import { cardId, stoppedLabel } from "./stoppedBots";

/** What a card's type chip says: the Design stage's two kinds, in words. */
const KIND_LABEL: Record<AgentCard["botKind"], string> = { agent: "Agent", strategy: "Strategy" };

/** The underlined text link both stopped-card controls use. */
const LINK =
  "inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11.5px] font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/40 underline-offset-2 hover:decoration-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

const toned = (value: number) =>
  value >= 0 ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]";
const signed = (value: number, places = 2) =>
  `${value < 0 ? "−" : "+"}${Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })}`;
const usd = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

export function BotCard({
  agent,
  feed = false,
  stoppedAt,
  onStop,
}: {
  agent: AgentCard;
  /** Live Bots page: an activity feed instead of the Dashboard's numbers. */
  feed?: boolean;
  /** Set when the bot is stopped: when, in epoch milliseconds. */
  stoppedAt?: number;
  /**
   * Stop this bot. Only the bot-status page offers it, so this is what puts the
   * button on the card at all: the Dashboard page passes nothing, and its cards
   * have nothing at the top right.
   */
  onStop?: (agent: AgentCard) => void;
}) {
  const stopped = stoppedAt !== undefined;
  const hideBalances = useHideBalances();
  const now = new Date();

  return (
    <article
      data-dash-card=""
      className={`relative flex h-full min-w-0 flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 pb-2 pt-4 ${
        stopped ? "opacity-75" : ""
      }`}
    >
      {/* Top left: live or stopped. Top right: stop it, or improve it. */}
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
          <span
            role="img"
            aria-label={stopped ? "Stopped" : "Live"}
            className={`h-[9px] w-[9px] shrink-0 rounded-full ${
              stopped
                ? "bg-[var(--color-text-muted)]/70"
                : "bg-[var(--color-green)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-green)_26%,transparent)]"
            }`}
          />
          {stopped ? stoppedLabel(stoppedAt, now) : "Live"}
        </span>
        {stopped ? (
          /* Two ways on from a stopped bot, both underlined: improve it, or take
             it back through Deploy. Showcase only: the links go to Build, and
             nothing here deploys anything. */
          <span className="flex shrink-0 items-center gap-2.5">
            <Link
              to={`/build?stage=improve&from=dashboard&item=${encodeURIComponent(cardId(agent.title))}`}
              aria-label={`Improve ${agent.title}`}
              className={LINK}
            >
              <Wand2 aria-hidden="true" className="h-3.5 w-3.5" />
              Improve
            </Link>
            <Link
              to={`/build?stage=deploy&from=dashboard&item=${encodeURIComponent(cardId(agent.title))}`}
              aria-label={`Re-deploy ${agent.title}`}
              className={LINK}
            >
              <Rocket aria-hidden="true" className="h-3.5 w-3.5" />
              Re-deploy
            </Link>
          </span>
        ) : onStop ? (
          <button
            type="button"
            data-stop={cardId(agent.title)}
            onClick={() => onStop?.(agent)}
            aria-label={`Stop ${agent.title}`}
            title="Stop"
            /* Red at rest, so the one control on a live card reads as a stop
               before it is hovered; the tint on hover lifts it further, and the
               label and tooltip mean the colour is never the only signal. */
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-semibold text-[var(--color-red)] hover:bg-[var(--color-red)]/10 focus-visible:ring-2 focus-visible:ring-[var(--color-red)]/60 focus-visible:outline-none sm:h-9"
          >
            <Ban aria-hidden="true" className="h-4 w-4" />
            Stop
          </button>
        ) : null}
      </div>

      <h3 className="text-center text-[19px] font-bold tracking-tight">{agent.title}</h3>
      {/* What the bot is, in one line: a tinted type chip and a plain style chip.
          Static labels, not controls; the pair's name is on the group, so a
          reader hears "Agent, Market Making" rather than two loose words. */}
      <div
        role="group"
        aria-label={`${KIND_LABEL[agent.botKind]}, ${agent.strategyType}`}
        className="mb-2 flex flex-wrap items-center justify-center gap-1.5"
      >
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]"
        >
          {agent.botKind === "agent" ? (
            <Bot className="h-3 w-3" />
          ) : (
            <SlidersHorizontal className="h-3 w-3" />
          )}
          {KIND_LABEL[agent.botKind]}
        </span>
        <span
          aria-hidden="true"
          className="inline-flex items-center rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]"
        >
          {agent.strategyType}
        </span>
      </div>

      {/* The Live Bots page shows what happened, not the numbers the Dashboard
          already carries: same header, an activity feed instead of the body. */}
      {feed ? (
        <div className="pb-2">
          <AgentActivity bot={agent.title} stoppedAt={stoppedAt} />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-3 tabular-nums">
            <div>
              <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">P&amp;L</span>
              <b className={`whitespace-nowrap text-[15px] ${toned(agent.pnl)}`}>
                <Money>{signed(agent.pnl)}</Money> ({agent.pnlPct >= 0 ? "+" : ""}
                {agent.pnlPct.toFixed(1)}%)
              </b>
            </div>
            <div className="ml-auto text-right">
              <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">
                Realized / Unrealized
              </span>
              <b className="whitespace-nowrap text-[15px]">
                <span className={toned(agent.realized)}>
                  <Money>{signed(agent.realized)}</Money>
                </span>{" "}
                /{" "}
                <span className={toned(agent.unrealized)}>
                  <Money>{signed(agent.unrealized)}</Money>
                </span>
              </b>
            </div>
          </div>
          <div className="border-t border-[var(--color-border)] pt-2">
            <MiniPriceChart
              values={agent.pnlSeries}
              labels={PRICE_DAYS}
              pair={agent.pair}
              hideMoney={hideBalances}
            />
          </div>
          <dl className="m-0 tabular-nums">
            {(
              [
                ["Exchange", agent.subtitle, false],
                ["Pair", agent.pair, false],
                ["Filled Orders Qty", agent.filledOrders.toLocaleString("en-US"), false],
                // Volume is money, so it is masked with the rest; the other rows
                // (exchange, pair, quantity, times) are not balances.
                ["Volume", usd(agent.volume), true],
                ["Agent Started", agent.agentStarted, false],
                ["Total Runtime", agent.totalRuntime, false],
              ] as const
            ).map(([label, value, money]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] py-2.5 text-[14.5px]"
              >
                <dt className="shrink-0 text-[var(--color-text-muted)]">{label}</dt>
                <dd className="m-0 min-w-0 text-right font-semibold">
                  {money ? <Money>{value}</Money> : value}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </article>
  );
}
