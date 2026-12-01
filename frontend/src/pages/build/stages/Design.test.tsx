/**
 * The Design stage: a five-step wizard (Starting point, Trading Style, Markets,
 * Limits, Review) with progress dots, then the design chat.
 *
 * Mounted on its own with a local draft, the way the shell mounts it, and with
 * the providers the page has in the app (the heading reads the profile name
 * through the preferences query). Nothing here makes a request.
 *
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDraft } from "../draftStore";
import { openingMessage } from "../sample/designData";
import type { Draft, StageId } from "../types";

const prefs = vi.hoisted(() => ({
  current: { profile: { display_name: "Ada" } } as Record<string, unknown>,
  /** Hold the preferences request open, the way a cold load does. */
  pending: false,
  /** Make it fail, the way an unreachable server does. */
  fail: false,
}));

vi.mock("@/lib/api", async (original) => {
  const actual = await original<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      getPreferences: async () => {
        if (prefs.pending) return new Promise(() => {});
        if (prefs.fail) throw new Error("preferences unavailable");
        return prefs.current;
      },
    },
  };
});
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ token: "t", user: { id: 1, username: "local", first_name: "Local", role: "admin" } }),
}));

const { default: Design } = await import("./Design");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

async function flush(ms = 0) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** The stage alone, with the draft the shell would own, and a way to read it. */
function Harness({ initial, onGo }: { initial?: Partial<Draft>; onGo: (stage: StageId) => void }) {
  const [draft, setDraftState] = useState<Draft>({ ...emptyDraft(), ...initial });
  const setDraft = (patch: Partial<Draft>) => setDraftState((current) => ({ ...current, ...patch }));
  return (
    <>
      <Design draft={draft} setDraft={setDraft} goTo={onGo} />
      <pre data-testid="draft">{JSON.stringify(draft)}</pre>
    </>
  );
}

function render(initial?: Partial<Draft>, onGo: (stage: StageId) => void = () => {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <Harness initial={initial} onGo={onGo} />
      </QueryClientProvider>,
    );
  });
}

const text = () => container.textContent ?? "";
/** What a sighted user reads: text with the sr-only parts taken out. */
const visibleIn = (el: Element | null) => {
  if (!el) return "";
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(".sr-only").forEach((node) => node.remove());
  return copy.textContent ?? "";
};
const draft = () => JSON.parse(container.querySelector('[data-testid="draft"]')!.textContent ?? "{}") as Draft;

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement | undefined)?.click();
  });
  await flush();
}

const button = (name: string | RegExp) =>
  [...container.querySelectorAll("button")].find((b) =>
    typeof name === "string" ? b.textContent?.trim() === name : name.test(b.textContent ?? ""),
  ) as HTMLButtonElement | undefined;

/** The Next / Back pair under the step card. */
const next = () => button(/^(Next|Start designing)$/);
const back = () => button("Back");

/** The dots, in order. */
const dots = () => [...container.querySelectorAll('nav[aria-label="Design progress"] button')] as HTMLButtonElement[];
const currentDot = () => dots().findIndex((d) => d.getAttribute("aria-current") === "step");
/**
 * "Step 2 of 5: Trading Style" — the caption under the dots, whose step name is
 * visually hidden now (so `textContent` still carries it for these tests).
 */
const stepLabel = () => container.querySelector('nav[aria-label="Design progress"] p')?.textContent ?? "";
/** The caption's on-screen text only: its own text, without the sr-only name. */
const visibleCaption = () =>
  [...(container.querySelector('nav[aria-label="Design progress"] p')?.childNodes ?? [])]
    .filter((node) => !(node instanceof Element) || !node.classList.contains("sr-only"))
    .map((node) => node.textContent ?? "")
    .join("")
    .trim();

