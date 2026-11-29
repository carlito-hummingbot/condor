import { useState, type ReactNode } from "react";
import { Bot, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { PageNav } from "@/components/nav/PageNav";

import { useDashboardTitle, useDisplayName } from "@/hooks/useDisplayName";
import { formatDateTime } from "@/lib/formatters";
import { DEFAULT_DASHBOARD_TITLE } from "@/lib/onboarding";
import { AgentActivity } from "./dashboard/AgentActivity";
import { ChartsPage } from "./dashboard/ChartsPage";
import { BarChart, Gauge, MiniPriceChart, PriceChart, Sparkline } from "./dashboard/charts";
import { BTC_SNAPSHOT, PRICE_DAYS, SAMPLE, type AgentCard } from "./dashboard/sampleData";

/**
 * The showcase Dashboard: what a trader looks at first. Sample data only.
 *
 * Lives on `preview/combined` and nowhere else. Every number comes from
 * `dashboard/sampleData.ts`; nothing is fetched, nothing refreshes, and the
 * "Sample data" badges say so on the page. The real Dashboard is a later
 * proposal.
 */

const UP = "text-[var(--color-green)]";
const DOWN = "text-[var(--color-red)]";

const usd = (n: number, digits = 0) =>
  `$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
/** "+$412.80" or "-$22.60". */
const signed = (n: number, digits = 0) => `${n < 0 ? "-" : "+"}${usd(n, digits)}`;
const tone = (n: number) => (n < 0 ? DOWN : UP);
/** The meter's bands: fear below 40, neutral to 60, greed above, as the gauge draws them. */
const meterTone = (v: number) => (v < 40 ? DOWN : v < 60 ? "text-[var(--color-yellow)]" : UP);

function SampleBadge() {
  return (
    <span className="rounded-full border border-[var(--color-primary)]/55 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
      Sample data
    </span>
  );
}

/** "Real BTC snapshot - Binance - 29 Nov 2026, 08:43 UTC": what the numbers are,
 *  where they came from and when. Never "live": nothing here refreshes. */
function snapshotStamp(iso: string): string {
  const [date, time] = iso.split("T");
  const [year, month, day] = date.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(day)} ${months[Number(month) - 1]} ${year}, ${time.slice(0, 5)} UTC`;
}

function SnapshotNote({ source }: { source: string }) {
  return (
    <p className="mt-2 text-[11.5px] leading-snug text-[var(--color-text-muted)]">
      Real BTC snapshot · {source} · {snapshotStamp(BTC_SNAPSHOT.capturedAt)}
    </p>
  );
}

