/**
 * Sample data for the Improve chat: the assistant's opening message, the two
 * quick replies, and the canned answers.
 *
 * Showcase only. Nothing here calls an AI: the observations are written by
 * hand, the replies are fixed strings, and the chat says so under every one of
 * them. The Market Making set is the one the user wrote; every other Trading
 * Style gets the generic set, in the same three-observation, three-suggestion
 * shape.
 */

export interface ImproveSample {
  id: "market-making" | "generic";
  /** What the observations are about: "Market Making bot", "Arbitrage bot". */
  label: string;
  observations: readonly string[];
  suggestions: readonly string[];
}

export const MARKET_MAKING_SAMPLE: ImproveSample = {
  id: "market-making",
  label: "Market Making",
  observations: [
    "Repeated 'not enough budget' errors.",
    "Partial fills are not handled well.",
    "Heavy losses in choppy markets.",
  ],
  suggestions: [
    "Manage inventory better, for example with dynamic spread adjustment.",
    "On a partial fill, refresh the order so its size is re-adjusted.",
    "When volatility is high, delay new orders by 10 minutes.",
  ],
};

/** Every style that is not Market Making reads this set, labelled as such. */
export const GENERIC_SAMPLE: ImproveSample = {
  id: "generic",
  label: "General",
  observations: [
    "Some orders were rejected by the exchange.",
    "Fills fell short of the backtest in quiet hours.",
    "One position stayed open far longer than planned.",
  ],
  suggestions: [
    "Size each order from the book depth the bot can see.",
    "After a rejection, re-quote instead of waiting for the next cycle.",
    "Close a position that has not moved for 10 minutes.",
  ],
};

/** Market Making gets its own set; any other Trading Style gets the generic one. */
export function sampleFor(tradingStyle: string): ImproveSample {
  return tradingStyle.trim().toLowerCase() === "market making"
    ? MARKET_MAKING_SAMPLE
    : GENERIC_SAMPLE;
}

export const OPENING_QUESTION = "Anything else on your mind, or shall I go ahead with these?";

export interface OpeningInput {
  userName: string;
  botName: string;
  tradingStyle: string;
  botType: string;
}

export interface Opening {
  greeting: string;
  scanLabel: string;
  observations: readonly string[];
  suggestLabel: string;
  suggestions: readonly string[];
  question: string;
  sample: ImproveSample;
}

/** The first message, built from who the user is and which bot is being improved. */
export function openingFor({ userName, botName, tradingStyle, botType }: OpeningInput): Opening {
  const sample = sampleFor(tradingStyle);
  return {
    greeting: `Hi ${userName}, let's improve ${botName} (${tradingStyle} ${botType}).`,
    scanLabel: "Here's what I saw in its logs and performance:",
    observations: sample.observations,
    suggestLabel: "What I suggest:",
    suggestions: sample.suggestions,
    question: OPENING_QUESTION,
    sample,
  };
}

export const GO_AHEAD_LABEL = "Go ahead with these";
export const OTHER_IDEAS_LABEL = "I have other ideas";

export const GO_AHEAD_REPLY = "Great. I'll prepare these three changes for your review.";
export const OTHER_IDEAS_REPLY = "Sure, tell me what you have in mind.";

/** Shown under every canned answer: the chat is a showcase, not an assistant. */
export const SAMPLE_REPLY_NOTE = "Sample reply: nothing is applied in the showcase.";

/** How much of a typed message the canned answer repeats back. */
export const ECHO_LIMIT = 80;

/**
 * "Noted: "<their text>". I'll factor that in." — cut to ECHO_LIMIT characters.
 * A trailing full stop is dropped first, so the template's period does not
 * double the sentence's own.
 */
export function typedReply(text: string): string {
  const flat = text.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  const echo = flat.length > ECHO_LIMIT ? `${flat.slice(0, ECHO_LIMIT - 1).trimEnd()}\u2026` : flat;
  return `Noted: "${echo}". I'll factor that in.`;
}

export interface QuickReply {
  id: string;
  label: string;
  reply: string;
}

export const QUICK_REPLIES: readonly QuickReply[] = [
  { id: "go-ahead", label: GO_AHEAD_LABEL, reply: GO_AHEAD_REPLY },
  { id: "other-ideas", label: OTHER_IDEAS_LABEL, reply: OTHER_IDEAS_REPLY },
];

/** How long the typing indicator stays up before the canned answer arrives. */
export const REPLY_DELAY_MS = 800;
