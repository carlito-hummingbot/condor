/**
 * Sample data for Dashboard > News, from the outlets and calendars Research
 * picked: the four headline desks, the two real-time feeds, the Fed's own
 * calendar, the two unlock trackers and Whale Alert.
 *
 * The headlines, flash items, dates and amounts are written here as samples, so
 * they are plausible rather than true: the links are the real thing, and every
 * headline goes to its outlet's front page rather than to an article that does
 * not exist. Nothing is fetched, nothing refreshes.
 */

export interface SourceMeta {
  name: string;
  /** Where a sample item from this source sends the reader. */
  href: string;
  /** The dot beside the chip, so the eye can group items by outlet. */
  color: string;
}

export const SOURCES = {
  coindesk: { name: "CoinDesk", href: "https://www.coindesk.com/", color: "#f7931a" },
  cointelegraph: { name: "Cointelegraph", href: "https://cointelegraph.com/", color: "#2ecc71" },
  theblock: { name: "The Block", href: "https://www.theblock.co/", color: "#4a9eff" },
  blockworks: { name: "Blockworks", href: "https://blockworks.com/", color: "#b48ee8" },
  tree: { name: "Tree News", href: "https://treeofalpha.com/", color: "#38bdf8" },
  panic: { name: "CryptoPanic", href: "https://cryptopanic.com/", color: "#f472b6" },
  tokenomist: { name: "Tokenomist", href: "https://tokenomist.ai/", color: "#f59e0b" },
  cryptorank: { name: "CryptoRank", href: "https://cryptorank.io/", color: "#4fd1c5" },
  whale: { name: "Whale Alert", href: "https://whale-alert.io/", color: "#56b4e9" },
} as const;

export type SourceId = keyof typeof SOURCES;

export interface Headline {
  id: string;
  source: SourceId;
  headline: string;
  ago: string;
}

/** The five the home card and the News tab lead with, newest first. */
export const HEADLINES: readonly Headline[] = [
  {
    id: "h1",
    source: "coindesk",
    headline: "Spot bitcoin ETFs take in $412M in a day, the strongest week since launch",
    ago: "22m",
  },
  {
    id: "h2",
    source: "cointelegraph",
    headline: "Ether staking withdrawal queue clears as validators rotate",
    ago: "48m",
  },
  {
    id: "h3",
    source: "theblock",
    headline: "Market maker trims its altcoin book as funding turns negative across majors",
    ago: "1h",
  },
  {
    id: "h4",
    source: "blockworks",
    headline: "Treasury desk survey: most funds now size crypto at 2-5% of the book",
    ago: "2h",
  },
  {
    id: "h5",
    source: "coindesk",
    headline: "Stablecoin supply adds $1.8B in a week, led by USDT on Tron",
    ago: "3h",
  },
  {
    id: "h6",
    source: "blockworks",
    headline: "Stablecoin bill markup slips to January, Senate aides say",
    ago: "4h",
  },
];

export interface Flash {
  id: string;
  source: SourceId;
  text: string;
  ago: string;
}

/** The fast feed: what a desk watches between headlines. */
export const FLASH: readonly Flash[] = [
  { id: "f1", source: "tree", text: "New perp listed for a mid-cap token; funding opens at 0.03%.", ago: "12s" },
  { id: "f2", source: "panic", text: "Panic score 8/10: large exchange outflow flagged for a top-10 token.", ago: "3m" },
  { id: "f3", source: "tree", text: "Filing shows a second issuer adding a staking clause to its ETH ETF.", ago: "6m" },
  { id: "f4", source: "panic", text: "Whale moves 12,400 BTC between cold wallets; price unmoved.", ago: "11m" },
];

/** The Fed's own calendar page: the one link in this card that is a calendar. */
export const FOMC_PAGE = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";

export interface CalendarEvent {
  id: string;
  /** Day and month, as the card's date block shows them. */
  day: string;
  month: string;
  title: string;
  detail: string;
}

/** Sample dates, in the Fed's usual rhythm: a decision, its minutes, the next one. */
export const CALENDAR: readonly CalendarEvent[] = [
  { id: "c1", day: "9", month: "Dec", title: "FOMC rate decision", detail: "Statement 14:00 ET, press conference 14:30" },
  { id: "c2", day: "6", month: "Jan", title: "FOMC minutes", detail: "Minutes of the December meeting, 14:00 ET" },
  { id: "c3", day: "27", month: "Jan", title: "FOMC rate decision", detail: "First meeting of 2027, statement 14:00 ET" },
];

export interface Unlock {
  id: string;
  symbol: string;
  date: string;
  /** Rough dollar value of the unlock, in millions. */
  usdM: number;
  /** Share of circulating supply, in percent. */
  supplyPct: number;
  source: SourceId;
}

/** Sample unlocks, soonest first. */
export const UNLOCKS: readonly Unlock[] = [
  { id: "u1", symbol: "JTO", date: "7 Dec", usdM: 28, supplyPct: 3.6, source: "tokenomist" },
  { id: "u2", symbol: "ARB", date: "12 Dec", usdM: 94, supplyPct: 2.1, source: "tokenomist" },
  { id: "u3", symbol: "TIA", date: "15 Dec", usdM: 47, supplyPct: 1.9, source: "cryptorank" },
  { id: "u4", symbol: "SUI", date: "1 Jan", usdM: 61, supplyPct: 1.4, source: "cryptorank" },
];

export interface WhaleMove {
  id: string;
  /** What moved, as a person would say it. */
  amount: string;
  /** Dollar value at the sample price. */
  usd: string;
  route: string;
  ago: string;
}

export const WHALES: readonly WhaleMove[] = [
  { id: "w1", amount: "12,400 BTC", usd: "$728M", route: "cold wallet → cold wallet", ago: "11m" },
  { id: "w2", amount: "48.2M USDT", usd: "$48.2M", route: "Tron → exchange", ago: "26m" },
  { id: "w3", amount: "210,000 ETH", usd: "$634M", route: "staking contract → cold wallet", ago: "41m" },
];

/** One place for "the sample item's link": the source's front page. */
export function sourceOf(id: SourceId): SourceMeta {
  return SOURCES[id];
}