/** Type into a controlled field the way a browser does. */
async function type(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = el instanceof HTMLSelectElement ? window.HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
  await act(async () => {
    setter.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
  await flush();
}

const field = (id: string) => container.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement | null;
/** A choice: its card also carries the hint, so match on the start of its text. */
const radio = (name: string | RegExp) =>
  [...container.querySelectorAll('[role="radio"]')].find((r) =>
    typeof name === "string" ? r.textContent?.trim().startsWith(name) : name.test(r.textContent ?? ""),
  ) as HTMLButtonElement | undefined;

/** Walk steps 1–3 with valid answers so a test can start where it cares. */
async function toLimits(patch: Partial<Draft> = {}, onGo: (stage: StageId) => void = () => {}) {
  render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making", spreads: "0.1", ...patch }, onGo);
  await flush();
  await click(next()); // 1 → 2
  await click(next()); // 2 → 3
  await type(field("design-exchange")!, "Binance");
  await click(radio("Spot"));
  await type(field("design-pairs")!, "BTC-USDT");
  await click(next()); // 3 → 4
}

beforeEach(() => {
  prefs.current = { profile: { display_name: "Ada" } };
  prefs.pending = false;
  prefs.fail = false;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  sessionStorage.clear();
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  sessionStorage.clear();
  localStorage.clear();
});

/* ── The opening message says what the draft actually is ─────────────────── */

describe("the assistant's opening message", () => {
  const draft = (over: Partial<Draft>): Draft => ({
    ...emptyDraft(),
    botKind: "strategy",
    startingPoint: "scratch",
    title: "Wavy",
    ...over,
  });

  it("names the pairs and a fixed number of positions", () => {
    const bullets = openingMessage(
      draft({
        strategyType: "Market Making",
        exchange: "Binance",
        marketType: "Spot",
        pairs: ["BTC-USDT", "ETH-USDT"],
        pairsText: "BTC-USDT, ETH-USDT",
        maxPositionsMode: "fixed",
        maxPositions: 3,
      }),
    ).bullets!;
    expect(bullets[1]).toBe("It trades BTC-USDT, ETH-USDT on Binance, holding 3 open positions.");
  });

  it("says the agent picks the pairs, and the budget sizes the positions, for Dynamic", () => {
    const bullets = openingMessage(
      draft({
        strategyType: "Market Making",
        exchange: "KuCoin",
        marketType: "Spot",
        pairsDynamic: true,
        maxPositionsMode: "dynamic",
      }),
    ).bullets!;
    expect(bullets[1]).toBe("It trades the pairs the agent picks on KuCoin, holding positions sized from your budget.");
    // The old generic "up to 1 market and 3 open positions" is gone.
    expect(bullets[1]).not.toContain("up to 1 market");
  });

  it("falls back to the pair and to 'still to be set' when Limits were not answered", () => {
    const bullets = openingMessage(
      draft({ strategyType: "Arbitrage", exchange: "Gate", marketType: "Spot", pair: "BTC-USDT" }),
    ).bullets!;
    expect(bullets[1]).toBe("It trades BTC-USDT on Gate, holding positions still to be set.");
  });

  it("keeps one position in the singular", () => {
    const bullets = openingMessage(
      draft({ strategyType: "Arbitrage", pair: "BTC-USDT", maxPositionsMode: "fixed", maxPositions: 1 }),
    ).bullets!;
    expect(bullets[1]).toContain("holding 1 open position.");
  });
});

describe("Design wizard", () => {
  it("greets the person by the name onboarding stored", async () => {
    render();
    await flush();
    await flush();
    expect(text()).toContain("What are we building, Ada?");
  });

  it("falls back to the plain 'algo trader' when no name is stored", async () => {
    prefs.current = {};
    render();
    await flush();
    await flush();
    expect(text()).toContain("What are we building, algo trader?");
  });

  it("asks the question with no name at all while the profile is still loading", async () => {
    prefs.pending = true;
    render();
    await flush();
    // No fallback while we do not know yet: that is the flash SysAdmin saw.
    expect(text()).toContain("What are we building?");
    expect(text()).not.toContain("algo trader");
    expect(text()).not.toContain("What are we building,");
  });

  it("uses 'algo trader' once the load has finished with no name", async () => {
    prefs.current = { profile: { display_name: "   " } };
    render();
    await flush();
    await flush();
    expect(text()).toContain("What are we building, algo trader?");
  });

  it("uses 'algo trader' when the preferences request fails", async () => {
    prefs.fail = true;
    render();
    await flush(20);
    await flush(20);
    expect(text()).toContain("What are we building, algo trader?");
  });

  it("keeps the pair list under the field, so Next is one click away", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making", spreads: "0.1" });
    await flush();
    await click(next()); // 1 → 2
    await click(next()); // 2 → 3
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT");

    const list = container.querySelector('[role="listbox"]')!;
    expect(list).toBeTruthy();
    // In the flow below its own field: an overlay would sit on top of Next.
    expect(list.className).not.toContain("absolute");
    expect(list.parentElement?.querySelector("input")).toBe(field("design-pairs"));
  });

  it("does not close the list between mousedown and mouseup on Next", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making", spreads: "0.1" });
    await flush();
    await click(next()); // 1 → 2
    await click(next()); // 2 → 3
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT");
    expect(container.querySelector('[role="listbox"]')).toBeTruthy();

    // The pointer goes down outside the field: the list must survive until the
    // click that follows, or the button would move before it is released.
    await act(async () => {
      field("design-pairs")!.focus();
      document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      field("design-pairs")!.blur();
    });
    expect(container.querySelector('[role="listbox"]')).toBeTruthy();

    // The click on Next lands on a button that has not moved, and advances.
    await click(next());
    expect(stepLabel()).toBe("Step 4 of 5: Limits");
    // And the list goes with the step it belonged to.
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it("still closes the list when focus leaves by keyboard", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making", spreads: "0.1" });
    await flush();
    await click(next());
    await click(next());
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT");

    await act(async () => {
      field("design-pairs")!.focus();
      field("design-pairs")!.blur(); // Tab away, no pointer at all
    });
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it("puts focus on the first Limits field: Spreads for Market Making", async () => {
    await toLimits();
    expect(stepLabel()).toBe("Step 4 of 5: Limits");
    expect(document.activeElement).toBe(field("design-spreads"));
  });

  it("puts focus on Target Profit on Limits when there are no spreads", async () => {
    await toLimits({ strategyType: "Arbitrage", spreads: "" });
    expect(stepLabel()).toBe("Step 4 of 5: Limits");
    expect(document.activeElement).toBe(field("design-target-profit"));
  });

  it("opens on Starting point, with five dots and a step counter", async () => {
    render();
    await flush();
    expect(currentDot()).toBe(0);
    expect(dots()).toHaveLength(5);
    expect(dots().map((d) => d.getAttribute("aria-label"))).toEqual([
      "Step 1 of 5",
      "Step 2 of 5",
      "Step 3 of 5",
      "Step 4 of 5",
      "Step 5 of 5",
    ]);
    expect(stepLabel()).toBe("Step 1 of 5: Starting point");
    // Starting point is on step 1, not later.
    expect(text()).toContain("Start from scratch");
    expect(text()).toContain("Bot type");
    // Later steps are not clickable yet.
    expect(dots()[4].disabled).toBe(true);
  });

  it("puts Bot type and Trading Style together on step 2, and nothing says 'Strategy or agent type'", async () => {
    render({ startingPoint: "scratch" });
    await flush();
    await click(next());
    expect(stepLabel()).toBe("Step 2 of 5: Bot type & Trading Style");
    expect(container.querySelector('[role="radiogroup"][aria-label="Bot type"]')).toBeTruthy();
    expect(text()).toContain("Trading Style");
    expect(text()).not.toContain("Strategy or agent type");
    expect(container.querySelector('[role="radiogroup"][aria-label="Trading Style"]')).toBeTruthy();
  });

  it("puts exchange, market type and pairs on one Markets step, with no old Markets picker", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    expect(stepLabel()).toBe("Step 3 of 5: Markets");
    expect(field("design-exchange")).toBeTruthy();
    expect(container.querySelector('[role="radiogroup"][aria-label="Market type"]')).toBeTruthy();
    expect(field("design-pairs")).toBeTruthy();
    // The old "Markets" 1 / 2 / 10 picker and the pair combobox are gone.
    expect(container.querySelector('[role="radiogroup"][aria-label="How many markets"]')).toBeNull();
    expect(container.querySelector('[role="combobox"]')).toBeNull();
  });

  it("turns comma entries into chips, drops duplicates and flags a bad pair", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));

    await type(field("design-pairs")!, "btc-usdt, eth-usdt, BTC-USDT");
    const chips = [...container.querySelectorAll('ul[aria-label="Market pair(s) entries"] li')].map((li) =>
      li.textContent?.replace("×", "").trim(),
    );
    expect(chips).toEqual(["BTC-USDT", "ETH-USDT"]);
    expect(draft().pairs).toEqual(["BTC-USDT", "ETH-USDT"]);

    await type(field("design-pairs")!, "BTC-USDT, NOPE");
    // While the list is open the token is still being typed, so it is not an
    // error yet; Escape closes the list and the entry is then flagged.
    expect(text()).not.toContain("Not reading as a valid entry: NOPE");
    await act(async () => {
      field("design-pairs")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    await flush();
    expect(text()).toContain("Not reading as a valid entry: NOPE");
    // The good entry still counts, so Next is not blocked by the bad one.
    expect(next()!.disabled).toBe(false);

    // A field with nothing valid blocks Next.
    await type(field("design-pairs")!, "NOPE");
    expect(next()!.disabled).toBe(true);
  });

  it("greys the pair field under Dynamic, unblocks Next, and restores the text", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT");

    const dynamic = () => container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    await click(dynamic());

    const input = field("design-pairs") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(input.tabIndex).toBe(-1);
    expect(draft().pairsDynamic).toBe(true);
    expect(next()!.disabled).toBe(false);

    // The typed text is kept while the field is off…
    await click(dynamic());
    expect((field("design-pairs") as HTMLInputElement).value).toBe("BTC-USDT");
    expect((field("design-pairs") as HTMLInputElement).disabled).toBe(false);
  });

  it("shows Spreads only for Market Making, and keeps what was typed across a switch", async () => {
    await toLimits();
    expect(text()).toContain("Spreads (%)");
    await type(field("design-spreads")!, "0.1, 0.3");
    expect(draft().spreads).toBe("0.1, 0.3");

    // Back to Trading Style, choose Directional: Spreads leaves the step.
    await click(back());
    await click(back());
    await click(radio("Directional"));
    await click(next());
    await click(next());
    expect(text()).not.toContain("Spreads (%)");
    expect(draft().spreads).toBe("0.1, 0.3");

    // Back again to Market Making: the typed spreads are still there.
    await click(back());
    await click(back());
    await click(radio("Market Making"));
    await click(next());
    await click(next());
    expect(text()).toContain("Spreads (%)");
    expect((field("design-spreads") as HTMLInputElement).value).toBe("0.1, 0.3");
  });

  it("requires Target Profit and Stop Loss as positive numbers, prefilled with nothing", async () => {
    await toLimits();
    expect((field("design-target-profit") as HTMLInputElement).value).toBe("");
    expect((field("design-stop-loss") as HTMLInputElement).value).toBe("");
    expect(next()!.disabled).toBe(true);
    expect(text()).toContain("Target Profit is required.");
    expect(text()).toContain("Stop Loss is required.");

    await type(field("design-target-profit")!, "2");
    await type(field("design-stop-loss")!, "0");
    expect(text()).toContain("Stop Loss must be greater than 0.");

    await type(field("design-stop-loss")!, "1.5");
    expect(text()).not.toContain("Stop Loss must be greater than 0.");
  });

  it("has no preset Max Positions: no default, no 1/3/5 buttons, Fixed needs a number", async () => {
    await toLimits();
    expect(draft().maxPositionsMode).toBeNull();
    expect(field("design-max-positions")).toBeNull();
    const quickPicks = [...container.querySelectorAll("button")].filter((b) =>
      ["1", "3", "5"].includes(b.textContent?.trim() ?? ""),
    );
    expect(quickPicks).toHaveLength(0);

    await type(field("design-target-profit")!, "2");
    await type(field("design-stop-loss")!, "1.5");
    expect(next()!.disabled).toBe(true);

    await click(radio("Dynamic"));
    expect(text()).toContain("Depends on your budget");
    expect(field("design-max-positions")).toBeNull();
    expect(next()!.disabled).toBe(false);

    await click(radio("Fixed"));
    expect(next()!.disabled).toBe(true);
    await type(field("design-max-positions")!, "2.5");
    expect(text()).toContain("Max positions must be a whole number.");
    await type(field("design-max-positions")!, "4");
    expect(next()!.disabled).toBe(false);
    expect(draft().maxPositions).toBe(4);
  });

  it("starts an older saved draft at step 1 without crashing", async () => {
    // The old shape: no pairs, no limits, a single pair and the old market quantity.
    const old = {
      botKind: "agent",
      strategyType: "LP",
      exchange: "Meteora",
      marketType: "LP",
      pair: "SOL-USDC",
      marketQty: 2,
      maxPositions: 3,
      startingPoint: "import",
      howItWorks: "old notes",
      title: "Old draft",
    } as unknown as Partial<Draft>;
    render(old);
    await flush();
    expect(currentDot()).toBe(0);
    expect(stepLabel()).toBe("Step 1 of 5: Starting point");
    // It keeps what it had and fills the rest with empties.
    expect(draft().title).toBe("Old draft");
    expect(draft().pairs).toEqual([]);
    expect(draft().maxPositionsMode).toBeNull();
  });

  it("keeps the answers when Back is used", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    await type(field("design-exchange")!, "Binance");
    await type(field("design-pairs")!, "BTC-USDT, ETH-USDT");
    await click(back());
    await click(next());
    expect((field("design-exchange") as HTMLSelectElement).value).toBe("Binance");
    expect((field("design-pairs") as HTMLInputElement).value).toBe("BTC-USDT, ETH-USDT");
  });

  it("reviews the answers, then opens the chat and finishes on Backtest", async () => {
    const goTo = vi.fn();
    await toLimits({}, goTo);
    await type(field("design-target-profit")!, "2");
    await type(field("design-stop-loss")!, "1.5");
    await click(radio("Fixed"));
    await type(field("design-max-positions")!, "4");
    await click(next());

    expect(stepLabel()).toBe("Step 5 of 5: Review");
    expect(text()).toContain("Trading Style");
    expect(text()).toContain("BTC-USDT");
    expect(text()).toContain("2%");
    expect(text()).toContain("1.5%");
    expect(text()).toContain("Max positions");

    await type(field("design-title")!, "BTC-USDT Market Making Bot");
    await click(next());
    // The chat is open now.
    expect(text()).toContain("Design with the assistant");
    const done = button(/I'm done designing/);
    expect(done, "the chat should offer I'm done designing").toBeTruthy();
    await click(done);
    expect(draft().designDone).toBe(true);
    expect(goTo).toHaveBeenCalledWith("backtest");
  });

  /* ── The live "Your draft" box ─────────────────────────────────────── */

  const box = () => container.querySelector('section[aria-label="Your draft"]') as HTMLElement | null;
  const boxRows = () =>
    [...(box()?.querySelectorAll("dl > div") ?? [])].map((row) => ({
      label: row.querySelector("dt")?.textContent?.trim() ?? "",
      value: row.querySelector("dd")?.textContent?.trim() ?? "",
      current: row.getAttribute("aria-current") === "step",
    }));
  const rowNamed = (label: string) => boxRows().find((row) => row.label.replace(/^›\s*/, "") === label);

  it("shows the draft box on steps 1–4 and not beside the Review summary", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Directional", spreads: "" });
    await flush();
    expect(box()).toBeTruthy();
    await click(next()); // step 2
    expect(box()).toBeTruthy();
    await click(next()); // step 3
    expect(box()).toBeTruthy();
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT");
    await click(next()); // step 4
    expect(box()).toBeTruthy();
    await type(field("design-target-profit")!, "2");
    await type(field("design-stop-loss")!, "1");
    await click(radio("Dynamic"));
    await click(next()); // step 5 Review
    expect(box()).toBeNull();
    expect(text()).toContain("Trading Style"); // the Review card still summarises
  });

  it("starts with the answers unanswered and clears 'Not set yet' as they are given", async () => {
    render();
    await flush();
    const labels = boxRows().map((row) => row.label.replace(/^›\s*/, ""));
    expect(labels).toEqual([
      "Starting point",
      "Bot type",
      "Trading Style",
      "Exchange",
      "Market type",
      "Pairs",
      "Target profit",
      "Stop loss",
      "Max positions",
    ]);
    expect(boxRows().every((row) => row.value === "Not set yet")).toBe(true);

    // Step 1's answer, then step 2's two.
    await click(radio("Start from scratch"));
    expect(rowNamed("Starting point")?.value).toBe("From scratch");
    await click(next());
    await click(radio("Agent"));
    await click(radio("Directional"));
    expect(rowNamed("Bot type")?.value).toBe("Agent");
    expect(rowNamed("Trading Style")?.value).toBe("Directional");
  });

  it("marks the step on screen and only goes back through earlier rows", async () => {
    render({ botKind: "strategy", startingPoint: "scratch" });
    await flush();
    expect(rowNamed("Starting point")?.current).toBe(true);
    expect(rowNamed("Bot type")?.current).toBe(false);
    // Nothing earlier to go back to on step 1.
    expect(box()!.querySelector("dl button")).toBeNull();

    await click(next()); // step 2
    expect(rowNamed("Bot type")?.current).toBe(true);
    expect(rowNamed("Trading Style")?.current).toBe(true);
    expect(rowNamed("Starting point")?.current).toBe(false);
    // Step 1's one row is the way back from here.
    const back = [...box()!.querySelectorAll("dl button")].map((b) => b.getAttribute("aria-label"));
    expect(back).toEqual(["Back to step 1, Starting point"]);

    await click([...box()!.querySelectorAll("dl button")][0]);
    expect(stepLabel()).toBe("Step 1 of 5: Starting point");
    // A later step's row is never a button.
    await click(next());
    const labels = [...box()!.querySelectorAll("dl button")].map((b) => b.getAttribute("aria-label"));
    expect(labels.some((l) => l?.includes("Step 3"))).toBe(false);
  });

  it("shows the pairs as chips, or Dynamic when the agent picks them", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    await type(field("design-exchange")!, "Binance");
    await click(radio("Spot"));
    await type(field("design-pairs")!, "BTC-USDT, ETH-USDT");
    const pairsRow = [...box()!.querySelectorAll("dl > div")].find(
      (row) => row.querySelector("dt")?.textContent?.replace(/^›\s*/, "").trim() === "Pairs",
    )!;
    expect([...pairsRow.querySelectorAll("dd span span")].map((span) => span.textContent)).toEqual([
      "BTC-USDT",
      "ETH-USDT",
    ]);

    await click(container.querySelector('input[type="checkbox"]') as HTMLElement);
    expect(rowNamed("Pairs")?.value).toBe("Dynamic (chosen by the agent)");
  });

  it("shows Spreads only for Market Making, and keeps the chips across a switch", async () => {
    await toLimits();
    await type(field("design-spreads")!, "0.1, 0.3");
    expect(rowNamed("Spreads")?.value).toBe("0.1%0.3%");
    expect(boxRows().map((r) => r.label.replace(/^›\s*/, ""))).toContain("Spreads");

    await click(back()); // step 3
    await click(back()); // step 2
    await click(radio("Directional"));
    await click(next());
    await click(next());
    expect(boxRows().map((r) => r.label.replace(/^›\s*/, ""))).not.toContain("Spreads");

    await click(back());
    await click(back());
    await click(radio("Market Making"));
    await click(next());
    await click(next());
    expect(rowNamed("Spreads")?.value).toBe("0.1%0.3%");
  });

  it("reads Max positions as Fixed: N or Dynamic", async () => {
    await toLimits();
    expect(rowNamed("Max positions")?.value).toBe("Not set yet");
    await click(radio("Fixed"));
    await type(field("design-max-positions")!, "4");
    expect(rowNamed("Max positions")?.value).toBe("Fixed: 4");
    await click(radio("Dynamic"));
    expect(rowNamed("Max positions")?.value).toBe("Dynamic (depends on budget)");
  });

  it("does not announce on every keystroke", async () => {
    render({ botKind: "strategy", startingPoint: "scratch", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    // The box itself has no live region; the one polite status is the step line.
    expect(box()!.querySelectorAll("[aria-live]")).toHaveLength(0);
    expect(box()!.querySelectorAll('[role="status"]')).toHaveLength(0);
    await type(field("design-pairs")!, "BTC-USDT");
    expect(box()!.querySelectorAll("[aria-live]")).toHaveLength(0);
    // The polite statuses are the step line and the "still needed" line, both
    // outside the box; neither fires per keystroke of a valid value.
    const statuses = [...container.querySelectorAll('[role="status"]')];
    expect(statuses.length).toBeGreaterThanOrEqual(1);
    expect(statuses.some((s) => s.textContent?.includes("Step 3 of 5: Markets"))).toBe(true);
    expect(box()!.querySelectorAll('[role="status"]')).toHaveLength(0);
  });

  /* ── The step-1 / step-2 split ──────────────────────────────────────── */

  it("shows only the starting point on step 1: Import, Start from scratch and Resume", async () => {
    render();
    await flush();
    expect(stepLabel()).toBe("Step 1 of 5: Starting point");
    const choices = [...container.querySelectorAll('[role="radiogroup"][aria-label="Starting point"] [role="radio"]')].map(
      (r) => r.textContent?.replace(/\s+/g, " ").trim().split(/(?=[A-Z])/)[0],
    );
    expect(choices).toHaveLength(3);
    expect(container.querySelector('[role="radiogroup"][aria-label="Starting point"]')?.textContent).toContain("Import");
    expect(container.querySelector('[role="radiogroup"][aria-label="Starting point"]')?.textContent).toContain(
      "Start from scratch",
    );
    expect(container.querySelector('[role="radiogroup"][aria-label="Starting point"]')?.textContent).toContain("Resume");
    // Bot type is not on step 1 any more (the draft box still lists the row for
    // step 2, which is where the answer now lives).
    expect(container.querySelector('[role="radiogroup"][aria-label="Bot type"]')).toBeNull();
    expect(container.querySelector("form")?.textContent).not.toContain("Bot type");
  });

  it("lists Bots Hub groups under From Learn, with the 14 greyed when signed out", async () => {
    render({ startingPoint: "import" });
    await flush();

    expect(button("From Learn")?.getAttribute("aria-pressed")).toBe("true");
    const ready = container.querySelector('ul[aria-label="Ready agents"]');
    const strategies = container.querySelector('ul[aria-label="Strategies"]');
    const hackathon = container.querySelector('ul[aria-label="Hackathon agents"]');
    expect(ready?.querySelectorAll("button")).toHaveLength(4);
    expect(strategies?.querySelectorAll("button").length).toBeGreaterThan(0);
    expect(hackathon?.querySelectorAll("button")).toHaveLength(14);
    expect(text()).toContain("Locked");
    expect(ready?.textContent).toContain("Directional Trader");
    for (const btn of [...(hackathon?.querySelectorAll("button") ?? [])]) {
      expect((btn as HTMLButtonElement).disabled).toBe(true);
    }
    expect([...ready!.querySelectorAll("button")].every((b) => !(b as HTMLButtonElement).disabled)).toBe(true);
  });

  it("fills Name-clone from a Ready agents Import pick", async () => {
    render({ startingPoint: "import" });
    await flush();
    const ready = container.querySelector('ul[aria-label="Ready agents"]');
    const row = [...(ready?.querySelectorAll("button") ?? [])].find((b) =>
      b.textContent?.includes("Directional Trader"),
    );
    await click(row);
    expect(draft().title).toBe("Directional Trader-clone");
    expect(draft().botKind).toBe("agent");
    expect(draft().strategyType).toBe("Directional");
    expect(draft().startingPoint).toBe("import");
    // Import pick stays on Starting point; only the Explore link jumps to Markets.
    expect(stepLabel()).toBe("Step 1 of 5: Starting point");
  });

  it("opens on Markets when origin.startAt says so", async () => {
    sessionStorage.setItem(
      "condor.build.origin.v1",
      JSON.stringify({
        from: "explore",
        itemId: "agent-directional-trader",
        label: "Based on Directional Trader (Learn, sample)",
        startAt: "markets",
      }),
    );
    render({
      startingPoint: "import",
      botKind: "agent",
      strategyType: "Directional",
      title: "Directional Trader-clone",
    });
    await flush();
    expect(stepLabel()).toBe("Step 3 of 5: Markets");
    expect(text()).toContain("Target exchange");
    expect(currentDot()).toBe(2);
    expect(dots()[0]?.disabled).toBe(false);
    expect(dots()[1]?.disabled).toBe(false);
  });

  it("blocks Next until a starting point is chosen, with nothing preselected", async () => {
    render();
    await flush();
    expect(draft().startingPoint).toBeNull();
    expect(next()!.disabled).toBe(true);
    expect(text()).toContain("Still needed: Starting point");

    await click(radio("Start from scratch"));
    expect(draft().startingPoint).toBe("scratch");
    expect(next()!.disabled).toBe(false);
  });

  it("offers Resume disabled with 'No saved draft yet' on an empty draft", async () => {
    render();
    await flush();
    const resume = radio("Resume")!;
    expect(resume.disabled).toBe(true);
    expect(resume.getAttribute("aria-disabled")).toBe("true");
    expect(resume.textContent).toContain("No saved draft yet");
  });

  it("keeps Resume disabled when only the starting point was answered", async () => {
    for (const point of ["import", "scratch"] as const) {
      render({ startingPoint: point });
      await flush();
      const resume = radio("Resume")!;
      expect(resume.disabled).toBe(true);
      expect(resume.textContent).toContain("No saved draft yet");
      act(() => root.unmount());
      root = createRoot(container);
    }
  });

  it("enables Resume for a saved draft and lands on the first incomplete step", async () => {
    render({ startingPoint: "scratch", botKind: "strategy", strategyType: "Market Making", exchange: "Binance" });
    await flush();
    const resume = radio("Resume")!;
    expect(resume.disabled).toBe(false);
    expect(resume.textContent).not.toContain("No saved draft yet");

    await click(resume);
    // Market type and pairs were never answered, so step 3 is where it goes.
    expect(stepLabel()).toBe("Step 3 of 5: Markets");
    // It kept the answers it had.
    expect(draft().strategyType).toBe("Market Making");
    expect(draft().exchange).toBe("Binance");
  });

  it("resumes to Review when every step is already complete", async () => {
    render({
      startingPoint: "scratch",
      botKind: "strategy",
      strategyType: "Directional",
      exchange: "Binance",
      marketType: "Spot",
      pairs: ["BTC-USDT"],
      pairsText: "BTC-USDT",
      targetProfit: 2,
      stopLoss: 1,
      maxPositionsMode: "dynamic",
      title: "Done bot",
    });
    await flush();
    await click(radio("Resume"));
    expect(stepLabel()).toBe("Step 5 of 5: Review");
  });

  it("needs both Bot type and Trading Style on step 2, with neither preselected", async () => {
    render({ startingPoint: "scratch" });
    await flush();
    await click(next());
    expect(stepLabel()).toBe("Step 2 of 5: Bot type & Trading Style");
    expect(container.querySelector('[role="radiogroup"][aria-label="Bot type"]')).toBeTruthy();
    // Exactly one of each: the combined card shows no duplicate chip row.
    expect(container.querySelectorAll('[role="radiogroup"][aria-label="Bot type"]')).toHaveLength(1);
    expect(container.querySelectorAll('[role="radiogroup"][aria-label="Trading Style"]')).toHaveLength(1);
    expect(
      container.querySelectorAll('[role="radiogroup"][aria-label="Trading Style"] [role="radio"]'),
    ).toHaveLength(6);
    expect(text()).toContain("Required");
    expect(draft().botKind).toBeNull();
    expect(draft().strategyType).toBeNull();
    expect(next()!.disabled).toBe(true);
    expect(text()).toContain("Still needed: Bot type, Trading Style");

    await click(radio("Agent"));
    expect(next()!.disabled).toBe(true);
    await click(radio("Market Making"));
    expect(next()!.disabled).toBe(false);
  });

  it("keeps a resumed draft's Bot type and Trading Style, and does not wipe the style on a type change", async () => {
    render({ startingPoint: "scratch", botKind: "agent", strategyType: "LP" });
    await flush();
    await click(next());
    expect(draft().botKind).toBe("agent");
    expect(draft().strategyType).toBe("LP");
    await click(radio("Strategy"));
    // Nothing links the two today: the style stays.
    expect(draft().strategyType).toBe("LP");
  });

  it("names the five steps for the dots and the draft box", async () => {
    render();
    await flush();
    const titles = dots().map((d) => d.getAttribute("title"));
    expect(titles).toEqual(["Starting point", "Bot type & Trading Style", "Markets", "Limits", "Review"]);
    expect(dots().map((d) => d.getAttribute("aria-label"))).toEqual([
      "Step 1 of 5",
      "Step 2 of 5",
      "Step 3 of 5",
      "Step 4 of 5",
      "Step 5 of 5",
    ]);
  });

  it("orders the Review summary like the steps", async () => {
    render({
      startingPoint: "import",
      botKind: "strategy",
      strategyType: "Market Making",
      exchange: "Binance",
      marketType: "Spot",
      pairs: ["BTC-USDT"],
      pairsText: "BTC-USDT",
      spreads: "0.1",
      targetProfit: 2,
      stopLoss: 1,
      maxPositionsMode: "dynamic",
      title: "Ordered bot",
    });
    await flush();
    await click(radio("Resume"));
    expect(stepLabel()).toBe("Step 5 of 5: Review");
    const rows = [...container.querySelectorAll("form dl > div dt")].map((dt) => dt.textContent?.trim());
    expect(rows).toEqual([
      "Starting point",
      "Bot type",
      "Trading Style",
      "Exchange",
      "Market",
      "Pairs",
      "Spreads",
      "Target profit",
      "Stop loss",
      "Max positions",
    ]);
  });

  /* ── Pair suggestions in the Markets step ───────────────────────────── */

  /** Step 3 with an exchange chosen (and nothing typed in the pair field). */
  async function toMarkets(exchange: string | null = "Binance") {
    render({ startingPoint: "scratch", botKind: "strategy", strategyType: "Market Making" });
    await flush();
    await click(next());
    await click(next());
    if (exchange) {
      await type(field("design-exchange")!, exchange);
      await click(radio("Spot"));
    }
  }
  const listbox = () => container.querySelector('[role="listbox"]') as HTMLElement | null;
  const options = () => [...(listbox()?.querySelectorAll('[role="option"]') ?? [])].map((o) => o.textContent?.trim());
  const pickField = () => field("design-pairs") as HTMLInputElement;

  it("opens on typing with an exchange chosen and filters on the pair being typed", async () => {
    await toMarkets();
    expect(pickField().getAttribute("role")).toBe("combobox");
    expect(pickField().getAttribute("aria-expanded")).toBe("false");

    await act(async () => {
      pickField().focus();
    });
    await flush();
    await type(pickField(), "BTC");
    expect(pickField().getAttribute("aria-expanded")).toBe("true");
    expect(pickField().getAttribute("aria-controls")).toBe(listbox()!.id);
    expect(options()).toContain("BTC-USDT");
    expect(options().every((pair) => pair?.includes("BTC"))).toBe(true);
    // The list is the venue's sample pairs, named as sample.
    expect(listbox()!.getAttribute("aria-label")).toBe("Sample pairs for Binance");
    // The half-typed token is not called an error while the list is open.
    expect(text()).not.toContain("Not reading as a valid entry: BTC");
  });

  it("suggests on the text after the last comma only", async () => {
    await toMarkets();
    await type(pickField(), "BTC-USDT, ET");
    expect(options()).toEqual(expect.arrayContaining(["ETH-USDT"]));
    expect(options().every((pair) => pair?.startsWith("ET"))).toBe(true);
  });

  it("leaves out pairs already entered", async () => {
    await toMarkets();
    await type(pickField(), "BTC-USDT, ETH");
    expect(options()).not.toContain("BTC-USDT");
    expect(options()).toContain("ETH-USDT");
  });

  it("inserts a clicked suggestion, and a comma after it", async () => {
    await toMarkets();
    await type(pickField(), "BTC-USDT, ET");
    const eth = [...listbox()!.querySelectorAll('[role="option"]')].find((o) => o.textContent === "ETH-USDT")!;
    await click(eth.querySelector("button"));
    expect(pickField().value).toBe("BTC-USDT, ETH-USDT, ");
    expect(draft().pairs).toEqual(["BTC-USDT", "ETH-USDT"]);
    // Two chips, as before.
    expect(container.querySelectorAll('ul[aria-label="Market pair(s) entries"] li')).toHaveLength(2);
    expect(listbox()).toBeNull();
  });

  it("picks with the arrow keys and Enter, and closes on Escape", async () => {
    await toMarkets();
    await type(pickField(), "BT");
    const press = async (key: string) =>
      act(async () => {
        pickField().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      });
    await press("ArrowDown");
    expect(pickField().getAttribute("aria-activedescendant")).toBeTruthy();
    await press("Enter");
    await flush();
    expect(draft().pairs.length).toBe(1);
    expect(pickField().value.endsWith(", ")).toBe(true);

    await type(pickField(), "ET");
    expect(listbox()).toBeTruthy();
    await press("Escape");
    await flush();
    expect(listbox()).toBeNull();
  });

  it("asks for an exchange first, with the field disabled", async () => {
    await toMarkets(null);
    expect(pickField().disabled).toBe(true);
    expect(pickField().placeholder).toBe("Pick an exchange first");
    expect(text()).toContain("Pick an exchange first");
    expect(listbox()).toBeNull();
  });

  it("says so when nothing matches, and still takes the typed pair", async () => {
    await toMarkets();
    await type(pickField(), "NOPE-USDT");
    expect(listbox()!.textContent).toContain("No sample pair matches. You can still type it.");
    expect(options()).toHaveLength(0);
    // Typing a comma commits it to a chip like any other entry.
    await type(pickField(), "NOPE-USDT, ");
    expect(draft().pairs).toEqual(["NOPE-USDT"]);
    expect(container.querySelectorAll('ul[aria-label="Market pair(s) entries"] li')).toHaveLength(1);
  });

  it("never opens the list when Dynamic is checked", async () => {
    await toMarkets();
    await click(container.querySelector('input[type="checkbox"]') as HTMLElement);
    await type(pickField(), "BT");
    expect(pickField().disabled).toBe(true);
    expect(listbox()).toBeNull();
    // No combobox semantics at all while the field is off.
    expect(pickField().getAttribute("aria-expanded")).not.toBe("true");
  });

  /* ── The step caption shows the count, not the name ─────────────────── */

  it("shows only 'Step 1 of 5' under the dots, with the step name hidden for AT", async () => {
    render();
    await flush();
    const caption = container.querySelector('nav[aria-label="Design progress"] p')!;
    expect(visibleCaption()).toBe("Step 1 of 5");
    // The name is still there, inside the visually-hidden span only.
    expect(caption.querySelector(".sr-only")?.textContent).toBe(": Starting point");
    expect(caption.textContent).toBe("Step 1 of 5: Starting point");
    // And on screen the step's name appears once, as the card's own heading.
    const headings = [...container.querySelectorAll("h3")].filter((h) => h.textContent === "Starting point");
    expect(headings).toHaveLength(1);
  });

  it("does the same on a later step, so no step name sits under the dots", async () => {
    render({ startingPoint: "scratch" });
    await flush();
    await click(next()); // step 2
    expect(visibleCaption()).toBe("Step 2 of 5");
    expect(container.querySelector('nav[aria-label="Design progress"] p .sr-only')?.textContent).toBe(
      ": Bot type & Trading Style",
    );
    // The dots keep their plain labels.
    expect(dots().map((d) => d.getAttribute("aria-label"))).toEqual([
      "Step 1 of 5",
      "Step 2 of 5",
      "Step 3 of 5",
      "Step 4 of 5",
      "Step 5 of 5",
    ]);
    // The polite status can still name the step for assistive technology.
    const status = [...container.querySelectorAll('[role="status"]')].find((s) =>
      s.textContent?.startsWith("Step 2 of 5"),
    );
    expect(status?.textContent).toContain("Bot type & Trading Style");
  });

  /* ── The card shows the count, not its own title ────────────────────── */

  /** The card's header block: the eyebrow and the badge, and nothing else. */
  const cardHeader = () => {
    const eyebrow = [...container.querySelectorAll("form p")].find((p) =>
      /^Step \d of \d$/.test(p.textContent?.trim() ?? ""),
    )!;
    return eyebrow.parentElement!;
  };

  it("has no visible step title on step 1, only the eyebrow and the question", async () => {
    render();
    await flush();
    // The eyebrow (uppercase by CSS) is on screen, the step's name is not.
    expect(visibleIn(cardHeader())).toBe("Step 1 of 5");
    expect(cardHeader().querySelector("h3.sr-only")).toBeTruthy();
    // The question's own legend is untouched.
    expect(container.querySelector('legend')?.textContent).toContain("Where do you start?");
    // The name is still a heading, level 3, hidden from sight but not from AT.
    const heading = [...container.querySelectorAll("form h3")].find((h) => h.textContent === "Starting point")!;
    expect(heading).toBeTruthy();
    expect(heading.classList.contains("sr-only")).toBe(true);
  });

  it("does the same on step 2", async () => {
    render({ startingPoint: "scratch" });
    await flush();
    await click(next());
    expect(visibleIn(cardHeader())).toBe("Step 2 of 5");
    expect(cardHeader().querySelector("h3.sr-only")).toBeTruthy();
    // The card's question controls are still there.
    expect(container.querySelector('[role="radiogroup"][aria-label="Bot type"]')).toBeTruthy();
    expect(container.querySelector('[role="radiogroup"][aria-label="Trading Style"]')).toBeTruthy();
    const heading = [...container.querySelectorAll("form h3")].find(
      (h) => h.textContent === "Bot type & Trading Style",
    )!;
    expect(heading.classList.contains("sr-only")).toBe(true);
  });
});
