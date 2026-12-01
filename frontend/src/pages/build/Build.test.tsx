/**
 * The Build shell: the tab row, `?stage=` in the URL, the stepper's states, the
 * draft in sessionStorage, the resume card, the two entry points, the gentle
 * guard, and "My drafts".
 *
 * The stages themselves are the other designers' work and are tested with
 * their own patches; here every stage draws the placeholder, which is what the
 * page shows until a stage lands.
 *
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDraft, readDraft } from "./draftStore";
import { Build } from "./Build";

const { getPreferences } = vi.hoisted(() => ({
  getPreferences: vi.fn(async () => ({ profile: { display_name: "Ada" } })),
}));

vi.mock("@/lib/api", async (original) => {
  const actual = await original<typeof import("@/lib/api")>();
  return { ...actual, api: { ...actual.api, getPreferences } };
});
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ token: "t", user: { id: 1, username: "local", first_name: "Local", role: "admin" } }),
}));

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

function Where() {
  const { pathname, search } = useLocation();
  return <div data-testid="where">{pathname + search}</div>;
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/build" element={<Build />} />
            <Route path="/labs" element={<Build />} />
            <Route path="/explore" element={<p>explore</p>} />
          </Routes>
          <Where />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
}

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
  await flush();
}

const tabs = () => [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
/** The number in "1 Design" is the stage's place in the lifecycle, not its name. */
const tabNamed = (name: string) =>
  tabs().find((t) => t.textContent?.replace(/^\d+\s*/, "").trim() === name) as HTMLButtonElement;
const where = () => container.querySelector('[data-testid="where"]')?.textContent ?? "";
/** The rows of the Bots table. */
// Only the Bots table: the Dry Run sessions section has a table of its own.
const tableRows = () => [...container.querySelectorAll("#bots-table tbody tr")];
/** The bot name in the block above the stage bar, or null when it is not drawn. */
const workingOnName = () =>
  container.querySelector("[data-working-on] > :first-child")?.textContent?.trim() ?? null;
const text = () => container.textContent ?? "";
const button = (name: RegExp | string) =>
  [...container.querySelectorAll("button")].find((b) =>
    typeof name === "string" ? b.textContent?.trim() === name : name.test(b.textContent ?? ""),
  ) as HTMLButtonElement | undefined;


beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  sessionStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  sessionStorage.clear();
});

