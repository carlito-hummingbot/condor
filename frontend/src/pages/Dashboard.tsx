import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";

import { PageNav } from "@/components/nav/PageNav";

import { useDashboardTitle, useDisplayName } from "@/hooks/useDisplayName";
import { formatDateTime } from "@/lib/formatters";
import { DEFAULT_DASHBOARD_TITLE } from "@/lib/onboarding";
import { LiveBotsGrid, StoppedBotsSection } from "./dashboard/BotSections";
import { ChartsPage } from "./dashboard/ChartsPage";
import { StopBotDialog } from "./dashboard/StopBotDialog";
import { BarChart, Gauge, PriceChart, Sparkline } from "./dashboard/charts";
import { NewsPanel } from "./dashboard/NewsPanel";
import { HEADLINES, sourceOf } from "./dashboard/newsData";
import { PortfolioPanel } from "./dashboard/PortfolioPanel";
import { SentimentsPanel } from "./dashboard/SentimentsPanel";
import { DashboardEditor, type DashboardDraft } from "./dashboard/DashboardEditor";
import { readHideBalances, writeHideBalances } from "./dashboard/balances";
import { BalancesProvider, Money } from "./dashboard/Money";
import {
  AVATAR_SRC,
  readHeaderEdits,
  writeHeaderEdits,
  type HeaderEdits,
} from "./dashboard/dashboardHeader";
import {
  readDashboardStyle,
  writeDashboardStyle,
  type DashboardStyle,
} from "./dashboard/dashboardStyle";
import { notifySavedDashboardStyle, setDashboardShownStyle } from "./dashboard/style2Chrome";
import { ALL_AGENTS, BTC_SNAPSHOT, SAMPLE, type AgentCard } from "./dashboard/sampleData";
import {
  SEEDED_STOPPED_ID,
  cardId,
  readStoppedBots,
  stoppedList,
  writeStoppedBots,
  type StoppedBot,
} from "./dashboard/stoppedBots";

/**
 * The showcase Dashboard: what a trader looks at first. Sample data only.
 *
 * Lives on `preview/combined` and nowhere else. The numbers come from
 * `dashboard/sampleData.ts`, the news cards from `dashboard/newsData.ts`;
 * nothing is fetched, nothing refreshes, and the "Sample data" badges say so on
 * the page. The real Dashboard is a later proposal.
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

/** The page's one sample label. Every Dashboard tab is sample data, so it sits
 *  in the header once, and the tooltip keeps the sentence that used to repeat. */
