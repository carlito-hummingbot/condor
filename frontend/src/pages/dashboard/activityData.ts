/**
 * What each live bot has been up to: the sample feed on Dashboard > Live Bots.
 *
 * The Dashboard already shows the numbers — P&L, the chart, orders filled,
 * volume, runtime — so this is the other half: the fills with their times, the
 * errors, the small issues, what the robot noticed, and one thing worth trying.
 * Nothing here repeats a figure from the card's old body.
 *
 * Times are **offsets in minutes behind the page's render time**, never absolute
 * dates: the feed always reads as recent, whenever the showcase is opened. The
 * first five or six entries are shown; `earlier` ones sit behind the expander.
 *
 * Showcase only: every line is sample text, and no bot reports any of it.
 */

export type ActivityTag = "Fill" | "Error" | "Issue" | "Insight" | "Tip";

export interface ActivityEntry {
  tag: ActivityTag;
  /** One short line, plain words, no time (the stamp is added at render). */
  text: string;
  /** How long ago it happened, in minutes before the page was drawn. */
  minutesAgo: number;
  /** Older entries: behind "Show earlier". */
  earlier?: boolean;
  /** A Tip that points at this bot's Improve stage. */
  improve?: boolean;
}

/**
 * One list per bot, keyed by the card's own id (the title, lower-cased and
 * hyphenated — the same id Build's Improve link uses).
 */
export const ACTIVITY: Record<string, readonly ActivityEntry[]> = {
  "stable-churn": [
    { tag: "Fill", text: "Bought 0.4 ETH-USDT at 2,310", minutesAgo: 12 },
    { tag: "Issue", text: "Two partial fills in the last hour", minutesAgo: 38 },
    { tag: "Tip", text: "Widen the spread when volatility is high", minutesAgo: 95, improve: true },
    { tag: "Insight", text: "Most of this week's profit came from quiet hours", minutesAgo: 260 },
    { tag: "Fill", text: "Sold 0.2 ETH-USDT at 2,322", minutesAgo: 420 },
    { tag: "Error", text: "Rejected order: not enough USDT", minutesAgo: 1_410, earlier: true },
    { tag: "Issue", text: "Quotes pulled for 4 minutes during a price spike", minutesAgo: 1_760, earlier: true },
    { tag: "Insight", text: "Best hour so far was 03:00–04:00, when the book is quiet", minutesAgo: 2_880, earlier: true },
  ],
  gateforum: [
    { tag: "Error", text: "Rejected order: margin too low for BTC-USDT perp", minutesAgo: 7 },
    { tag: "Fill", text: "Shorted 0.05 BTC-USDT at 96,140", minutesAgo: 26 },
    { tag: "Insight", text: "Funding turned positive, so holding costs less now", minutesAgo: 120 },
    { tag: "Issue", text: "Position sat 12% above the size you set", minutesAgo: 300 },
    { tag: "Tip", text: "Cap leverage lower before the next funding window", minutesAgo: 480, improve: true },
    { tag: "Fill", text: "Covered 0.05 BTC-USDT at 95,880", minutesAgo: 1_500, earlier: true },
    { tag: "Error", text: "Gateway timeout, retried and filled", minutesAgo: 1_980, earlier: true },
  ],
  "range-grid-v3": [
    { tag: "Fill", text: "Bought 1.8 SOL-USDT at the lower band", minutesAgo: 1_080 },
    { tag: "Issue", text: "Grid sat out of range for 40 minutes", minutesAgo: 1_320 },
    { tag: "Insight", text: "Paid best when the price crossed the middle band", minutesAgo: 1_500 },
    { tag: "Tip", text: "Add one more band on each side before restarting", minutesAgo: 1_740, improve: true },
    { tag: "Fill", text: "Sold 1.2 SOL-USDT at the upper band", minutesAgo: 1_980 },
    { tag: "Error", text: "Rejected order: not enough SOL", minutesAgo: 2_400, earlier: true },
  ],
  jev: [
    { tag: "Fill", text: "Added 4.2 SOL-USDC to the pool", minutesAgo: 16 },
    { tag: "Issue", text: "Position out of range for 25 minutes", minutesAgo: 64 },
    { tag: "Insight", text: "Fees earned most when the price hovered at the edge", minutesAgo: 200 },
    { tag: "Tip", text: "Narrow the range slightly on calm days", minutesAgo: 350, improve: true },
    { tag: "Fill", text: "Collected 0.9 SOL-USDC in fees", minutesAgo: 640 },
    { tag: "Error", text: "Pool RPC timed out; reconnected on its own", minutesAgo: 1_320, earlier: true },
    { tag: "Insight", text: "Impermanent loss has stayed under 0.4% this week", minutesAgo: 2_200, earlier: true },
  ],
};

/**
 * "Today 14:05", "Yesterday 21:40", "Nov 27 09:12" — local time, 24-hour when
 * the locale asks for it. Computed, never stored.
 */
export function stampFor(date: Date, now: Date): string {
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const day = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((day(now) - day(date)) / 86_400_000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  const monthDay = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `${monthDay} ${time}`;
}