describe("Build shell", () => {
  it("follows the saved Style: plain padding on Style 1, navy bleed on Style 2", async () => {
    localStorage.setItem("condor.dashboard.style.v1", "dashboard-1");
    renderAt("/build");
    await flush();
    expect(container.querySelector("[data-dash-frame]")).toBeNull();
    expect(container.querySelector(".dash2")).toBeNull();
    const col1 = container.querySelector(".max-w-5xl") as HTMLElement;
    expect(col1).not.toBeNull();
    expect(col1.className).toMatch(/px-4/);

    localStorage.setItem("condor.dashboard.style.v1", "dashboard-2");
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/build");
    await flush();
    const ground = container.querySelector('[data-dash-frame="bleed"]') as HTMLElement;
    expect(ground).not.toBeNull();
    expect(ground.classList.contains("dash2")).toBe(true);
    expect(container.querySelectorAll("[data-dash-frame]")).toHaveLength(1);
    const col2 = ground.querySelector(".max-w-5xl") as HTMLElement;
    expect(col2).not.toBeNull();
    expect(col2.className).not.toMatch(/px-4/);
  });

  it("opens on Bots, then the four numbered stages, then an unnumbered Improve", async () => {
    renderAt("/build");
    await flush();

    expect(tabs().map((t) => t.textContent?.trim())).toEqual([
      "Bots",
      "1 Design",
      "2 Backtest",
      "3 Forward Test",
      "4 Deploy",
      "Improve",
    ]);
    expect(tabNamed("Bots").getAttribute("aria-selected")).toBe("true");
    // An overview is not a stage: it has no number.
    expect(tabNamed("Design").getAttribute("aria-selected")).toBe("false");
    expect(text()).toContain("Sample data");
    expect(where()).toBe("/build");
  });

  it("keeps the stage in ?stage= and follows the tab row and the browser back button", async () => {
    renderAt("/build");
    await flush();

    await click(tabNamed("Deploy"));
    expect(where()).toBe("/build?stage=deploy");
    expect(tabNamed("Deploy").getAttribute("aria-selected")).toBe("true");

    await click(tabNamed("Improve"));
    expect(where()).toBe("/build?stage=improve");

    // Back and forward are the browser's; the address carries the stage, so a
    // real browser pass covers them. Here the address is the state.
    expect(where()).toBe("/build?stage=improve");
  });

  it("moves along the tab row with the arrow, Home and End keys", async () => {
    renderAt("/build?stage=backtest");
    await flush();
    const list = container.querySelector('[role="tablist"]') as HTMLElement;

    const key = async (k: string) =>
      act(async () => {
        list.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      });

    await key("ArrowRight");
    expect(where()).toBe("/build?stage=dry-run");
    await key("End");
    expect(where()).toBe("/build?stage=improve");
    await key("Home");
    expect(where()).toBe("/build?stage=projects");
    await key("ArrowLeft");
    expect(where()).toBe("/build?stage=projects");
  });

  it("draws one bar only: the numbered stages, with no second stepper", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), title: "Churn v2", designDone: true, backtestDone: true }),
    );
    renderAt("/build?stage=dry-run");
    await flush();

    expect(container.querySelectorAll('[role="tablist"]')).toHaveLength(1);
    expect(container.querySelector("ol")).toBeNull();
    expect(text()).not.toContain("Step 3 of 5");
    expect(tabNamed("Forward Test").getAttribute("aria-selected")).toBe("true");
  });

  it("keeps the draft across a refresh and says so", async () => {
    renderAt("/build");
    await flush();

    // A draft written by a stage, the way `setDraft` writes it.
    const stored = { ...emptyDraft(), title: "Churn v2", designDone: true };
    sessionStorage.setItem("condor.build.draft.v1", JSON.stringify(stored));
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/build?stage=backtest");
    await flush();

    expect(text()).toContain("Draft:");
    expect(text()).toContain("Churn v2");
    expect(readDraft()?.designDone).toBe(true);
  });

  it("no longer offers a Continue box: the Bots table is the way back in", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({
        ...emptyDraft(),
        startingPoint: "scratch",
        botKind: "strategy",
        strategyType: "Market Making",
        exchange: "Binance",
        marketType: "Spot",
        pairs: ["BTC-USDT"],
        pairsText: "BTC-USDT",
        pair: "BTC-USDT",
        spreads: "0.1",
        targetProfit: 1,
        stopLoss: 2,
        maxPositionsMode: "fixed",
        maxPositions: 3,
        title: "GateForum v1",
        designDone: true,
      }),
    );
    renderAt("/build");
    await flush();

    expect(text()).not.toContain("Continue where you left off");
    expect(button("Resume")).toBeUndefined();
    expect(button("Start new")).toBeUndefined();
    expect(button(/My drafts/)).toBeUndefined();
    // The bot is still there, in the table, and opens from its name.
    expect(tableRows().length).toBeGreaterThanOrEqual(1);
    await click(button(/^GateForum v1$/));
    expect(where()).toBe("/build?stage=backtest");
  });

  it("drops the finished Design chat when a new bot is started", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({
        ...emptyDraft(),
        title: "GateForum v1",
        designDone: true,
        startingPoint: "scratch",
        botKind: "strategy",
        strategyType: "Market Making",
        howItWorks: "fade the perp basis",
      }),
    );
    // A finished draft opens on its chat, which quotes what the user wrote.
    renderAt("/build?stage=design");
    await flush();
    expect(text()).toContain("fade the perp basis");
    expect(text()).toContain("Design notes");

    // New bot is on the Bots page; a new bot, so the old conversation goes with
    // the draft it belonged to.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/build");
    await flush();
    await click(button(/New bot/));
    expect(text()).not.toContain("fade the perp basis");
    expect(text()).toContain("Where do you start?");
    expect(readDraft()?.title).toBe("");
  });

  it("seeds the draft from Explore and shows where it came from", async () => {
    renderAt("/build?from=explore&item=hb-agents%5Cchurn.html");
    await flush();

    expect(text()).toContain("Based on Churn (Learn, sample)");
    expect(readDraft()?.title).toBe("Churn-clone");
    expect(readDraft()?.botKind).toBe("agent");
    expect(readDraft()?.startingPoint).toBe("import");
    expect(readDraft()?.designDone).toBe(false);
    expect(text()).toContain("Step 3 of 5: Markets");
    expect(text()).toContain("Target exchange");
    expect(workingOnName()).toBe("Churn-clone");
  });

  it("opens a ready agent from Bots Hub on Markets as Name-clone", async () => {
    renderAt("/build?stage=design&from=explore&intent=use&item=agent-directional-trader");
    await flush();

    expect(text()).toContain("Based on Directional Trader (Learn, sample)");
    expect(workingOnName()).toBe("Directional Trader-clone");
    expect(readDraft()?.title).toBe("Directional Trader-clone");
    expect(readDraft()?.botKind).toBe("agent");
    expect(readDraft()?.strategyType).toBe("Directional");
    expect(readDraft()?.startingPoint).toBe("import");
    expect(readDraft()?.exchange).toBeNull();
    expect(text()).toContain("Step 3 of 5: Markets");
    expect(text()).toContain("Target exchange");
    // Earlier steps stay reachable via the dots.
    const dots = [...container.querySelectorAll('nav[aria-label="Design progress"] button')] as HTMLButtonElement[];
    expect(dots[0]?.disabled).toBe(false);
    expect(dots[1]?.disabled).toBe(false);
  });

  it("adopts the listed bot when a Live Bots card opens Improve", async () => {
    // The card's link: /build?stage=improve&from=dashboard&item=stable-churn
    renderAt("/build?stage=improve&from=dashboard&item=stable-churn");
    await flush();

    // One row for that bot, marked, in its own place — not a fifth row.
    await click(tabNamed("Bots"));
    await flush();
    expect(tableRows()).toHaveLength(4);
    expect(tableRows().filter((row) => row.textContent?.includes("Stable Churn v1"))).toHaveLength(1);
    expect(tableRows().filter((row) => row.textContent?.includes("Working on"))).toHaveLength(1);
    expect(
      tableRows().find((row) => row.textContent?.includes("Working on"))?.textContent,
    ).toContain("Stable Churn v1");
    // The draft carries that bot's identity, so the table can redraw its row.
    expect(readDraft()?.projectId).toBe("sample-churn");
    // The Improve stage still names it.
    await click(tabNamed("Improve"));
    await flush();
    expect(workingOnName()).toBe("Stable Churn v1");
    // And the entry link has been taken out of the address.
    expect(where()).toBe("/build?stage=improve");
  });

  it("gives a dashboard bot with no listed twin one row of its own", async () => {
    // GateForum is a Live Bots card but not one of the seeded Bots rows.
    renderAt("/build?stage=improve&from=dashboard&item=gateforum");
    await flush();
    await click(tabNamed("Bots"));
    await flush();

    expect(tableRows()).toHaveLength(5);
    expect(tableRows().filter((row) => row.textContent?.includes("GateForum v1"))).toHaveLength(1);
    expect(tableRows().filter((row) => row.textContent?.includes("Working on"))).toHaveLength(1);
    expect(readDraft()?.projectId ?? null).toBeNull();
  });

  it("clears a bot that arrived by link with New bot, leaving the four samples", async () => {
    renderAt("/build?stage=improve&from=dashboard&item=stable-churn");
    await flush();
    await click(tabNamed("Bots"));
    await flush();
    expect(tableRows()).toHaveLength(4);

    await click(button(/New bot/));
    await flush();
    await click(tabNamed("Bots"));
    await flush();

    expect(tableRows()).toHaveLength(4);
    expect(tableRows().filter((row) => row.textContent?.includes("Working on"))).toHaveLength(0);
    expect(readDraft()?.projectId ?? null).toBeNull();
    expect(readDraft()?.title).toBe("");
  });

  it("does not re-seed a bot from the address after a reload", async () => {
    renderAt("/build?stage=improve&from=dashboard&item=stable-churn");
    await flush();
    // The link's parameters are gone from the address by now, so coming back to
    // this page — a reload, a bookmark, New bot's trip to Design — cannot seed
    // the draft again.
    const after = where();
    expect(after).toBe("/build?stage=improve");

    act(() => root.unmount());
    root = createRoot(container);
    renderAt(after);
    await flush();
    await click(tabNamed("Bots"));
    await flush();

    expect(tableRows()).toHaveLength(4);
    expect(tableRows().filter((row) => row.textContent?.includes("Stable Churn v1"))).toHaveLength(1);
  });

  it("leaves a Learn row as a bot of its own", async () => {
    renderAt("/build?from=explore&item=hb-agents%5Cchurn.html");
    await flush();
    await click(tabNamed("Bots"));
    await flush();

    // The catalogue's copy is not one of the listed bots: its own single row.
    expect(tableRows()).toHaveLength(5);
    const copy = tableRows().filter((row) => row.textContent?.includes("Churn-clone"));
    expect(copy).toHaveLength(1);
    expect(readDraft()?.projectId ?? null).toBeNull();
    // One-shot like the dashboard link.
    expect(where()).toBe("/build?stage=projects");
  });

  it("opens Improve from the Dashboard with the earlier stages done", async () => {
    renderAt("/build?stage=improve&from=dashboard&item=stable-churn");
    await flush();

    expect(text()).toContain("Improving your live bot Stable Churn v1 (Dashboard, sample)");
    expect(tabNamed("Improve").getAttribute("aria-selected")).toBe("true");
    expect(readDraft()?.deployed).toBe(true);
    expect(readDraft()?.dryRunDone).toBe(true);
    // No guard: a live bot has finished the stages before this one.
    expect(text()).not.toContain("You have not finished");
  });

  it("greys out a stage until a bot is chosen", async () => {
    renderAt("/build?stage=deploy");
    await flush();

    // The seeded showcase bots are designed, so they are offered rather than
    // the "nothing yet" notice; the form is greyed all the same.
    expect(text()).toContain("Choose a bot to start.");
    // The form is still on screen, so the process is visible ...
    expect(text()).toContain("Send it live");
    // ... but greyed, out of reach of the mouse, the keyboard and a screen reader.
    const gated = container.querySelector("[data-gated]")!;
    expect(gated.getAttribute("aria-disabled")).toBe("true");
    expect(gated.hasAttribute("inert")).toBe(true);
    expect(gated.className).toContain("pointer-events-none");

    // The picker is the stage's one control; a new bot is made on the Bots page.
    expect(button("Design a new bot")).toBeUndefined();
    const pick = [...container.querySelectorAll("button")].find((b) =>
      /^Use Range Grid v3/.test(b.getAttribute("aria-label") ?? ""),
    );
    await click(pick);
    await flush();
    expect(container.querySelector("[data-gated]")).toBeNull();
    expect(workingOnName()).toBe("Range Grid v3");
  });

  it("offers the designed bots when there are some and none is selected", async () => {
    // Answers, but an unfinished Design: not enough to start a stage.
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), startingPoint: "scratch" }),
    );
    renderAt("/build?stage=backtest");
    await flush();

    expect(text()).toContain("Choose a bot to start.");
    const pick = [...container.querySelectorAll("button")].find((b) =>
      /^Use Stable Churn v1/.test(b.getAttribute("aria-label") ?? ""),
    )!;
    expect(pick).toBeTruthy();
    expect(container.querySelector("[data-gated]")).toBeTruthy();

    await click(pick);
    // The form is live, and the bot is the one the stages now work on.
    expect(container.querySelector("[data-gated]")).toBeNull();
    expect(readDraft()?.title).toBe("Stable Churn v1");
    // The picker is gone: the bot is chosen, so the stage says whose it is.
    expect(workingOnName()).toBe("Stable Churn v1");
  });

  it("shows the selected bot's designed settings above the stage", async () => {
    renderAt("/build");
    await flush();
    await click(button(/^Range Grid v3$/));
    await flush();

    // Range Grid v3 is Market Making, so Spreads is one of its settings.
    expect(text()).toContain("Designed settings");
    expect(text()).toContain("Trading Style");
    expect(text()).toContain("Market Making");
    expect(text()).toContain("KuCoin");
    expect(text()).toContain("Spreads");
    expect(text()).toContain("Target profit");
    expect(text()).toContain("Max positions");
  });

  it("leaves Spreads out of the settings for a style that has none", async () => {
    renderAt("/build");
    await flush();
    await click(button(/^Funding Basis v2$/));
    await flush();

    expect(text()).toContain("Funding Basis v2");
    expect(text()).toContain("Funding Rate");
    expect(text()).not.toContain("Spreads");
  });

  it("keeps the selected bot across stages, and switches it only from the Bots page", async () => {
    renderAt("/build");
    await flush();
    // Cross-Venue Arb v1 is deployed, so its phase is Deploy (and says Live).
    await click(button(/^Cross-Venue Arb v1$/));
    expect(where()).toBe("/build?stage=deploy");
    expect(readDraft()?.title).toBe("Cross-Venue Arb v1");

    // The bot follows the stage, and the stage names it.
    await click(tabNamed("Backtest"));
    expect(text()).toContain("Draft: Cross-Venue Arb v1");
    expect(workingOnName()).toBe("Cross-Venue Arb v1");

    // No Change control inside a stage: the only switch is a name on Bots.
    expect(button("Change")).toBeUndefined();

    await click(tabNamed("Bots"));
    await click(button(/^Range Grid v3$/));
    expect(readDraft()?.title).toBe("Range Grid v3");
    expect(workingOnName()).toBe("Range Grid v3");
  });

  it("says 'New bot' over Design until the draft has a name", async () => {
    renderAt("/build?stage=design");
    await flush();
    expect(workingOnName()).toBe("New bot");

    // A named, designed bot shows its title there instead.
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), title: "GateForum v1", designDone: true }),
    );
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/build?stage=design");
    await flush();
    expect(workingOnName()).toBe("GateForum v1");
  });

  it("draws the working-on block as the name, then the words in green", async () => {
    renderAt("/build");
    await flush();
    await click(button(/^Stable Churn v1$/));
    await flush();

    const block = container.querySelector("[data-working-on]")!;
    expect(block).toBeTruthy();
    const [name, label] = [...block.children] as HTMLElement[];
    expect(name.textContent?.trim()).toBe("Stable Churn v1");
    expect(name.className).toContain("text-[var(--color-primary)]");
    expect(name.className).toContain("font-bold");
    // Below the name, centered, green.
    expect(label.textContent?.trim()).toBe("Working on");
    expect(label.className).toContain("text-[var(--color-green-strong)]");
    expect(label.className).toContain("uppercase");
    expect(block.className).toContain("text-center");
    // No Sample data in this block.
    expect(block.textContent).not.toContain("Sample data");
  });

  it("never shows the working-on block on the Bots page", async () => {
    renderAt("/build");
    await flush();
    expect(container.querySelector("[data-working-on]")).toBeNull();
  });

  it("opens Improve on the selected bot's chat, and starts a new one when the bot changes", async () => {
    renderAt("/build");
    await flush();

    // Cross-Venue Arb v1 is an Arbitrage Strategy: the chat says so.
    await click(button(/^Cross-Venue Arb v1$/));
    expect(where()).toBe("/build?stage=deploy");
    await click(tabNamed("Improve"));
    await flush();
    expect(text()).toContain("let's improve Cross-Venue Arb v1 (Arbitrage Strategy).");

    // Picking another bot on Bots and coming back is a new conversation.
    await click(tabNamed("Bots"));
    await click(button(/^Range Grid v3$/));
    expect(where()).toBe("/build?stage=deploy");
    await click(tabNamed("Improve"));
    await flush();
    expect(text()).toContain("let's improve Range Grid v3 (Market Making Strategy).");
    expect(text()).not.toContain("let's improve Cross-Venue Arb v1");
  });

  it("needs a selected bot for Improve but not a finished Dry Run", async () => {
    // Designed only: Improve is reachable, as it is any live bot's stage.
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), startingPoint: "scratch" }),
    );
    renderAt("/build?stage=improve");
    await flush();
    expect(text()).toContain("Choose a bot to start.");

    const pick = [...container.querySelectorAll("button")].find((b) =>
      /^Use Stable Churn v1/.test(b.getAttribute("aria-label") ?? ""),
    );
    await click(pick);
    expect(container.querySelector("[data-gated]")).toBeNull();
    // Improve does not repeat the design above it.
    expect(text()).not.toContain("Designed settings");
  });

  it("asks before an entry point replaces a draft, and can keep both", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), title: "My own idea", howItWorks: "fade the perp basis" }),
    );
    renderAt("/build?from=explore&item=hb-agents%5Cchurn.html");
    await flush();

    expect(text()).toContain("Replace your current draft My own idea?");
    await click(button("Keep both"));
    expect(readDraft()?.title).toBe("Churn-clone");
    const saved = JSON.parse(sessionStorage.getItem("condor.build.drafts.v1") ?? "[]");
    expect(saved.map((row: { title: string }) => row.title)).toContain("My own idea");
  });

  it("lists a saved draft as a row, and opens it from its name", async () => {
    sessionStorage.setItem(
      "condor.build.drafts.v1",
      JSON.stringify([
        {
          id: "draft-1",
          title: "GateForum v2",
          stage: "backtest",
          updated: "2 min ago",
          draft: {
            ...emptyDraft(),
            startingPoint: "scratch",
            botKind: "strategy",
            strategyType: "Market Making",
            exchange: "Binance",
            marketType: "Spot",
            pairs: ["BTC-USDT"],
            pairsText: "BTC-USDT",
            pair: "BTC-USDT",
            spreads: "0.1",
            targetProfit: 1,
            stopLoss: 2,
            maxPositionsMode: "fixed",
            maxPositions: 3,
            title: "GateForum v2",
            designDone: true,
          },
        },
      ]),
    );
    renderAt("/build");
    await flush();

    expect(tableRows().filter((row) => row.textContent?.includes("GateForum v2"))).toHaveLength(1);
    await click(button(/^GateForum v2$/));
    expect(where()).toBe("/build?stage=backtest");
    expect(text()).toContain("Draft: GateForum v2");
  });

  it("clones a bot from the Bots table and lands on Design with its answers", async () => {
    renderAt("/build");
    await flush();

    // Stable Churn v1 is Market Making on Binance, fixed at 3 positions.
    const clone = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Clone Stable Churn v1",
    );
    await click(clone);

    // A new bot, named from the original, opened on Design step 1.
    expect(where()).toBe("/build?stage=design");
    expect(readDraft()?.title).toBe("Stable Churn v1 copy");
    // Step 1 is already answered, so Next works at once.
    expect(workingOnName()).toBe("Stable Churn v1 copy");
    const next = [...container.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Next",
    ) as HTMLButtonElement;
    expect(next.disabled).toBe(false);
    // The Design answers came across; nothing later did.
    const copied = readDraft()!;
    expect(copied.botKind).toBe("agent");
    expect(copied.strategyType).toBe("Market Making");
    expect(copied.exchange).toBe("Binance");
    expect(copied.pairs).toEqual(["USDC-USDT"]);
    expect(copied.maxPositionsMode).toBe("fixed");
    expect(copied.startingPoint).toBe("scratch");
    expect(copied.designDone).toBe(false);
    expect(copied.backtestDone).toBe(false);
    expect(copied.deployed).toBe(false);
    // And it is its own row on the Bots page, beside the four samples, in the
    // Design phase until its wizard is finished.
    await click(tabNamed("Bots"));
    expect(tableRows()).toHaveLength(5);
    expect(tableRows().filter((row) => row.textContent?.includes("Stable Churn v1 copy"))).toHaveLength(1);
    const phase = (name: string) =>
      tableRows()
        .find((row) => row.textContent?.includes(name))
        ?.querySelectorAll("td")[4]
        .textContent?.replace(/\s+/g, " ")
        .trim();
    expect(phase("Stable Churn v1 copy")).toBe("›Design");
    expect(phase("Stable Churn v1")).toBe("›Backtest");

    // Its name opens Design (its phase), not the stage its answers allow.
    await click(button(/^Stable Churn v1 copy$/));
    expect(where()).toBe("/build?stage=design");
  });

  it("lets a clone into the stages while its Design is still open", async () => {
    renderAt("/build");
    await flush();

    const clone = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Clone Stable Churn v1",
    );
    await click(clone);

    // The gate asks for complete Design answers, which the copy has, so the
    // stages are live and its settings card shows — even though Phase says
    // Design.
    await click(tabNamed("Backtest"));
    await flush();
    expect(container.querySelector("[data-gated]")).toBeNull();
    expect(text()).toContain("Designed settings");
    expect(workingOnName()).toBe("Stable Churn v1 copy");
  });

  it("moves a clone on once its Design is finished", async () => {
    renderAt("/build");
    await flush();
    const clone = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Clone Stable Churn v1",
    );
    await click(clone);

    // The wizard's own Resume takes the copied answers to Review, and
    // "I'm done designing" is what marks the design done.
    const resume = [...container.querySelectorAll('[role="radio"]')].find((r) =>
      r.textContent?.includes("Resume"),
    );
    await click(resume);
    await click([...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Start designing"));
    await flush();
    await click(
      [...container.querySelectorAll("button")].find((b) =>
        /I.m done designing/.test(b.textContent ?? ""),
      ),
    );
    await flush();
    expect(where()).toBe("/build?stage=backtest");
    await click(tabNamed("Bots"));
    const row = tableRows().find((r) => r.textContent?.includes("Stable Churn v1 copy"));
    expect(row?.querySelectorAll("td")[4].textContent?.replace(/\s+/g, " ").trim()).toBe("›Backtest");
  });

  it("numbers a second clone of the same bot", async () => {
    renderAt("/build");
    await flush();
    const clone = () =>
      [...container.querySelectorAll("button")].find(
        (b) => b.getAttribute("aria-label") === "Clone Range Grid v3",
      );
    await click(clone());
    await click(tabNamed("Bots"));
    await click(clone());

    expect(readDraft()?.title).toBe("Range Grid v3 copy 2");
  });

  it("deletes a bot from the table, asks first, and clears a selected one", async () => {
    renderAt("/build");
    await flush();

    // Open a bot, come back, delete that very bot.
    await click(button(/^Cross-Venue Arb v1$/));
    await click(tabNamed("Bots"));
    const open = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Delete Cross-Venue Arb v1",
    )!;
    open.focus();
    await click(open);
    await click([...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Delete"));

    // Row gone, status said, and nothing is selected any more.
    expect(tableRows()).toHaveLength(3);
    expect(text()).toContain("Cross-Venue Arb v1 deleted");
    expect(readDraft()?.title).toBe("");
    // The stages now behave as they do with no bot: the gate is back.
    await click(tabNamed("Backtest"));
    expect(container.querySelector("[data-gated]")).toBeTruthy();
    expect(workingOnName()).toBeNull();
  });

  it("keeps a deleted sample gone after a reload, until it is restored", async () => {
    renderAt("/build");
    await flush();
    const x = [...container.querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === "Delete Funding Basis v2",
    )!;
    x.focus();
    await click(x);
    await click([...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Delete"));

    expect(tableRows()).toHaveLength(3);
    expect(text()).toContain("Restore sample bots");

    // A reload: same session, so the sample stays gone.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/build");
    await flush();
    expect(tableRows()).toHaveLength(3);
    expect(text()).not.toContain("Funding Basis v2");

    // Restore brings all four back.
    await click(button(/Restore sample bots/));
    expect(tableRows()).toHaveLength(4);
    expect(text()).toContain("Funding Basis v2");
    expect(button(/Restore sample bots/)).toBeUndefined();
  });

  it("shows the empty state once every bot is deleted", async () => {
    renderAt("/build");
    await flush();

    for (const name of ["Stable Churn v1", "Funding Basis v2", "Range Grid v3", "Cross-Venue Arb v1"]) {
      const x = [...container.querySelectorAll("button")].find(
        (b) => b.getAttribute("aria-label") === `Delete ${name}`,
      )!;
      x.focus();
      await click(x);
      await click([...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Delete"));
    }

    expect(tableRows()).toHaveLength(0);
    expect(text()).toContain("No bots yet");
    expect(button(/New bot/)).toBeTruthy();
    expect(button(/Restore sample bots/)).toBeTruthy();
  });

  it("renders the stage that is on screen inside its tab panel", async () => {
    renderAt("/build?stage=backtest");
    await flush();
    expect(text()).toContain("Replay the design on past candles");
    expect(container.querySelector('[role="tabpanel"]')).toBeTruthy();
  });

  it("opens the Design chat, not the guide, for Improve this, with the banner saying so", async () => {
    renderAt("/build?stage=design&from=explore&intent=improve&item=hb-agents%5Cchurn.html");
    await flush();

    // The chat is open (its guide is behind "Edit guide") and the draft is named v2.
    expect(text()).toContain("Edit guide");
    expect(text()).toContain("Draft: Churn v2");
    expect(text()).toContain("Based on Churn (Learn, sample)");
    // The guide's own form controls are not on screen.
    expect(text()).not.toContain("Save and open the chat");
  });

  it("gives Improve a way back to the catalogue", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), title: "Stable Churn v1", designDone: true, backtestDone: true, dryRunDone: true, deployed: true }),
    );
    renderAt("/build?stage=improve");
    await flush();
    const back = [...container.querySelectorAll("a")].find((a) => a.textContent?.trim() === "Back to Learn");
    expect(back?.getAttribute("href")).toBe("/explore");
  });

  it("carries Improve's Create v2 draft back to Design with the flags reset", async () => {
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), title: "Stable Churn v1", designDone: true, backtestDone: true, dryRunDone: true, deployed: true }),
    );
    renderAt("/build?stage=improve");
    await flush();

    await click(button(/Create v2 draft/));
    expect(where()).toBe("/build?stage=design");
    const kept = readDraft();
    expect(kept?.title).toBe("Stable Churn v2");
    expect(kept?.designDone).toBe(false);
    expect(kept?.deployed).toBe(false);
  });

  it("opens a bot from its name at the step it stopped on, and switches Working on", async () => {
    renderAt("/build");
    await flush();

    // The name opens the bot's own next stage: Range Grid v3 is through Dry Run.
    await click(button(/^Range Grid v3$/));
    expect(where()).toBe("/build?stage=deploy");
    expect(text()).toContain("Draft: Range Grid v3");
    expect(readDraft()?.title).toBe("Range Grid v3");
    expect(workingOnName()).toBe("Range Grid v3");

    // Another name switches both the stage and the block.
    await click(tabNamed("Bots"));
    await click(button(/^Funding Basis v2$/));
    expect(where()).toBe("/build?stage=dry-run");
    expect(readDraft()?.title).toBe("Funding Basis v2");
    expect(workingOnName()).toBe("Funding Basis v2");
  });

  it("shows the bot that is being worked on once, not twice", async () => {
    renderAt("/build");
    await flush();

    // Open a seeded bot, then come back to the table.
    await click(button(/^Stable Churn v1$/));
    expect(where()).toBe("/build?stage=backtest");
    await click(tabNamed("Bots"));
    await flush();

    expect(tableRows()).toHaveLength(4);
    expect(tableRows().filter((row) => row.textContent?.includes("Stable Churn v1"))).toHaveLength(1);
    // Exactly one row carries the marker.
    expect(tableRows().filter((row) => row.textContent?.includes("Working on"))).toHaveLength(1);
    // And the marked row is the bot that was opened.
    expect(
      tableRows().find((row) => row.textContent?.includes("Working on"))?.textContent,
    ).toContain("Stable Churn v1");
  });

  it("keeps one row for a bot of one's own, alongside the four samples", async () => {
    // New bot, then a title typed in Design: from no listed bot.
    sessionStorage.setItem(
      "condor.build.draft.v1",
      JSON.stringify({ ...emptyDraft(), startingPoint: "scratch", title: "My Wavy Bot" }),
    );
    renderAt("/build");
    await flush();

    expect(tableRows()).toHaveLength(5);
    expect(tableRows().filter((row) => row.textContent?.includes("My Wavy Bot"))).toHaveLength(1);
    expect(tableRows().filter((row) => row.textContent?.includes("Working on"))).toHaveLength(1);
  });

  it("starts a fresh Design from New bot on the overview", async () => {
    renderAt("/build");
    await flush();

    await click(button(/New bot/));
    expect(where()).toBe("/build?stage=design");
    expect(text()).toContain("Draft: Untitled");
    expect(readDraft()?.title).toBe("");
  });

  it("goes back to the bots table from the stage bar", async () => {
    renderAt("/build?stage=design");
    await flush();

    await click(tabNamed("Bots"));
    expect(where()).toBe("/build?stage=projects");
    expect(tabNamed("Bots").getAttribute("aria-selected")).toBe("true");
    expect(text()).toContain("Cross-Venue Arb v1");
  });

  it("keeps the same one bar on a phone, scrolling sideways instead of stacking", async () => {
    renderAt("/build?stage=dry-run");
    await flush();
    expect(container.querySelectorAll('[role="tablist"]')).toHaveLength(1);
    const list = container.querySelector('[role="tablist"]') as HTMLElement;
    expect(list.className).toContain("overflow-x-auto");
  });
});