function LiveDot({ label = "Live" }: { label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider ${UP}`}>
      <i
        aria-hidden="true"
        className="h-2 w-2 rounded-full bg-[var(--color-green)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-green)_28%,transparent)]"
      />
      {label}
    </span>
  );
}

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <article className="min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
      <h2 className="mb-2 flex items-center justify-between text-[13px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {title}
        {aside}
      </h2>
      {children}
    </article>
  );
}

function dayLabels(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (count - 1 - i));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  });
}

function hourLabels(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now);
    d.setHours(now.getHours() - (count - 1 - i));
    return `${String(d.getHours()).padStart(2, "0")}:00`;
  });
}

/** What a card's type chip says: the Design stage's two kinds, in words. */
const KIND_LABEL: Record<AgentCard["botKind"], string> = { agent: "Agent", strategy: "Strategy" };

function AgentCardView({ agent, feed = false }: { agent: AgentCard; feed?: boolean }) {
  return (
    <article className="relative h-full min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 pb-2 pt-4">
      <span
        role="img"
        aria-label="Live"
        className="absolute right-3.5 top-3.5 h-[9px] w-[9px] rounded-full bg-[var(--color-green)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-green)_26%,transparent)]"
      />
      <h3 className="text-center text-[19px] font-bold tracking-tight">{agent.title}</h3>
      {/* What the bot is, in one line: a tinted type chip and a plain style
          chip. Static labels, not controls; the pair's name is on the group, so
          a reader hears "Agent, Market Making" rather than two loose words. */}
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
          <AgentActivity bot={agent.title} />
        </div>
      ) : (
        <>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pb-3 tabular-nums">
        <div>
          <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">P&amp;L</span>
          <b className={`whitespace-nowrap text-[15px] ${tone(agent.pnl)}`}>
            {signed(agent.pnl, 2)} ({agent.pnlPct >= 0 ? "+" : ""}
            {agent.pnlPct.toFixed(1)}%)
          </b>
        </div>
        <div className="ml-auto text-right">
          <span className="mb-0.5 block text-[12.5px] text-[var(--color-text-muted)]">Realized / Unrealized</span>
          <b className="whitespace-nowrap text-[15px]">
            <span className={tone(agent.realized)}>{signed(agent.realized, 2)}</span> /{" "}
            <span className={tone(agent.unrealized)}>{signed(agent.unrealized, 2)}</span>
          </b>
        </div>
      </div>
      <div className="border-t border-[var(--color-border)] pt-2">
        <MiniPriceChart values={agent.pnlSeries} labels={PRICE_DAYS} pair={agent.pair} />
      </div>
      <dl className="m-0 tabular-nums">
        {(
          [
            // The venue used to sit under the name; it is a detail row now.
            ["Exchange", agent.subtitle],
            ["Pair", agent.pair],
            ["Filled Orders Qty", agent.filledOrders.toLocaleString("en-US")],
            ["Volume", usd(agent.volume)],
            ["Agent Started", agent.agentStarted],
            ["Total Runtime", agent.totalRuntime],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] py-2.5 text-[14.5px]">
            <dt className="shrink-0 text-[var(--color-text-muted)]">{label}</dt>
            <dd className="m-0 min-w-0 text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
        </>
      )}
    </article>
  );
}

type DashboardTab = "dashboard" | "live-bots" | "charts" | "sentiments" | "news";

const DASHBOARD_TABS: readonly { id: DashboardTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "live-bots", label: "Live Bots" },
  // One chart to look at a price on: its own page, next to the bots.
  { id: "charts", label: "Charts" },
  { id: "sentiments", label: "Sentiments" },
  { id: "news", label: "News" },
];

export function Dashboard() {
  const name = useDisplayName();
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab: DashboardTab = DASHBOARD_TABS.some((t) => t.id === raw) ? (raw as DashboardTab) : "dashboard";
  const select = (id: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", id);
      return next;
    });
  const savedTitle = useDashboardTitle();
  // The title chosen in Account or the wizard replaces the page heading; without one it reads "Condor Dashboard".
  const heading = savedTitle === DEFAULT_DASHBOARD_TITLE ? "Condor Dashboard" : savedTitle;
  // Taken once on load: nothing on this page refreshes, so "Updated" says when it was drawn.
  const [now] = useState(() => new Date());
  const { funds, pnl, meter, btc } = SAMPLE;

  return (
    <div className="mx-auto w-full max-w-[1400px] text-[var(--color-text)]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">{heading}</h1>
          <p className="mt-1 text-[15px] text-[var(--color-text-muted)]">Welcome back, {name}.</p>
        </div>
        <div className="flex items-center gap-2.5 whitespace-nowrap text-[13px] text-[var(--color-text-muted)]">
          <SampleBadge />
          <span>Updated {formatDateTime(now.getTime())}</span>
        </div>
      </header>

      <div className="mt-4">
        <PageNav
          label="Dashboard sections"
          idPrefix="dashboard"
          current={tab}
          onSelect={select}
          items={DASHBOARD_TABS.map((t) => ({ id: t.id, label: t.label }))}
        />
      </div>

      <div role="tabpanel" id={`dashboard-panel-${tab}`} aria-labelledby={`dashboard-tab-${tab}`}>
      {tab === "dashboard" && (
      <>
      <section aria-label="Summary" className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="Combined Funds">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-[30px] font-bold leading-tight tracking-tight">{usd(funds.total)}</div>
              <div className={`mt-1 text-sm ${UP}`}>{signed(funds.today)} today</div>
            </div>
            <Sparkline values={funds.spark} />
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Spot {usd(funds.spot)} · Perps {usd(funds.perps)}
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            {funds.accounts} accounts, {funds.botsRunning} bots running
          </div>
        </Card>
        <Card title="Combined P&L">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className={`text-[30px] font-bold leading-tight tracking-tight ${tone(pnl.total)}`}>{signed(pnl.total)}</div>
              <div className={`mt-1 text-sm ${tone(pnl.total)}`}>+{pnl.sincePct}% since start</div>
            </div>
            <Sparkline values={pnl.spark} />
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Realized {signed(pnl.realized)} · Unrealized {signed(pnl.unrealized)}
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Today {signed(pnl.today)} (+{pnl.todayPct.toFixed(1)}%)
          </div>
        </Card>
        <Card title="BTC Meter">
          <div className="-mt-1 flex flex-col items-center">
            <Gauge value={meter.value} />
            <div className="mt-0.5 text-center leading-tight">
              <b className="block text-[26px]">{meter.value}</b>
              <span className={`text-[13px] font-semibold ${meterTone(meter.value)}`}>{meter.label}</span>
            </div>
          </div>
          <SnapshotNote source={BTC_SNAPSHOT.meter.source} />
        </Card>
        <Card title="BTC Price Timeframes">
          <div className="text-[30px] font-bold leading-tight tracking-tight">{usd(btc.price)}</div>
          <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1.5">
            {btc.changes.map((c) => (
              <div
                key={c.label}
                className="flex items-baseline justify-between rounded-lg bg-[var(--color-text-muted)]/10 px-2.5 py-1.5 text-sm"
              >
                <span className="text-[var(--color-text-muted)]">{c.label}</span>
                <b className={tone(c.pct)}>
                  {c.pct >= 0 ? "+" : "-"}
                  {Math.abs(c.pct).toFixed(1)}%
                </b>
              </div>
            ))}
          </div>
          <SnapshotNote source={BTC_SNAPSHOT.source} />
        </Card>
      </section>

      <section aria-label="P&L charts" className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <Card title="Daily P&L (Combined)">
          <BarChart values={SAMPLE.daily} labels={dayLabels(now, SAMPLE.daily.length)} labelEvery={3} ticks={[500, 1000]} />
        </Card>
        <Card title="Hourly P&L (Combined)">
          <BarChart values={SAMPLE.hourly} labels={hourLabels(now, SAMPLE.hourly.length)} labelEvery={6} ticks={[40, 80]} />
        </Card>
      </section>

      <section aria-label="Market" className="mt-3.5 grid grid-cols-1 gap-3.5 xl:grid-cols-[1.5fr_1fr]">
        <Card title="BTC hourly">
          <PriceChart values={btc.hourly} labels={hourLabels(now, btc.hourly.length)} />
          <SnapshotNote source={BTC_SNAPSHOT.source} />
        </Card>
        <Card title="Top News" aside={<SampleBadge />}>
          <ul className="m-0 list-none p-0">
            {SAMPLE.news.map((n) => (
              <li
                key={n.headline}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-t border-[var(--color-border)] py-2.5 text-[14.5px] first:border-t-0 first:pt-0.5"
              >
                <span className="min-w-[62px] rounded-[5px] bg-[var(--color-primary)]/15 px-1.5 py-0.5 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                  {n.tag}
                </span>
                {/* Example links: they go nowhere. */}
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="w-fit max-w-full truncate border-b border-[var(--color-primary)]/55 text-[var(--color-text)] no-underline"
                >
                  {n.headline}
                </a>
                <span className="text-[13px] text-[var(--color-text-muted)]">{n.ago}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11.5px] text-[var(--color-text-muted)]">Example headlines and links.</p>
        </Card>
      </section>

      <h2 className="mb-2.5 mt-5 flex items-center gap-3 text-base font-semibold">
        Live Bots
        <LiveDot label={`${SAMPLE.agents.length} running`} />
      </h2>
      <section aria-label="Live bots" className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {SAMPLE.agents.map((a) => (
          <AgentCardView key={a.title} agent={a} />
        ))}
      </section>
      </>
      )}

      {tab === "live-bots" && (
        <section aria-label="Live bots" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">Live Bots</h2>
            <LiveDot label={`${SAMPLE.agents.length} running`} />
            <SampleBadge />
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            The same three sample bots as the Dashboard, on their own page. Sample data: nothing here refreshes.
          </p>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {SAMPLE.agents.map((a) => (
              <AgentCardView key={a.title} agent={a} feed />
            ))}
          </div>
        </section>
      )}

      {tab === "charts" && <ChartsPage />}

      {tab === "sentiments" && (
        <section aria-label="Sentiments" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">Sentiments</h2>
            <SampleBadge />
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            Where the mood sits, sample only: the meter on the Dashboard is the price side of the same idea.
          </p>
          <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 md:grid-cols-2">
            {SAMPLE.sentiments.map((row) => (
              <li
                key={row.source}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-semibold">{row.source}</span>
                  <b className={`whitespace-nowrap text-[13px] ${tone(row.score)}`}>
                    {row.mood} {row.score > 0 ? "+" : ""}
                    {row.score}
                  </b>
                </div>
                <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">{row.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "news" && (
        <section aria-label="News" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">News</h2>
            <SampleBadge />
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            The headlines from the Dashboard's Top News card. Sample text; the links go nowhere.
          </p>
          <ul className="m-0 list-none divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-0">
            {SAMPLE.news.map((n) => (
              <li key={n.headline} className="flex items-baseline gap-3 px-4 py-2.5 text-[14px]">
                <span className="shrink-0 rounded-[5px] bg-[var(--color-text-muted)]/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
                  {n.tag}
                </span>
                <span className="min-w-0 flex-1">{n.headline}</span>
                <span className="shrink-0 text-[12.5px] text-[var(--color-text-muted)]">{n.ago}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
    </div>
  );
}
