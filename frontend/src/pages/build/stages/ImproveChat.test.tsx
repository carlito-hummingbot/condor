/**
 * The Improve chat: the opening summary, both sample sets, the two quick
 * replies, the canned answers, Enter and Shift+Enter, and the promise that no
 * request leaves the panel.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ImproveChat, { type ImproveChatProps } from "./ImproveChat";
import {
  ECHO_LIMIT,
  GO_AHEAD_REPLY,
  MARKET_MAKING_SAMPLE,
  GENERIC_SAMPLE,
  OTHER_IDEAS_REPLY,
  SAMPLE_REPLY_NOTE,
  typedReply,
} from "../sample/improveChatData";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

const BASE: ImproveChatProps = {
  userName: "Ada",
  botName: "Stable Churn",
  tradingStyle: "Market Making",
  botType: "Strategy",
};

let container: HTMLDivElement;
let root: Root;
let fetchSpy: ReturnType<typeof vi.fn>;

async function flush(ms = 0) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function render(props: Partial<ImproveChatProps> = {}) {
  act(() => {
    root.render(<ImproveChat {...BASE} {...props} />);
  });
}

const text = () => container.textContent ?? "";
const log = () => container.querySelector('[role="log"]') as HTMLElement;
const sendButton = () => container.querySelector('button[type="submit"]') as HTMLButtonElement | undefined;
const chips = () =>
  [...container.querySelectorAll('[aria-label="Quick replies"] button')] as HTMLButtonElement[];
const input = () => container.querySelector("#improve-chat-input") as HTMLTextAreaElement;

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
}

/** Type the way a user does; React reads native input events. */
async function typeValue(value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  await act(async () => {
    setter?.call(input(), value);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function press(key: string, shiftKey = false) {
  await act(async () => {
    input().dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }));
  });
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("opening message", () => {
  it("greets the user and names the bot, its style and its kind", () => {
    render();
    expect(text()).toContain("Hi Ada, let's improve Stable Churn (Market Making Strategy).");
    expect(text()).toContain("Here's what I saw in its logs and performance:");
    expect(text()).toContain("What I suggest:");
    expect(text()).toContain("Anything else on your mind, or shall I go ahead with these?");
    expect(text()).toContain("Sample data");
  });

  it("lists the Market Making sample as three observations and three suggestions", () => {
    render();
    const lists = [...container.querySelectorAll("ul")].map((ul) => [...ul.querySelectorAll("li")]);
    expect(lists[0].map((li) => li.textContent)).toEqual([...MARKET_MAKING_SAMPLE.observations]);
    expect(lists[1].map((li) => li.textContent)).toEqual([...MARKET_MAKING_SAMPLE.suggestions]);
    expect(lists[0]).toHaveLength(3);
    expect(lists[1]).toHaveLength(3);
  });

  it("uses the generic sample for every other Trading Style", () => {
    render({ tradingStyle: "Arbitrage", botType: "Agent", botName: "Xvenue Arb" });
    expect(text()).toContain("Hi Ada, let's improve Xvenue Arb (Arbitrage Agent).");
    for (const line of GENERIC_SAMPLE.observations) expect(text()).toContain(line);
    expect(text()).not.toContain(MARKET_MAKING_SAMPLE.observations[0]);
    expect(text()).toContain(GENERIC_SAMPLE.suggestions[2]);
  });

  it("keeps the opening out of the live region, so it is not read on load", () => {
    render();
    expect(log().getAttribute("role")).toBe("log");
    const status = container.querySelector('[role="status"]') as HTMLElement;
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent?.trim()).toBe("");
    expect(text()).toContain("Hi Ada");
  });
});

describe("replies", () => {
  it("sends the quick reply and answers it after the typing indicator", async () => {
    vi.useFakeTimers();
    try {
      render();
      expect(chips().map((c) => c.textContent?.trim())).toEqual([
        "Go ahead with these",
        "I have other ideas",
      ]);

      await click(chips()[0]);
      expect(text()).toContain("Go ahead with these");
      expect(text()).toContain("Assistant is typing…");
      expect(text()).not.toContain(GO_AHEAD_REPLY);

      await act(async () => {
        vi.advanceTimersByTime(900);
      });
      expect(text()).toContain(GO_AHEAD_REPLY);
      expect(text()).toContain(SAMPLE_REPLY_NOTE);
      expect(chips()).toHaveLength(0); // quick replies belong to the opening only
    } finally {
      vi.useRealTimers();
    }
  });

  it("answers I have other ideas with the follow-up question", async () => {
    vi.useFakeTimers();
    try {
      render();
      await click(chips()[1]);
      await act(async () => {
        vi.advanceTimersByTime(900);
      });
      expect(text()).toContain(OTHER_IDEAS_REPLY);
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops a trailing full stop before quoting, so the sentence does not double it", () => {
    expect(typedReply("Cap size at 50 USDC.")).toBe(
      `Noted: "Cap size at 50 USDC". I'll factor that in.`,
    );
  });

  it("echoes typed text back, trimmed to 80 characters", async () => {
    vi.useFakeTimers();
    const long = `  ${"a".repeat(120)}  `;
    try {
      render();
      await typeValue(long);
      await press("Enter");
      expect(text()).toContain("Assistant is typing…");
      await act(async () => {
        vi.advanceTimersByTime(900);
      });
      expect(text()).toContain(`Noted: "${"a".repeat(ECHO_LIMIT - 1)}\u2026". I'll factor that in.`);
      expect(text()).toContain(SAMPLE_REPLY_NOTE);
      expect(input().value).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("sends on Enter, keeps a newline on Shift+Enter, and sends nothing empty", async () => {
    vi.useFakeTimers();
    try {
      render();
      expect(sendButton()?.disabled).toBe(true);

      await typeValue("Widen the spread first.");
      await press("Enter", true); // Shift+Enter: a newline, not a send
      expect(text()).not.toContain("Assistant is typing…");
      expect(input().value).toBe("Widen the spread first.");
      expect(sendButton()?.disabled).toBe(false);

      await press("Enter");
      expect(text()).toContain("Widen the spread first.");
      await act(async () => {
        vi.advanceTimersByTime(900);
      });
      expect(text()).toContain(`Noted: "Widen the spread first". I'll factor that in.`);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sends from the Send button and never calls the network", async () => {
    render();
    await typeValue("Tighten the stops.");
    await click(sendButton());
    expect(text()).toContain("Tighten the stops.");
    await flush(900);
    expect(text()).toContain(`Noted: "Tighten the stops". I'll factor that in.`);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