function SampleBadge() {
  return (
    <span
      title="Sample numbers, nothing refreshes"
      className="rounded-full border border-[var(--color-primary)]/55 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-primary)]"
    >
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

function Card({
  title,
  aside,
  className = "",
  bodyClass = "",
  children,
}: {
  title: string;
  aside?: ReactNode;
  /** The width this card takes in the row. */
  className?: string;
  /** How the body spreads the spare height a taller row gives it. */
  bodyClass?: string;
  children: ReactNode;
}) {
  return (
    <article
      data-dash-card=""
      className={`flex h-full min-h-0 min-w-0 flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5 ${className}`}
    >
      <h2 className="mb-2 flex shrink-0 items-center justify-between text-[13px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {title}
        {aside}
      </h2>
      <div className={`flex min-h-0 flex-1 flex-col ${bodyClass}`}>{children}</div>
    </article>
  );
}

/** The cards each style draws on the Dashboard tab, in the order they appear.
 *  A later drag to rearrange will reorder these ids; today nothing is stored. */
const CARDS_BY_STYLE: Record<DashboardStyle, readonly string[]> = {
  "dashboard-1": ["funds", "pnl", "meter", "timeframes", "daily", "hourly", "btc-hourly", "news", "live-bots"],
  "dashboard-2": ["funds", "pnl", "hourly", "live-bots"],
};

/** The header's circle: the Hummingbird logo, 56 px in both layouts, so the two
 *  headers are only different in how they align. */
function Avatar({ image }: { image: string }) {
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-primary)]/10">
      {image ? (
        // The person's own picture fills the circle, cropped square and centred.
        <img src={image} alt="Your avatar" className="h-full w-full object-cover" />
      ) : (
        <img src={AVATAR_SRC} alt="" className="h-9 w-9 object-contain" />
      )}
    </span>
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

type DashboardTab = "dashboard" | "live-bots" | "portfolio" | "charts" | "sentiments" | "news";

const DASHBOARD_TABS: readonly { id: DashboardTab; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "live-bots", label: "Live Bots" },
  // What the account holds, next to the bots that move it.
  { id: "portfolio", label: "Portfolio" },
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
  const select = (id: string) => {
    // The edit panel belongs to the Dashboard tab, so choosing another tab
    // closes it and drops any layout it was previewing; leaving the page
    // unmounts both.
    setEditing(false);
    setPreviewStyle(null);
    setPreviewHidden(null);
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", id);
      return next;
    });
  };
  const savedTitle = useDashboardTitle();
  // The title chosen in Account or the wizard replaces the page heading. Until
  // it arrives (and whenever none is saved) the heading is the product's name,
  // so the first paint does not show one name and then swap to another.
  const heading = savedTitle === DEFAULT_DASHBOARD_TITLE ? "Hummingbot Dashboard" : savedTitle;
  // Taken once on load: nothing on this page refreshes, so "Updated" says when it was drawn.
  const [now] = useState(() => new Date());
  // Which sample layout this Dashboard draws, from the pencil at the end of the
  // tab row. Dashboard 1 is the default; the choice survives a reload.
  const [style, setStyle] = useState<DashboardStyle>(() => readDashboardStyle());
  // The one Dashboard editor writes both: the layout, and the header's picture,
  // title and welcome name. Both keys are the ones already in use.
  const [header, setHeader] = useState<HeaderEdits>(() => readHeaderEdits());
  const saveDashboard = (next: DashboardDraft): boolean => {
    // If the browser refuses to store it (a picture can fill the quota), the
    // page keeps what it had and the panel says so.
    const stored = writeHeaderEdits(next.edits);
    if (!stored) return false;
    setStyle(next.style);
    writeDashboardStyle(next.style);
    notifySavedDashboardStyle();
    setHeader(next.edits);
    setHideBalances(next.hideBalances);
    writeHideBalances(next.hideBalances);
    setPreviewHidden(null);
    return true;
  };
  // Reset puts the look back (Dashboard 1, the logo, the account's own title and
  // name) but leaves Hide balances as the person set it: that is a privacy
  // choice, not a layout default.
  const resetDashboard = () => {
    const previewed = previewHidden;
    const stored = saveDashboard({
      style: "dashboard-1",
      edits: { showAvatar: true, avatarImage: "", title: "", name: "" },
      hideBalances,
    });
    // A Hide balances preview survives Reset: it is a privacy choice, not a look.
    if (previewed !== null) setPreviewHidden(previewed);
    return stored;
  };
  // Hide balances: one switch for every amount on these tabs, kept in storage.
  const [hideBalances, setHideBalances] = useState(() => readHideBalances());
  // A Hide balances the panel is showing before it is saved: the page masks at
  // once, nothing is written, and closing without Save puts the saved one back.
  const [previewHidden, setPreviewHidden] = useState<boolean | null>(null);
  const shownHidden = previewHidden ?? hideBalances;
  // Balances are only money on the Dashboard and Portfolio tabs: the others show
  // prices, news and sentiment readings, which stay readable.
  const maskBalances = shownHidden && (tab === "dashboard" || tab === "portfolio");
  // The edit panel, docked beside the page, and the pencil that opens it.
  const [editing, setEditing] = useState(false);
  const pencil = useRef<HTMLButtonElement>(null);
  const navRow = useRef<HTMLDivElement>(null);
  const navCell = useRef<HTMLDivElement>(null);
  const navRight = useRef<HTMLDivElement>(null);
  // The tabs may sit on the title's centre only while that clears the time and
  // the pencil. Measured, because the panel narrows the page.
  const [navCanShift, setNavCanShift] = useState(true);
  const editPanelId = "dashboard-edit-panel";
  // A layout the panel is showing before it is saved: the page draws it at once,
  // nothing is written, and closing the panel without Save puts the saved one
  // back. Only the layout previews; the other fields wait for Save.
  const [previewStyle, setPreviewStyle] = useState<DashboardStyle | null>(null);
  const shownStyle = previewStyle ?? style;
  // Tell the shell chrome which style this page is drawing (saved or preview),
  // so Style 2 paints the rail and top bar the same navy as the page.
  useEffect(() => {
    setDashboardShownStyle(shownStyle);
    return () => setDashboardShownStyle(null);
  }, [shownStyle]);
  // The cards each style draws, in order. This is the base a later drag to
  // rearrange will work from; nothing about it is stored yet.
  const shownCards = CARDS_BY_STYLE[shownStyle];
  // Switching the style switches to that style's own layout, and drops a draft
  // of the other style's, because the cards are different.
  const previewStyleNow = (next: DashboardStyle) => setPreviewStyle(next);
  const closePanel = (discardPreview: boolean) => {
    if (discardPreview) {
      setPreviewStyle(null);
      setPreviewHidden(null);
    }
    setEditing(false);
    pencil.current?.focus();
  };
  useEffect(() => {
    if (shownStyle !== "dashboard-2") return;
    const check = () => {
      const row = navRow.current;
      const cell = navCell.current;
      const right = navRight.current;
      if (!row || !cell || !right) return;
      const nav = cell.querySelector<HTMLElement>('[role="tablist"]');
      if (!nav) return;
      const shift = header.showAvatar ? 35 : 0;
      const room = row.clientWidth / 2 - right.offsetWidth - 8;
      setNavCanShift(nav.scrollWidth / 2 + shift <= room);
    };
    check();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(check);
    const row = navRow.current;
    const cell = navCell.current;
    const right = navRight.current;
    if (row) watch.observe(row);
    if (cell) watch.observe(cell);
    if (right) watch.observe(right);
    return () => watch.disconnect();
    // Re-measures when the panel opens, the style changes or the avatar goes.
  }, [shownStyle, header.showAvatar, editing]);
  const shownTitle = header.title.trim() || heading;
  const shownName = header.name.trim() || name;
  const { funds, pnl, meter, btc } = SAMPLE;

  // Which bots the user has stopped, kept for the session. The two sections and
  // both page tabs read the same list, so a bot stopped on one page is stopped on
  // the other. Stopping changes nothing else: the Funds and P&L figures above are
  // sample constants and stay where they are.
  const [stopped, setStopped] = useState<StoppedBot[]>(() => readStoppedBots());
  const [stopTarget, setStopTarget] = useState<AgentCard | null>(null);
  const [stopStatus, setStopStatus] = useState("");
  // Where focus goes once the stop dialog closes, by stable id: the next live
  // card's stop button, or the Live Bots heading when none is left.
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    writeStoppedBots(stopped);
  }, [stopped]);

  useEffect(() => {
    if (stopTarget) return;
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    (
      document.querySelector<HTMLElement>(`[data-stop="${id}"]`) ??
      document.getElementById("live-bots-heading")
    )?.focus();
  }, [stopTarget, stopped]);

  const stoppedIds = new Set(stoppedList(stopped, now).map((row) => row.id));
  const liveAgents = SAMPLE.agents.filter((agent) => !stoppedIds.has(cardId(agent.title)));
  const stoppedAgents = stoppedList(stopped, now).flatMap((row) => {
    const agent = ALL_AGENTS.find((candidate) => cardId(candidate.title) === row.id);
    return agent ? [{ agent, stoppedAt: row.stoppedAt }] : [];
  });
  const restartStopped = () => {
    // Only the user's own stops go back: the seeded stopped bot is sample data.
    setStopped((list) => list.filter((row) => row.id === SEEDED_STOPPED_ID));
    setStopStatus("Sample bots restarted");
  };

  // Every card the Dashboard tab can draw, by id. The span is the width it
  // takes in the row.
  const cardNodes: Record<string, { span: string; node: ReactNode }> = {
    funds: {
      span: "basis-full grow sm:basis-[calc(50%-0.4375rem)] xl:basis-[calc(25%-0.65625rem)]",
      node: (
        <Card title="Combined Funds" bodyClass="justify-between gap-1">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-[30px] font-bold leading-tight tracking-tight">
                <Money>{usd(funds.total)}</Money>
              </div>
              <div className={`mt-1 text-sm ${UP}`}>
                <Money>{signed(funds.today)}</Money> today
              </div>
            </div>
            <Sparkline values={funds.spark} />
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Spot <Money>{usd(funds.spot)}</Money> · Perps <Money>{usd(funds.perps)}</Money>
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            {funds.accounts} accounts, {funds.botsRunning} bots running
          </div>
        </Card>
      ),
    },
    pnl: {
      span: "basis-full grow sm:basis-[calc(50%-0.4375rem)] xl:basis-[calc(25%-0.65625rem)]",
      node: (
        <Card title="Combined P&L" bodyClass="justify-between gap-1">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className={`text-[30px] font-bold leading-tight tracking-tight ${tone(pnl.total)}`}>
                <Money>{signed(pnl.total)}</Money>
              </div>
              <div className={`mt-1 text-sm ${tone(pnl.total)}`}>+{pnl.sincePct}% since start</div>
            </div>
            <Sparkline values={pnl.spark} />
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Realized <Money>{signed(pnl.realized)}</Money> · Unrealized <Money>{signed(pnl.unrealized)}</Money>
          </div>
          <div className="mt-1 text-sm text-[var(--color-text-muted)]">
            Today <Money>{signed(pnl.today)}</Money> (+{pnl.todayPct.toFixed(1)}%)
          </div>
        </Card>
      ),
    },
    meter: {
      span: "basis-full grow sm:basis-[calc(50%-0.4375rem)] xl:basis-[calc(25%-0.65625rem)]",
      node: (
        <Card title="BTC Meter" bodyClass="justify-center">
          <div className="-mt-1 flex flex-col items-center">
            <Gauge value={meter.value} />
            <div className="mt-0.5 text-center leading-tight">
              <b className="block text-[26px]">{meter.value}</b>
              <span className={`text-[13px] font-semibold ${meterTone(meter.value)}`}>{meter.label}</span>
            </div>
          </div>
          <SnapshotNote source={BTC_SNAPSHOT.meter.source} />
        </Card>
      ),
    },
    timeframes: {
      span: "basis-full grow sm:basis-[calc(50%-0.4375rem)] xl:basis-[calc(25%-0.65625rem)]",
      node: (
        <Card title="BTC Price Timeframes" bodyClass="justify-between">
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
      ),
    },
    daily: {
      span: "basis-full grow xl:basis-[calc(50%-0.4375rem)]",
      node: (
        <Card title="Daily P&L (Combined)">
          <div className="flex min-h-0 flex-1 items-center [&>svg]:w-full [&>svg]:max-h-[320px]">
          <BarChart
            values={SAMPLE.daily}
            labels={dayLabels(now, SAMPLE.daily.length)}
            labelEvery={3}
            ticks={[10, 20]}
            hideMoney={shownHidden}
          />
          </div>
        </Card>
      ),
    },
    hourly: {
      span: "basis-full grow xl:basis-[calc(50%-0.4375rem)]",
      node: (
        <Card title="Hourly P&L (Combined)">
          <div className="flex min-h-0 flex-1 items-center [&>svg]:w-full [&>svg]:max-h-[320px]">
          <BarChart
            values={SAMPLE.hourly}
            labels={hourLabels(now, SAMPLE.hourly.length)}
            labelEvery={6}
            ticks={[1, 2]}
            hideMoney={shownHidden}
          />
          </div>
        </Card>
      ),
    },
    "btc-hourly": {
      span: "basis-full grow xl:basis-[calc(50%-0.4375rem)]",
      node: (
        <Card title="BTC hourly">
          <div className="flex min-h-0 flex-1 items-center [&>svg]:w-full [&>svg]:max-h-[340px]">
            <PriceChart values={btc.hourly} labels={hourLabels(now, btc.hourly.length)} />
          </div>
          <SnapshotNote source={BTC_SNAPSHOT.source} />
        </Card>
      ),
    },
    news: {
      span: "basis-full grow xl:basis-[calc(50%-0.4375rem)]",
      node: (
        <Card title="Top News">
          <ul className="m-0 min-h-0 flex-1 list-none p-0">
            {HEADLINES.map((n, i) => (
              <li
                key={n.id}
                className={`grid grid-cols-[auto_1fr_auto] items-center gap-2 py-2.5 text-[14px] ${
                  i === 0 ? "pt-0.5" : "border-t border-[var(--color-border)]"
                }`}
              >
                <span className="max-w-[104px] truncate rounded-[5px] bg-[var(--color-primary)]/15 px-1.5 py-0.5 text-center text-[9.5px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                  {sourceOf(n.source).name}
                </span>
                {/* A sample headline; the link is the outlet's real front page. */}
                <a
                  href={sourceOf(n.source).href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit max-w-full truncate border-b border-[var(--color-primary)]/55 text-[var(--color-text)] no-underline hover:border-[var(--color-primary)]"
                >
                  {n.headline}
                </a>
                <span className="text-[13px] text-[var(--color-text-muted)]">{n.ago}</span>
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-1.5 text-[11.5px] text-[var(--color-text-muted)]">
            Sample headlines; each opens its outlet's front page.
          </p>
        </Card>
      ),
    },
    "live-bots": {
      span: "basis-full",
      node: (
        <section aria-label="Live bots">
          <h2
            id="live-bots-heading"
            tabIndex={-1}
            className="mb-2.5 flex items-center gap-3 text-base font-semibold focus-visible:outline-none"
          >
            Live Bots
            <LiveDot label={`${liveAgents.length} running`} />
          </h2>
          {/* No Stopped Bots on the Dashboard page: the bot status page has it,
              and a bot stopped there leaves this section for that one. Its cards
              are the same card without the stop control, so nothing sits at their
              top right. */}
          <LiveBotsGrid agents={liveAgents} stoppedHref="/?tab=live-bots" />
        </section>
      ),
    },
  };

  return (
    <div className={`${editing ? "flex h-full min-h-0 gap-4" : ""}`}>
    {editing && (
      <DashboardEditor
        id={editPanelId}
        style={shownStyle}
        edits={header}
        hideBalances={shownHidden}
        onPreviewHide={setPreviewHidden}
        defaultTitle={heading}
        defaultName={name}
        onSave={saveDashboard}
        onReset={resetDashboard}
        onPreview={previewStyleNow}
        onSaved={() => closePanel(false)}
        onClose={() => closePanel(true)}
      />
    )}

    {/* Dashboard 2 has a look of its own: `dash2` swaps the custom properties
        the cards, the charts and the tab row already read, so every tab of the
        page changes together.

        Its ground is the page area, not the content: the block bleeds into the
        page's 24 px of padding on every side and puts that padding back inside,
        so the navy reaches the rail, the right edge and the bottom of the window
        at any width, however wide the monitor. The content keeps the same 1400 px
        cap and the same place, from the padding rule, so Dashboard 1 and
        Dashboard 2 put their cards in exactly the same box. With the panel open
        the block is the page's own scroller beside the panel and already bleeds,
        so it carries the ground: it bleeds to the rail, the bottom and the
        window's right edge, and stops at the panel's side. */}
    <div
      data-dashboard-style={shownStyle}
      data-dash-frame={shownStyle === "dashboard-2" ? (editing ? "scroll" : "bleed") : undefined}
      className={`min-w-0 text-[var(--color-text)] ${
        editing ? "flex-1 overflow-y-auto" : shownStyle === "dashboard-2" ? "" : "mx-auto w-full max-w-[1400px]"
      } ${
        shownStyle === "dashboard-2"
          ? editing
            ? "dash2 -mb-6 -ml-6 -mr-6 -mt-6 pb-6 pl-6 pr-6 pt-6"
            : "dash2"
          : ""
      }`}
    >
      {shownStyle === "dashboard-2" ? (
        /* Dashboard 2 centres the header: the circle with a picture and, to its
           right, the title and the welcome line centred under it. */
        <header data-layout="centered" className="mt-1 flex flex-col items-center gap-2">
          <div className="flex items-center gap-3.5">
            {header.showAvatar && <Avatar image={header.avatarImage} />}
            <div className="min-w-0">
              <h1 className="text-center text-[26px] font-bold leading-tight tracking-tight">{shownTitle}</h1>
              <p className="mt-1 text-center text-[15px] text-[var(--color-text-muted)]">Welcome back, {shownName}.</p>
            </div>
          </div>
          <SampleBadge />
        </header>
      ) : (
        /* Dashboard 1 stays left aligned: the same circle at the left of the
           title and the welcome line, the words left aligned, the badge right. */
        <header data-layout="left" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3.5">
            {header.showAvatar && <Avatar image={header.avatarImage} />}
            <div>
              <h1 className="text-[26px] font-bold leading-tight tracking-tight">{shownTitle}</h1>
              <p className="mt-1 text-[15px] text-[var(--color-text-muted)]">Welcome back, {shownName}.</p>
            </div>
          </div>
          <SampleBadge />
        </header>
      )}

      {/* The tab row. Dashboard 1 keeps the tabs at the left and the time and the
          pencil in their own column at the right. Dashboard 2 centres the tabs on
          the title: the right-hand group is taken out of the flow so the tabs can
          use the whole width, and the avatar and its gap are added to the centre
          so the tabs line up under the title words. A phone keeps a reserve for
          the pencil and lets the tabs scroll. */}
      <div
        ref={navRow}
        className={
          shownStyle === "dashboard-2"
            ? "relative mt-4 flex items-center gap-2.5"
            : "mt-4 flex items-center gap-2.5"
        }
      >
        <div
          ref={navCell}
          className={`min-w-0 flex-1 ${
            shownStyle === "dashboard-2"
              ? `flex justify-center pr-[44px] md:pr-0 ${
                  navCanShift && header.showAvatar ? "md:translate-x-[35px]" : ""
                }`
              : ""
          }`}
        >
          <PageNav
            label="Dashboard sections"
            idPrefix="dashboard"
            current={tab}
            onSelect={select}
            items={DASHBOARD_TABS.map((t) => ({ id: t.id, label: t.label }))}
          />
        </div>
        <div
          ref={navRight}
          className={
            shownStyle === "dashboard-2"
              ? "absolute right-0 top-1/2 flex -translate-y-1/2 items-center gap-2.5"
              : "flex items-center gap-2.5"
          }
        >
          <span className="hidden shrink-0 whitespace-nowrap text-[12px] text-[var(--color-text-muted)] sm:inline sm:text-[12.5px]">
            Updated {formatDateTime(now.getTime())}
          </span>
          {tab === "dashboard" && (
            <button
              ref={pencil}
              type="button"
              aria-expanded={editing}
              aria-controls={editing ? editPanelId : undefined}
              aria-label="Edit dashboard"
              title="Edit dashboard"
              onClick={() => setEditing((value) => !value)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none ${
                editing ? "bg-[var(--color-surface-hover)] text-[var(--color-text)]" : ""
              }`}
            >
              <Pencil aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <BalancesProvider hidden={maskBalances}>
      <div role="tabpanel" id={`dashboard-panel-${tab}`} aria-labelledby={`dashboard-tab-${tab}`}>
      {tab === "dashboard" && (
      <>
      {/* One card map and one grid, so a layout can order the cards and leave
          some out. Each card keeps its own width; the order is the grid's flow. */}
      {/* Flex rows rather than fixed columns: the cards keep their order, and
          the last card of a row that is not full grows into the space, so hiding
          or moving a card never leaves a hole. */}
      <section aria-label="Dashboard cards" className="mt-3 flex flex-wrap items-stretch gap-3.5">
        {shownCards.map((id) => {
            const card = cardNodes[id];
            if (!card) return null;
            return (
              <div key={id} className={`min-w-0 ${card.span}`}>
                {card.node}
              </div>
            );
          })}
      </section>
      </>
      )}

      {tab === "live-bots" && (
        <>
        <section aria-label="Live bots" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 id="live-bots-heading" tabIndex={-1} className="text-base font-semibold focus-visible:outline-none">
              Live Bots
            </h2>
            <LiveDot label={`${liveAgents.length} running`} />
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            The same three bots as the Dashboard, on their own page.
          </p>
          <LiveBotsGrid agents={liveAgents} feed onStop={setStopTarget} />
        </section>
        <StoppedBotsSection
          stopped={stoppedAgents}
          feed
          now={now}
          canRestart={stopped.some((row) => row.id !== SEEDED_STOPPED_ID)}
          onRestart={restartStopped}
        />
        </>
      )}

      {tab === "portfolio" && (
        <section aria-label="Portfolio" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">Portfolio</h2>
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            What the account is worth, how the money is split between coins, and the holdings behind both.
          </p>
          <PortfolioPanel />
        </section>
      )}

      {tab === "charts" && <ChartsPage />}

      {stopTarget && (
        <StopBotDialog
          name={stopTarget.title}
          onCancel={() => {
            const opener = cardId(stopTarget.title);
            setStopTarget(null);
            focusAfter.current = opener;
          }}
          onConfirm={() => {
            const target = stopTarget;
            const index = liveAgents.findIndex((agent) => agent.title === target.title);
            // The card that will sit where this one was, so focus does not fall
            // to the document when it leaves.
            const next = liveAgents[index + 1] ?? liveAgents[index - 1] ?? null;
            setStopTarget(null);
            setStopped((list) => [...list, { id: cardId(target.title), stoppedAt: Date.now() }]);
            setStopStatus(`${target.title} stopped`);
            focusAfter.current = next ? cardId(next.title) : "live-bots-heading";
          }}
        />
      )}

      <p role="status" className="sr-only">
        {stopStatus}
      </p>

      {tab === "sentiments" && (
        <section aria-label="Sentiments" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">Sentiments</h2>
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            The market at a glance, then the readings a crypto desk checks for mood: fear and greed,
            altseason, dominance, trader positioning and flows. The Fear &amp; Greed reading matches the
            meter on the Dashboard.
          </p>
          <SentimentsPanel />
        </section>
      )}

      {tab === "news" && (
        <section aria-label="News" className="mt-3">
          <div className="mb-2.5 flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold">News</h2>
          </div>
          <p className="mb-3 text-[13px] text-[var(--color-text-muted)]">
            The headlines from the desks a crypto desk reads, the fast feeds beside them, the Fed's calendar and
            the token unlocks worth knowing about. Sample content, real links: every item opens its outlet in a
            new tab.
          </p>
          <NewsPanel />
        </section>
      )}
      </div>
      </BalancesProvider>
    </div>
    </div>
  );
}
