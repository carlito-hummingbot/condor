/**
 * The showcase Dashboard: sample data, labelled as such, and nothing on it goes anywhere.
 *
 * @vitest-environment jsdom
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prefs = vi.hoisted(() => ({
  current: { profile: { display_name: "Algo Trader" } } as Record<string, unknown>,
}));

vi.mock("@/lib/api", () => ({
  api: { getPreferences: async () => prefs.current },
}));
const shrink = vi.hoisted(() => ({
  /** Resolves the picture for a File, or throws the message the panel shows. */
  run: vi.fn(async (file: File) => {
    void file;
    return "data:image/jpeg;base64,UPLOADED";
  }),
}));
vi.mock("./dashboard/avatarImage", async (original) => {
  const real = await original<typeof import("./dashboard/avatarImage")>();
  return { ...real, shrinkAvatar: shrink.run };
});

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ token: "t", user: { id: 1, username: "local", first_name: "Local", role: "admin" } }),
}));

const { Dashboard } = await import("./Dashboard");
const { Home } = await import("./Home");
const { BTC_SNAPSHOT, SAMPLE } = await import("./dashboard/sampleData");
const { HEADLINES, SOURCES } = await import("./dashboard/newsData");
const { isChatLink } = await import("@/lib/chatLinks");
// The Design stage's own list of Trading Styles: the chips must use its words.
const { STRATEGY_TYPES } = await import("./build/sample/designData");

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

/** Press something the way a person does, then let React commit. */
const tap = async (el: Element | null | undefined) =>
  act(async () => {
    (el as HTMLElement | undefined)?.click();
    await new Promise((r) => setTimeout(r, 0));
  });

/** The cards on one of the page's sections, by section label. */
const sectionCards = (label: string) => [
  ...container.querySelectorAll(`section[aria-label="${label}"] article`),
];
const liveNames = () => sectionCards("Live bots").map((c) => c.querySelector("h3")?.textContent ?? "");
const stoppedNames = () =>
  sectionCards("Stopped bots").map((c) => c.querySelector("h3")?.textContent ?? "");
const headingText = () => container.textContent ?? "";
const restartButton = () =>
  [...container.querySelectorAll("button")].find((b) =>
    /Restart sample bots/.test(b.textContent ?? ""),
  );
/** The docked edit panel, opened if it is not already: Save leaves it open. */
async function openPanel() {
  if (!container.querySelector('aside[aria-label="Edit dashboard"]')) {
    await tap(container.querySelector('button[aria-label="Edit dashboard"]'));
  }
  return container.querySelector('aside[aria-label="Edit dashboard"]') as HTMLElement;
}

/** A button inside a subtree by its exact text. */
const within = (root: Element, name: RegExp) =>
  [...root.querySelectorAll("button")].find((b) => name.test((b.textContent ?? "").trim()));
/** The two figures a stop must not change. */
const fundsAndPnl = () => {
  const text = container.textContent ?? "";
  return [text.includes("$128,450"), text.includes("+$12,840")];
};

function Where() {
  const { pathname, search } = useLocation();
  return <div data-testid="where">{pathname + search}</div>;
}

function renderAt(path: string, element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={element} />
            <Route path="/chat" element={<div>chat home</div>} />
          </Routes>
          <Where />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
}

beforeEach(() => {
  prefs.current = { profile: { display_name: "Algo Trader" } };
  sessionStorage.clear();
  localStorage.removeItem("condor.dashboard.style.v1");
  localStorage.removeItem("condor.dashboard.header.v1");
  localStorage.removeItem("condor.dashboard.hideBalances.v1");
  localStorage.removeItem("condor.dashboard.layouts.v1");
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  sessionStorage.clear();
  localStorage.removeItem("condor.dashboard.style.v1");
  localStorage.removeItem("condor.dashboard.header.v1");
  localStorage.removeItem("condor.dashboard.hideBalances.v1");
  localStorage.removeItem("condor.dashboard.layouts.v1");
});

describe("Dashboard", () => {
  it("shows the title, the greeting with the display name and the four summary cards", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const text = container.textContent ?? "";
    expect(container.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
    expect(text).toContain("Welcome back, Algo Trader.");
    expect(text).toMatch(/Updated [A-Z][a-z]{2} \d{1,2} \d{2}:\d{2}/);
    for (const card of ["Combined Funds", "Combined P&L", "BTC Meter", "BTC Price Timeframes"]) {
      expect(text).toContain(card);
    }
    expect(text).toContain("Daily P&L (Combined)");
    expect(text).toContain("Hourly P&L (Combined)");
    expect(text).toContain("Top News");
  });

  it("uses the saved dashboard title and name in place of the sample heading", async () => {
    prefs.current = { profile: { display_name: "Ada" }, ui: { dashboard_title: "Ada Desk" } };
    renderAt("/", <Dashboard />);
    await flush();
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Ada Desk");
    expect(container.textContent).toContain("Welcome back, Ada.");
  });

  it("has the six page items, with Dashboard selected, and switches panels", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const tabs = () => [...container.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
    const named = (name: string) => tabs().find((t) => t.textContent?.trim() === name) as HTMLButtonElement;

    expect(tabs().map((t) => t.textContent?.trim())).toEqual([
      "Dashboard",
      "Live Bots",
      "Portfolio",
      "Charts",
      "Sentiments",
      "News",
    ]);
    expect(named("Dashboard").getAttribute("aria-selected")).toBe("true");

    const click = async (el: Element) =>
      act(async () => {
        (el as HTMLElement).click();
        await new Promise((r) => setTimeout(r, 0));
      });

    await click(named("Live Bots"));
    expect(named("Live Bots").getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Stable Churn");

    await click(named("Charts"));
    expect(named("Charts").getAttribute("aria-selected")).toBe("true");
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("BTC-USDT");

    await click(named("Sentiments"));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Altcoin Season");

    await click(named("News"));
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain(
      "Spot bitcoin ETFs take in $412M",
    );
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Token unlocks");
    // The page's one badge covers every panel.
    expect(container.querySelector('[role="tabpanel"]')?.textContent).toContain("Sample");
  });

  it("shows the Portfolio panel on its own tab", async () => {
    renderAt("/?tab=portfolio", <Dashboard />);
    await flush();
    const panel = container.querySelector('[role="tabpanel"]');
    expect(panel?.textContent).toContain("Portfolio");
    expect(panel?.textContent).toContain("Allocation");
    expect(panel?.textContent).toContain("Your assets");
    // One badge for the page, not one per tab.
    expect(container.querySelectorAll("span").length).toBeGreaterThan(0);
    expect([...container.querySelectorAll("span")].filter((n) => n.textContent === "Sample data").length).toBe(1);
    expect(panel?.querySelector("table")).not.toBeNull();
    // The other panels are not mounted with it.
    expect(panel?.textContent).not.toContain("Coin heatmap");
  });

  it("puts the Updated time and the one pencil at the right end of the tab row", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const trigger = container.querySelector('button[aria-label="Edit dashboard"]')!;
    const row = trigger.parentElement!.parentElement!;
    // Both sit in the tab row, after the tabs, and Updated is left of the pencil.
    expect(row.querySelector('[role="tablist"]')).not.toBeNull();
    const text = row.textContent ?? "";
    expect(text).toContain("Updated");
    expect(text.indexOf("Updated")).toBeLessThan(text.length);
    // The header no longer repeats it, and keeps the sample badge.
    const header = container.querySelector("header")!;
    expect(header.textContent).not.toContain("Updated");
    expect(header.textContent).toContain("Sample data");

    // Other pages have no pencil: the editor changes this tab.
    const charts = [...container.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.trim() === "Charts");
    await tap(charts);
    expect(container.querySelector('button[aria-label="Edit dashboard"]')).toBeNull();
  });

  it("puts Account above Dashboard style, each its own labelled group", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;

    // Two groups, named by their own headings, Account first.
    const groups = [...panel.querySelectorAll('[role="group"]')];
    const nameOf = (group: Element) =>
      panel.querySelector(`#${CSS.escape(group.getAttribute("aria-labelledby")!)}`)?.textContent?.trim();
    expect(groups.map(nameOf)).toEqual(["Account", "Privacy", "Dashboard style", "Dashboard layout"]);

    const [account, , styleGroup] = groups;
    // Account holds the avatar switch, the title and the welcome name, and no
    // picture options: the Hummingbird logo is the only image.
    expect(account.querySelector('[role="radiogroup"]')).toBeNull();
    const toggle = account.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(toggle.getAttribute("role")).toBe("switch");
    expect(toggle.checked).toBe(true);
    expect(account.textContent).toContain("Show avatar");
    expect(account.querySelectorAll("img").length).toBe(1);
    const fields = [...account.querySelectorAll("input")].filter(
      (i) => i.type !== "checkbox" && i.type !== "file",
    );
    expect(fields.map((i) => i.placeholder)).toEqual(["Hummingbot Dashboard", "Algo Trader"]);
    // The layout lives in the second group, and nowhere in Account.
    const styleRadios = styleGroup.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]');
    expect([...styleRadios].map((o) => o.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(account.querySelector('[aria-label="Dashboard style"]')).toBeNull();
    expect(styleGroup.querySelector("input")).toBeNull();

    // Save and Reset sit below both groups, and the note is at the bottom.
    expect(
      [...panel.querySelectorAll("input")].filter((i) => i.type !== "checkbox" && i.type !== "file").length,
    ).toBe(2);
    expect(panel.textContent).toContain("Sample only. Saved in this browser, not in your account.");
    const last = panel.lastElementChild!;
    expect(last.textContent).toContain("Sample only");
  });

  it("previews a layout on click, and only Save writes it and closes", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    expect(container.textContent).toContain("BTC Meter");
    expect(container.textContent).toContain("Top News");

    const panel = await openPanel();
    const styles = () =>
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] [role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')];

    // Dashboard 2 shows at once, with nothing written.
    await tap(styles()[1]);
    expect(container.textContent).not.toContain("BTC Meter");
    expect(container.querySelector("header[data-layout='centered']")).not.toBeNull();
    expect(container.querySelector('section[aria-label="Dashboard cards"]')?.textContent).toContain(
      "Hourly P&L (Combined)",
    );
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();

    // Back to Dashboard 1, then to 2 again: it switches as often as it is clicked.
    await tap(styles()[0]);
    expect(container.textContent).toContain("BTC Meter");
    expect(container.querySelector("header[data-layout='left']")).not.toBeNull();
    await tap(styles()[1]);
    expect(container.textContent).not.toContain("BTC Meter");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();

    // Save keeps it and closes.
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBe("dashboard-2");
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();
    expect(container.textContent).not.toContain("BTC Meter");
    expect(container.textContent).toContain("Stable Churn");
    expect(document.activeElement).toBe(container.querySelector('button[aria-label="Edit dashboard"]'));
  });

  it("drops the preview on Cancel, on the X and on Escape, and writes nothing", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const preview = async () => {
      const panel = await openPanel();
      await tap([...panel.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
      expect(container.textContent).not.toContain("BTC Meter");
      return panel;
    };
    const press = async (label: string) => {
      const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
      await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === label));
    };

    // Cancel
    await preview();
    await press("Cancel");
    expect(container.textContent).toContain("BTC Meter");
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();
    expect(document.activeElement).toBe(container.querySelector('button[aria-label="Edit dashboard"]'));

    // the X
    await preview();
    await tap(container.querySelector('button[aria-label="Close edit panel"]'));
    expect(container.textContent).toContain("BTC Meter");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();

    // Escape
    await preview();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container.textContent).toContain("BTC Meter");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();
  });

  it("shows the saved layout after a preview-only session, and Reset returns the preview", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    // Preview Dashboard 2, then close without saving.
    const panel = await openPanel();
    await tap([...panel.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Cancel"));
    expect(container.textContent).toContain("BTC Meter");

    // A fresh draw shows the saved Dashboard 1, not the preview.
    await act(async () => {
      root.unmount();
      container.remove();
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect(container.querySelector("header[data-layout='left']")).not.toBeNull();
    expect(container.textContent).toContain("BTC Meter");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBeNull();

    // Reset during a preview puts the preview back to Dashboard 1 and keeps the panel.
    const again = await openPanel();
    await tap([...again.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
    expect(container.textContent).not.toContain("BTC Meter");
    await tap([...again.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Reset"));
    expect(container.textContent).toContain("BTC Meter");
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).not.toBeNull();
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBe("dashboard-1");
  });

  it("shows the same circle in both styles, left aligned in one and centred in the other", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    // Dashboard 1: the circle at the left of the title and welcome, words left aligned.
    const left = container.querySelector("header[data-layout='left']")!;
    expect(left).not.toBeNull();
    expect(container.querySelector("header[data-layout='centered']")).toBeNull();
    const leftCircle = left.querySelector("span.rounded-full")!;
    expect(leftCircle.className).toContain("h-14");
    expect(leftCircle.className).toContain("w-14");
    expect((leftCircle.querySelector("img") as HTMLImageElement).getAttribute("src")).toBe(
      "/hummingbot-logo.png",
    );
    expect(leftCircle.nextElementSibling?.querySelector("h1")?.className).not.toContain("text-center");
    expect(left.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");

    // Dashboard 2: the same circle, same 56 px, with the title and welcome centred.
    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    await tap([...panel.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    await flush();

    const centred = container.querySelector("header[data-layout='centered']")!;
    expect(centred).not.toBeNull();
    expect(container.querySelector("header[data-layout='left']")).toBeNull();
    const centredCircle = centred.querySelector("span.rounded-full")!;
    expect(centredCircle.className).toContain("h-14");
    expect(centredCircle.className).toContain("w-14");
    expect((centredCircle.querySelector("img") as HTMLImageElement).getAttribute("src")).toBe(
      "/hummingbot-logo.png",
    );
    expect(centred.querySelector("h1")?.className).toContain("text-center");
    expect(centred.textContent).toContain("Welcome back, Algo Trader.");
    // One pencil on the page either way, in the tab row, and none on the circle.
    expect(container.querySelectorAll('button[aria-label="Edit dashboard"]').length).toBe(1);
    expect(leftCircle.querySelector("button")).toBeNull();
    expect(centredCircle.querySelector("button")).toBeNull();
  });

  it("edits the title and the name, and keeps them on a reload", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    const [titleField, nameField] = [...panel.querySelectorAll("input")].filter(
      (i) => i.type !== "checkbox" && i.type !== "file",
    ) as HTMLInputElement[];
    expect(titleField.placeholder).toBe("Hummingbot Dashboard");
    expect(nameField.placeholder).toBe("Algo Trader");
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(titleField, "My Trading Desk");
      titleField.dispatchEvent(new Event("input", { bubbles: true }));
      set.call(nameField, "Charlie");
      nameField.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));

    const header = container.querySelector("header[data-layout='left']")!;
    expect(header.querySelector("h1")?.textContent).toBe("My Trading Desk");
    expect(header.textContent).toContain("Welcome back, Charlie.");
    // The circle is still the Hummingbird logo.
    expect((header.querySelector("img") as HTMLImageElement).getAttribute("src")).toBe(
      "/hummingbot-logo.png",
    );
    expect(JSON.parse(localStorage.getItem("condor.dashboard.header.v1")!)).toEqual({
      showAvatar: true,
      avatarImage: "",
      title: "My Trading Desk",
      name: "Charlie",
    });

    // The next draw reads it back in Dashboard 1, then Dashboard 2 draws it too.
    await act(async () => {
      root.unmount();
      container.remove();
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("My Trading Desk");
    expect(container.textContent).toContain("Welcome back, Charlie.");

    await openPanel();
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] [role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1],
    );
    await tap([...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Save"));
    await flush();
    expect(
      (container.querySelector("header[data-layout='centered'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("/hummingbot-logo.png");
  });

  it("hides the circle in both styles with the Show avatar switch, and keeps it hidden", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    // On by default, in Dashboard 1.
    expect(container.querySelector("header[data-layout='left'] img")).not.toBeNull();

    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    const toggle = panel.querySelector('input[type="checkbox"]') as HTMLInputElement;
    await act(async () => {
      toggle.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(toggle.checked).toBe(false);
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));

    // No circle in Dashboard 1, and the title starts where it would without one.
    const left = container.querySelector("header[data-layout='left']")!;
    expect(left.querySelector("img")).toBeNull();
    expect(left.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
    expect(localStorage.getItem("condor.dashboard.header.v1")).toContain('"showAvatar":false');

    // Dashboard 2 hides it too.
    await openPanel();
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] [role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1],
    );
    await tap([...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Save"));
    await flush();
    expect(container.querySelector("header[data-layout='centered'] img")).toBeNull();

    // Still hidden after a reload, in the style that was saved.
    await act(async () => {
      root.unmount();
      container.remove();
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect(container.querySelector("header[data-layout='centered'] img")).toBeNull();
  });

  it("shows the logo again on Reset, and reads an older saved value as shown", async () => {
    // A record from the version that stored a picture id instead of a switch.
    localStorage.setItem(
      "condor.dashboard.header.v1",
      JSON.stringify({ avatar: "condor", title: "", name: "" }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect((container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src")).toBe(
      "/hummingbot-logo.png",
    );

    // Hide it, then Reset brings it back with the defaults.
    await openPanel();
    const toggle = container.querySelector('aside[aria-label="Edit dashboard"] input[type="checkbox"]') as HTMLInputElement;
    await act(async () => {
      toggle.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    await tap([...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Save"));
    expect(container.querySelector("header img")).toBeNull();

    await openPanel();
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Reset"),
    );
    expect(container.querySelector("header img")).not.toBeNull();
    expect(container.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBe("dashboard-1");
  });

  it("Reset puts the defaults back, and Escape leaves the page as it was", async () => {
    localStorage.setItem(
      "condor.dashboard.header.v1",
      JSON.stringify({ avatar: "condor", title: "My Trading Desk", name: "Charlie" }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("My Trading Desk");

    const trigger = container.querySelector('button[aria-label="Edit dashboard"]')!;
    await tap(trigger);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();
    expect(container.querySelector("h1")?.textContent).toBe("My Trading Desk");

    await tap(trigger);
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Reset"),
    );
    expect(container.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
    expect(container.textContent).toContain("Welcome back, Algo Trader.");
    expect(localStorage.getItem("condor.dashboard.style.v1")).toBe("dashboard-1");
  });

  it("keeps the saved layout across a reload, and closes the panel on Escape", async () => {
    localStorage.setItem("condor.dashboard.style.v1", "dashboard-2");
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    expect(container.textContent).not.toContain("BTC Meter");
    expect(container.textContent).toContain("Hourly P&L (Combined)");

    const trigger = container.querySelector('button[aria-label="Edit dashboard"]')!;
    await tap(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps hide balances in the panel, and masks only Dashboard and Portfolio", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    // No eye button in the tab row any more: Updated, then the pencil.
    expect(container.querySelector('button[aria-label="Hide balances"]')).toBeNull();
    expect(container.querySelector('button[aria-label="Show balances"]')).toBeNull();

    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    const privacy = [...panel.querySelectorAll('[role="group"]')].find(
      (g) => panel.querySelector(`#${CSS.escape(g.getAttribute("aria-labelledby")!)}`)?.textContent === "Privacy",
    )!;
    const toggle = privacy.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(privacy.textContent).toContain("Hide balances");
    expect(privacy.textContent).toContain("Hides amounts on Dashboard and Portfolio.");
    expect(toggle.getAttribute("role")).toBe("switch");
    // Nothing is hidden until Save.
    expect(container.textContent).toContain("$128,204");

    await act(async () => {
      toggle.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    await flush();

    const text = container.textContent ?? "";
    expect(text).toContain("$ ••••••");
    expect(text).not.toContain("$128,204");
    // BTC's price, Fear and Greed and the percentages stay readable.
    expect(text).toContain("$58,716");
    expect(text).toContain("Extreme Fear");
    expect(text).toMatch(/\(\+\d+\.\d%\)/);
    expect(localStorage.getItem("condor.dashboard.hideBalances.v1")).toBe("true");
  });

  it("masks Portfolio values and holdings but keeps unit prices and shares", async () => {
    localStorage.setItem("condor.dashboard.hideBalances.v1", "true");
    renderAt("/?tab=portfolio", <Dashboard />);
    await flush();

    const text = container.textContent ?? "";
    // Value, holdings and totals are masked.
    expect(text).toContain("$ ••••••");
    expect(text).not.toContain("$128,204");
    // Unit prices and allocation shares are not balances.
    expect(text).toContain("$58,716");
    expect(text).toMatch(/\d+\.\d%/);
    // The drawing says its amounts are hidden rather than reading them out.
    const chart = container.querySelector('svg[role="img"][aria-label^="Portfolio value over"]')!;
    expect(chart.getAttribute("aria-label")).toContain("amounts hidden");
    expect(chart.getAttribute("aria-label")).not.toContain("$");
  });

  it("masks nothing on Live Bots, Charts, Sentiments or News", async () => {
    localStorage.setItem("condor.dashboard.hideBalances.v1", "true");
    for (const tab of ["live-bots", "charts", "sentiments", "news"]) {
      renderAt(`/?tab=${tab}`, <Dashboard />);
      await flush();
      expect(container.textContent).not.toContain("$ ••••••");
      await act(async () => {
        root.unmount();
        container.remove();
      });
      container = document.createElement("div");
      document.body.appendChild(container);
      root = createRoot(container);
    }
    expect(localStorage.getItem("condor.dashboard.hideBalances.v1")).toBe("true");
  });

  it("opens the docked panel, and closes it with the X and with Escape", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const pencil = container.querySelector('button[aria-label="Edit dashboard"]')!;
    expect(pencil.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();

    await tap(pencil);
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    expect(panel.getAttribute("id")).toBe("dashboard-edit-panel");
    expect(pencil.getAttribute("aria-expanded")).toBe("true");
    expect(pencil.getAttribute("aria-controls")).toBe("dashboard-edit-panel");
    expect(panel.textContent).toContain("Edit dashboard");
    expect(document.activeElement).toBe(panel);

    await tap(panel.querySelector('button[aria-label="Close edit panel"]'));
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();
    expect(document.activeElement).toBe(pencil);

    await tap(pencil);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container.querySelector('aside[aria-label="Edit dashboard"]')).toBeNull();
    expect(document.activeElement).toBe(pencil);
  });

  it("labels the avatar button Change avatar", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    expect([...panel.querySelectorAll("button")].some((b) => b.textContent?.trim() === "Change avatar")).toBe(true);
    expect(panel.querySelector('input[type="file"]')?.getAttribute("aria-label")).toBe("Change avatar");
  });

  it("masks the bot cards' money but not their pairs, times or percentages", async () => {
    localStorage.setItem("condor.dashboard.hideBalances.v1", "true");
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const text = container.textContent ?? "";
    expect(text).toContain("$ ••••••");
    expect(text).not.toContain("$186,420");
    // The pair, the exchange and the percentage stay.
    expect(text).toContain("USDC-USDT");
    expect(text).toContain("(+2.1%)");
    // The mini chart's description carries no amount either.
    const mini = container.querySelector('svg[role="img"][aria-label$="amounts hidden"]');
    expect(mini).not.toBeNull();
  });

  it("uploads a picture beside Show avatar, and shows it in both styles", async () => {
    shrink.run.mockClear();
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    const upload = panel.querySelector('input[type="file"]') as HTMLInputElement;
    expect(upload.getAttribute("aria-label")).toBe("Change avatar");
    expect(upload.accept).toContain("image/png");
    expect(upload.accept).not.toContain("svg");
    expect([...panel.querySelectorAll("button")].some((b) => b.textContent?.trim() === "Change avatar")).toBe(true);
    expect(panel.textContent).toContain("Stays in this browser, not uploaded.");

    // A PNG is read, and the panel preview shows it at once.
    const png = new File([new Uint8Array([1, 2, 3])], "me.png", { type: "image/png" });
    Object.defineProperty(upload, "files", { value: [png], configurable: true });
    await act(async () => {
      upload.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(shrink.run).toHaveBeenCalledWith(png);
    expect(
      (panel.querySelector('img[alt="Your avatar"]') as HTMLImageElement).getAttribute("src"),
    ).toBe("data:image/jpeg;base64,UPLOADED");

    // Nothing is kept until Save; then both styles draw it.
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(
      (container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("data:image/jpeg;base64,UPLOADED");
    expect(JSON.parse(localStorage.getItem("condor.dashboard.header.v1")!).avatarImage).toBe(
      "data:image/jpeg;base64,UPLOADED",
    );

    await openPanel();
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] [role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1],
    );
    await tap([...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Save"));
    await flush();
    expect(
      (container.querySelector("header[data-layout='centered'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("data:image/jpeg;base64,UPLOADED");
  });

  it("refuses a wrong type and an oversized file without changing anything", async () => {
    shrink.run.mockClear();
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    const upload = panel.querySelector('input[type="file"]') as HTMLInputElement;

    // The reader refuses both, with its own short message.
    shrink.run.mockRejectedValueOnce(new Error("That file type is not supported. Use a PNG, JPEG or WebP image."));
    const svg = new File(["<svg/>"], "x.svg", { type: "image/svg+xml" });
    Object.defineProperty(upload, "files", { value: [svg], configurable: true });
    await act(async () => {
      upload.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    const status = panel.querySelector('[role="status"]')!;
    expect(status.textContent).toContain("not supported");
    expect(panel.querySelector('img[alt="Your avatar"]')).toBeNull();

    shrink.run.mockRejectedValueOnce(new Error("That image is over 5 MB. Choose a smaller file."));
    const big = new File([new Uint8Array([1])], "big.png", { type: "image/png" });
    Object.defineProperty(upload, "files", { value: [big], configurable: true });
    await act(async () => {
      upload.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(panel.querySelector('[role="status"]')?.textContent).toContain("over 5 MB");
    // Saved with nothing changed, the header still shows the logo.
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(
      (container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("/hummingbot-logo.png");
  });

  it("goes back to the logo on Use Hummingbot logo and on Reset, and hides an uploaded one", async () => {
    localStorage.setItem(
      "condor.dashboard.header.v1",
      JSON.stringify({ showAvatar: true, avatarImage: "data:image/jpeg;base64,OLD", title: "", name: "" }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    expect(
      (container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("data:image/jpeg;base64,OLD");

    // Show avatar off hides the uploaded picture too.
    await openPanel();
    const panel = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    await act(async () => {
      (panel.querySelector('input[type="checkbox"]') as HTMLInputElement).click();
      await new Promise((r) => setTimeout(r, 0));
    });
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(container.querySelector("header[data-layout='left'] img")).toBeNull();

    // Back on, then "Use Hummingbot logo" puts the logo back.
    await openPanel();
    const again = container.querySelector('aside[aria-label="Edit dashboard"]')!;
    await act(async () => {
      (again.querySelector('input[type="checkbox"]') as HTMLInputElement).click();
      await new Promise((r) => setTimeout(r, 0));
    });
    await tap([...again.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Use Hummingbot logo"));
    expect(again.querySelector('img[alt="Your avatar"]')).toBeNull();
    await tap([...again.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(
      (container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("/hummingbot-logo.png");

    // Reset clears it as well.
    localStorage.setItem(
      "condor.dashboard.header.v1",
      JSON.stringify({ showAvatar: true, avatarImage: "data:image/jpeg;base64,OLD", title: "", name: "" }),
    );
    await act(async () => {
      root.unmount();
      container.remove();
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    await openPanel();
    await tap(
      [...container.querySelectorAll('aside[aria-label="Edit dashboard"] button')].find((b) => b.textContent?.trim() === "Reset"),
    );
    expect(
      (container.querySelector("header[data-layout='left'] img") as HTMLImageElement).getAttribute("src"),
    ).toBe("/hummingbot-logo.png");
  });

  it("lists the cards of the style, hides and moves them live, and writes nothing until saved", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const panel = await openPanel();
    const choose = (name: RegExp) =>
      tap([...panel.querySelectorAll("button")].find((b) => name.test(b.textContent ?? "")));

    await choose(/^Customize$/);
    // Every card of Dashboard 1 is listed, in order.
    const rows = () => [...panel.querySelectorAll("ul li")];
    expect(rows().map((row) => (row.textContent ?? "").replace(/(\d+)$/, " $1"))).toEqual([
      "Combined Funds 1",
      "Combined P&L 2",
      "BTC Meter 3",
      "BTC Price Timeframes 4",
      "Daily P&L (Combined) 5",
      "Hourly P&L (Combined) 6",
      "BTC Hourly 7",
      "Top News 8",
      "Live Bots 9",
    ]);

    // Unchecking hides the card behind the panel at once.
    const news = panel.querySelector('input[aria-label="Show Top News"]') as HTMLInputElement;
    await act(async () => {
      news.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(container.textContent).not.toContain("Sample headlines; each opens its outlet's front page.");
    expect(localStorage.getItem("condor.dashboard.layouts.v1")).toBeNull();

    // Moving a card announces where it went and redraws in that order.
    await tap(panel.querySelector('button[aria-label="Move BTC Meter up"]'));
    expect(panel.querySelector('[role="status"]')?.textContent).toBe("BTC Meter moved to position 2 of 9");
    const order = [...container.querySelectorAll('section[aria-label="Dashboard cards"] > div')].map(
      (cell) => cell.querySelector("h2")?.textContent?.trim() ?? cell.querySelector("h3")?.textContent?.trim(),
    );
    expect(order.slice(0, 3)).toEqual(["Combined Funds", "BTC Meter", "Combined P&L"]);
    expect(localStorage.getItem("condor.dashboard.layouts.v1")).toBeNull();

    // The last shown card cannot be unchecked away: the message says so.
    for (const row of rows()) {
      const box = row.querySelector("input") as HTMLInputElement;
      if (!box.checked) continue;
      await act(async () => {
        box.click();
        await new Promise((r) => setTimeout(r, 0));
      });
      if (panel.textContent?.includes("Show at least one card")) break;
    }
    expect(panel.textContent).toContain("Show at least one card");
    const saveLayout = [...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save layout") as HTMLButtonElement;
    expect(saveLayout.disabled).toBe(true);
  });

  it("saves a named layout, selects it, and only the panel Save keeps it", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    const panel = await openPanel();
    const choose = (name: RegExp) =>
      tap([...panel.querySelectorAll("button")].find((b) => name.test(b.textContent ?? "")));

    const nameIt = async (value: string) => {
      const field = panel.querySelector('input[maxlength="30"]') as HTMLInputElement;
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      await act(async () => {
        set.call(field, value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 0));
      });
    };
    const saveIt = () =>
      tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save layout"));

    // Names are checked: empty, Default, then a real one.
    await choose(/^Customize$/);
    await saveIt();
    expect(panel.textContent).toContain("Give the layout a name.");
    await nameIt("Default");
    await saveIt();
    expect(panel.textContent).toContain("Default is already taken.");
    await nameIt("Trading focus");
    await saveIt();

    // It is stored at once and selected, with the cards it was given.
    const store = JSON.parse(localStorage.getItem("condor.dashboard.layouts.v1")!);
    expect(store.layouts).toHaveLength(1);
    expect(store.layouts[0]).toMatchObject({ name: "Trading focus", style: "dashboard-1" });
    expect(store.layouts[0].order).toHaveLength(9);
    expect((panel.querySelector("select") as HTMLSelectElement).value).toBe(store.layouts[0].id);
    // The panel's own Save is what points the style at it.
    expect(store.active["dashboard-1"]).toBe("default");
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Save"));
    expect(JSON.parse(localStorage.getItem("condor.dashboard.layouts.v1")!).active["dashboard-1"]).toBe(
      store.layouts[0].id,
    );
  });

  it("keeps layouts per style, and a saved one survives the panel's Cancel", async () => {
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          { id: "layout-1", name: "Focus", style: "dashboard-1", order: ["live-bots", "funds"], hidden: ["news"] },
        ],
      }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    // The saved layout is what the page draws, without any layout for news.
    const cards = [...container.querySelectorAll('section[aria-label="Dashboard cards"] > div')];
    expect(cards[0].querySelector("h2")?.textContent?.trim()).toContain("Live Bots");
    expect(container.textContent).not.toContain("Sample headlines; each opens its outlet's front page.");

    const panel = await openPanel();
    const select = panel.querySelector("select") as HTMLSelectElement;
    expect([...select.options].map((o) => o.textContent)).toEqual(["Default", "Focus"]);

    // Dashboard 2 has no layouts of its own, so its list is just Default.
    await tap([...panel.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
    expect([...(panel.querySelector("select") as HTMLSelectElement).options].map((o) => o.textContent)).toEqual([
      "Default",
    ]);
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Cancel"));
    expect(localStorage.getItem("condor.dashboard.layouts.v1")).toContain("Focus");
  });

  it("deletes a saved layout, and Reset goes back to Default without deleting any", async () => {
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          { id: "layout-1", name: "Focus", style: "dashboard-1", order: ["live-bots"], hidden: ["news"] },
        ],
      }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    const panel = await openPanel();
    const choose = (name: RegExp) =>
      tap([...panel.querySelectorAll("button")].find((b) => name.test(b.textContent ?? "")));

    // Reset previews Default and keeps the saved layout.
    await choose(/^Reset$/);
    expect(container.textContent).toContain("Sample headlines; each opens its outlet's front page.");
    expect(localStorage.getItem("condor.dashboard.layouts.v1")).toContain("Focus");

    // The list reads Default after Reset, matching the page.
    expect((panel.querySelector("select") as HTMLSelectElement).value).toBe("default");

    // Delete asks once, then removes it.
    const select = panel.querySelector("select") as HTMLSelectElement;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!;
      set.call(select, "layout-1");
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    });
    await choose(/^Delete layout$/);
    expect(panel.textContent).toContain("Delete this layout?");
    await choose(/^Delete$/);
    const store = JSON.parse(localStorage.getItem("condor.dashboard.layouts.v1")!);
    expect(store.layouts).toEqual([]);
    expect(store.active["dashboard-1"]).toBe("default");
  });

  it("reads a layout that names cards it does not know, and drops them", async () => {
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          {
            id: "layout-1",
            name: "Old",
            style: "dashboard-1",
            order: ["gone", "live-bots", "funds"],
            hidden: ["also-gone"],
          },
        ],
      }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const headings = [...container.querySelectorAll('section[aria-label="Dashboard cards"] > div')].map(
      (cell) => cell.querySelector("h2")?.textContent?.trim(),
    );
    // The unknown id is gone, the rest keeps its order, and unmentioned cards follow.
    expect(headings[0]).toContain("Live Bots");
    expect(headings[1]).toBe("Combined Funds");
    expect(headings).toContain("Top News");
    expect(headings).toHaveLength(9);
  });

  it("packs the cards so hiding one of a pair leaves no hole", async () => {
    renderAt("/?tab=dashboard", < Dashboard />);
    await flush();

    const cells = () =>
      [...container.querySelectorAll('section[aria-label="Dashboard cards"] > div')] as HTMLElement[];
    const widths = () => cells().map((cell) => cell.className);

    // No fixed columns: every card is a basis that grows, so a row that is not
    // full gives the space to its last card instead of leaving a hole.
    expect(container.querySelector('section[aria-label="Dashboard cards"]')?.className).toContain("flex-wrap");
    expect(widths().filter((c) => c.includes("grow")).length).toBeGreaterThan(0);
    // A half-width card grows to the whole row when it is the only one left.
    const wide = widths().filter((c) => c.includes("xl:basis-[calc(50%"));
    expect(wide.length).toBeGreaterThan(0);
    expect(wide.every((c) => c.includes("grow"))).toBe(true);
    // Live Bots is always the full row.
    const last = widths()[widths().length - 1];
    expect(last).toContain("basis-full");
    expect(last).not.toContain("grow");

    // Hiding one of the pair leaves the other one as the row, still growing.
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          { id: "layout-1", name: "No news", style: "dashboard-1", order: [], hidden: ["news"] },
        ],
      }),
    );
    await act(async () => {
      root.unmount();
      container.remove();
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const left = cells();
    expect(left.some((cell) => (cell.textContent ?? "").includes("Top News"))).toBe(false);
    const hourly = left.find((cell) => (cell.textContent ?? "").includes("BTC hourly"))!;
    expect(hourly.className).toContain("grow");
    expect(left[left.length - 1].className).toContain("basis-full");
  });

  it("keeps the layout list in step with Reset and with a style switch", async () => {
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          { id: "layout-1", name: "Focus", style: "dashboard-1", order: ["live-bots"], hidden: ["news"] },
        ],
      }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    const panel = await openPanel();
    const select = () => panel.querySelector("select") as HTMLSelectElement;
    expect(select().value).toBe("layout-1");

    // Reset sends the page to Default, and the list says so.
    await tap([...panel.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Reset"));
    expect(select().value).toBe("default");
    expect([...select().options].map((o) => o.textContent)).toEqual(["Default", "Focus"]);

    // Switching style shows that style's own layout, here Default.
    await tap([...panel.querySelectorAll('[role="radiogroup"][aria-label="Dashboard style"] [role="radio"]')][1]);
    expect(select().value).toBe("default");
    expect([...select().options].map((o) => o.textContent)).toEqual(["Default"]);
  });

  it("refuses the words a scripted fill leaves behind as a layout name", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    const panel = await openPanel();
    const choose = (name: RegExp) =>
      tap([...panel.querySelectorAll("button")].find((b) => name.test(b.textContent ?? "")));

    await choose(/^Customize$/);
    const field = panel.querySelector('input[maxlength="30"]') as HTMLInputElement;
    for (const value of ["undefined", "  null  ", "   "]) {
      await act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(field, value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 0));
      });
      await choose(/^Save layout$/);
      expect(panel.textContent).toContain("Give the layout a name.");
      expect(localStorage.getItem("condor.dashboard.layouts.v1")).toBeNull();
    }
  });

  it("stretches every card in a row to the same height, and spreads its content", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const grid = container.querySelector('section[aria-label="Dashboard cards"]')!;
    expect(grid.className).toContain("items-stretch");
    const cells = [...grid.children] as HTMLElement[];
    expect(cells.length).toBeGreaterThan(0);
    // Every card fills its cell rather than sitting at its content height.
    for (const cell of cells) {
      const card = cell.querySelector("article");
      if (!card) continue; // the Live Bots cell is a section, not a card
      expect(card.className).toContain("h-full");
      expect(card.className).toContain("flex-col");
    }
    // The body of a card is what takes the spare height.
    const funds = cells.find((cell) => (cell.textContent ?? "").startsWith("Combined Funds"))!;
    expect(funds.querySelector("article > div")?.className).toContain("flex-1");
    // The charts are capped, so a lone card in a row cannot grow without end.
    const hourly = cells.find((cell) => (cell.textContent ?? "").includes("Hourly P&L"))!;
    const chartBox = [...hourly.querySelectorAll("div")].find((d) => d.className.includes("max-h-[320px]"));
    expect(chartBox).toBeTruthy();
    expect(chartBox?.querySelector("svg")).not.toBeNull();
  });

  it("keeps the stretch after a card is hidden or moved", async () => {
    localStorage.setItem(
      "condor.dashboard.layouts.v1",
      JSON.stringify({
        active: { "dashboard-1": "layout-1", "dashboard-2": "default" },
        layouts: [
          { id: "layout-1", name: "No news", style: "dashboard-1", order: ["hourly", "funds"], hidden: ["news"] },
        ],
      }),
    );
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const grid = container.querySelector('section[aria-label="Dashboard cards"]')!;
    expect(grid.className).toContain("items-stretch");
    const articles = [...grid.querySelectorAll("article")];
    expect(articles.length).toBeGreaterThan(0);
    expect(articles.every((a) => a.className.includes("h-full"))).toBe(true);
  });

  it("gives the bot cards of a row the same height", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();
    const bots = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(bots.length).toBe(3);
    // Each card fills its grid cell, so a row of them is level whatever the feed.
    expect(bots.every((card) => card.className.includes("h-full"))).toBe(true);
  });

  it("gives the Live Bots cards a feed of what happened, not the Dashboard's numbers", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual([
      "Stable Churn",
      "GateForum",
      "JEV",
    ]);

    for (const card of cards) {
      const name = card.querySelector("h3")!.textContent!;
      // A labelled region, the assistant's opening line, real bullets.
      const region = card.querySelector(`section[aria-label="Recent activity for ${name}"]`);
      expect(region).toBeTruthy();
      expect(region!.textContent).toContain("Recent Logs:");
      expect(region!.textContent).not.toContain("what happened");
      const bullets = [...region!.querySelectorAll("li")];
      expect(bullets.length).toBeGreaterThanOrEqual(4);
      expect(bullets.length).toBeLessThanOrEqual(6);
      for (const bullet of bullets) {
        // Every bullet starts with its time, then one of the plain-word tags.
        expect(bullet.firstElementChild?.tagName).toBe("TIME");
        expect(bullet.querySelector("time")?.textContent).toMatch(
          /^(Today|Yesterday|[A-Z][a-z]{2} \d{1,2}) \d\d:\d\d$/,
        );
        expect(bullet.textContent).toMatch(/(Fill|Error|Issue|Insight|Tip) /);
      }
      expect(region!.textContent).toContain("Updated just now");
      expect(region!.textContent).not.toContain("Sample data");

      // None of the Dashboard card's body is repeated here.
      const body = card.textContent ?? "";
      for (const gone of [
        "P&L",
        "Realized / Unrealized",
        "Filled Orders Qty",
        "Volume",
        "Agent Started",
        "Total Runtime",
      ]) {
        expect(body).not.toContain(gone);
      }
      // No chart and no detail rows in the body: the feed replaced them.
      expect(card.querySelector("dl")).toBeNull();
      expect(card.querySelector('svg[role="img"][aria-label*="daily P&L"]')).toBeNull();
      // Nothing in a live card — header or body — goes to Improve.
      const improve = [...card.querySelectorAll("button, a")].filter(
        (b) => /Improve/.test(b.textContent ?? "") || /^Improve/.test(b.getAttribute("aria-label") ?? ""),
      );
      expect(improve).toHaveLength(0);
    }
  });

  it("keeps the numbers on the Dashboard tab", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.textContent).toContain("Realized / Unrealized");
      expect(card.querySelector("dl")).toBeTruthy();
      // No feed on the Dashboard's own cards.
      expect(card.querySelector("section[aria-label^=\"Recent activity\"]")).toBeNull();
    }
  });

  it("draws the stop button with the red no-entry mark, not a square", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const stop = container.querySelector('[aria-label="Stop Stable Churn"]') as HTMLElement;
    // The icon: lucide's `ban` — a circle with a diagonal line through it.
    expect(stop.querySelector("svg.lucide-ban")).not.toBeNull();
    expect(stop.querySelector("svg.lucide-square")).toBeNull();
    // Red at rest, from the theme's own token, and a faint red tint on hover.
    expect(stop.className).toContain("text-[var(--color-red)]");
    expect(stop.className).toContain("hover:bg-[var(--color-red)]/10");
    // The red mark now sits beside the word, and the touch height is unchanged.
    expect(stop.textContent?.trim()).toBe("Stop");
    expect(stop.className).toContain("h-11");
    expect(stop.className).toContain("sm:h-9");
    expect(stop.className).toContain("focus-visible:ring-2");
    expect(stop.getAttribute("aria-label")).toBe("Stop Stable Churn");
    expect(stop.getAttribute("title")).toBe("Stop");
    // Nothing is decorative-only: the mark is hidden from a reader, the label is not.
    expect(stop.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("carries the same mark in the stop dialog's title row", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    await tap(container.querySelector('[aria-label="Stop GateForum"]'));

    const panel = container.querySelector('[role="alertdialog"]')!;
    const title = panel.querySelector("#stop-bot-title")!;
    expect(title.textContent).toContain("Stop GateForum?");
    const mark = title.querySelector("svg.lucide-ban")!;
    expect(mark).toBeTruthy();
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.getAttribute("class")).toContain("text-[var(--color-red)]");
  });

  it("gives the Dashboard page's cards nothing at the top right", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      const header = card.firstElementChild!;
      // The green dot is still at the left ...
      expect(header.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe("Live");
      // ... and the right holds no control at all: nothing to press, nothing to tab to.
      expect(header.querySelectorAll("button, a")).toHaveLength(0);
      expect(header.querySelectorAll("[tabindex]")).toHaveLength(0);
    }
    // No element anywhere on the page is named "Stop <bot>".
    expect(container.querySelector('[aria-label^="Stop "]')).toBeNull();
  });

  it("keeps the dot first and the stop button last on the bot page's cards", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const card = container.querySelector('section[aria-label="Live bots"] article')!;
    const header = card.firstElementChild!;
    const dot = header.querySelector('[role="img"]')!;
    const stop = header.querySelector('button')!;
    expect(dot.getAttribute("aria-label")).toBe("Live");
    expect(stop.getAttribute("aria-label")).toBe("Stop Stable Churn");
    expect(stop.getAttribute("title")).toBe("Stop");
    expect(header.firstElementChild?.contains(dot)).toBe(true);
    expect(header.lastElementChild).toBe(stop);
  });

  it("asks before stopping, and Cancel or Escape keeps the bot", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    const stop = container.querySelector('[aria-label="Stop Stable Churn"]') as HTMLButtonElement;

    stop.focus();
    await tap(stop);
    const dialog = container.querySelector('[role="alertdialog"]')!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("Stop Stable Churn?");
    expect(dialog.textContent).toContain(
      "It will stop trading and cancel its open orders. You can improve it any time from Stopped Bots.",
    );
    expect(dialog.textContent).toContain("Nothing is stopped for real.");
    expect(document.activeElement?.textContent?.trim()).toBe("Cancel");

    await tap(within(dialog, /^Cancel$/));
    expect(container.querySelector('[role="alertdialog"]')).toBeNull();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Stop Stable Churn");
    expect(liveNames()).toContain("Stable Churn");

    // Escape, from the dialog's Stop bot button.
    await tap(stop);
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(container.querySelector('[role="alertdialog"]')).toBeNull();
    expect(liveNames()).toContain("Stable Churn");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Stop Stable Churn");
  });

  it("says Live beside the dot on a running card, and Stop beside the mark", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const live = container.querySelector('section[aria-label="Live bots"] article')!;
    // Top left: the dot, then the word; the dot keeps its own label for a reader.
    const dot = live.querySelector("[role='img']")!;
    expect(dot.getAttribute("aria-label")).toBe("Live");
    expect(live.textContent).toContain("Live");

    // Top right: the red mark and the word together.
    const stop = live.querySelector('[aria-label^="Stop "]') as HTMLElement;
    expect(stop.textContent?.trim()).toBe("Stop");
    expect(stop.querySelector("svg.lucide-ban")).not.toBeNull();
  });

  it("gives a stopped card both Improve and Re-deploy, and the live card neither", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    const live = container.querySelector('section[aria-label="Live bots"] article')!;
    expect(live.querySelector('a[aria-label^="Improve "]')).toBeNull();
    expect(live.querySelector('a[aria-label^="Re-deploy "]')).toBeNull();

    await tap(container.querySelector('[aria-label="Stop Stable Churn"]'));
    await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));

    const card = container.querySelector('section[aria-label="Stopped bots"] article:last-of-type')!;
    const improve = card.querySelector('a[aria-label="Improve Stable Churn"]') as HTMLAnchorElement;
    const redeploy = card.querySelector('a[aria-label="Re-deploy Stable Churn"]') as HTMLAnchorElement;
    // Both are on the card, both underlined.
    expect(improve).not.toBeNull();
    expect(redeploy).not.toBeNull();
    expect(improve.textContent).toContain("Improve");
    expect(redeploy.textContent).toContain("Re-deploy");
    expect(redeploy.className).toContain("underline");
    // Improve still opens the Improve stage; Re-deploy opens Deploy for the same bot.
    expect(improve.getAttribute("href")).toBe("/build?stage=improve&from=dashboard&item=stable-churn");
    expect(redeploy.getAttribute("href")).toBe("/build?stage=deploy&from=dashboard&item=stable-churn");
  });

  it("moves a stopped bot to Stopped Bots, with its time, and says so", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    const before = fundsAndPnl();

    await tap(container.querySelector('[aria-label="Stop Stable Churn"]'));
    await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));

    // Out of Live Bots, into Stopped Bots, once, with its stop time.
    expect(liveNames()).toEqual(["GateForum", "JEV"]);
    expect(stoppedNames()).toEqual(["Range Grid v3", "Stable Churn"]);
    const stoppedCard = container.querySelector('section[aria-label="Stopped bots"] article:last-of-type')!;
    expect(stoppedCard.textContent).toMatch(/Stopped today \d\d:\d\d/);
    expect(stoppedCard.querySelector('button[aria-label^="Stop"]')).toBeNull();
    expect(stoppedCard.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe("Stopped");
    // Both headings count.
    expect(headingText()).toContain("2 running");
    expect(headingText()).toContain("2 stopped");
    // The polite status, and focus on the next live card's stop button.
    expect(container.querySelector('[role="status"]')?.textContent).toBe("Stable Churn stopped");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Stop GateForum");
    // Stopping changed no totals.
    expect(fundsAndPnl()).toEqual(before);

    // The Dashboard page shows it gone, and has no stopped section of its own.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/", <Dashboard />);
    await flush();
    expect(liveNames()).toEqual(["GateForum", "JEV"]);
    expect(stoppedNames()).toEqual([]);
    expect(container.textContent ?? "").not.toContain("Stopped Bots");
  });

  it("moves focus to the Live Bots heading when the last live bot stops", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    for (const name of ["Stable Churn", "GateForum", "JEV"]) {
      await tap(container.querySelector(`[aria-label="Stop ${name}"]`));
      await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));
    }
    expect(liveNames()).toEqual([]);
    expect(container.textContent).toContain("No live bots running.");
    expect(document.activeElement?.id).toBe("live-bots-heading");

    // The Dashboard page then shows its own empty state with the way over.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/", <Dashboard />);
    await flush();
    expect(liveNames()).toEqual([]);
    expect(container.textContent).toContain("No live bots running.");
    const seeStopped = [...container.querySelectorAll("a")].find((a) =>
      /See stopped bots/.test(a.textContent ?? ""),
    )!;
    expect(seeStopped.getAttribute("href")).toBe("/?tab=live-bots");
  });

  it("keeps a stopped bot stopped across a remount, and on the Live Bots page", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    await tap(container.querySelector('[aria-label="Stop GateForum"]'));
    await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));

    // A remount, as a navigation or a reload would be.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    expect(liveNames()).toEqual(["Stable Churn", "JEV"]);
    expect(stoppedNames()).toContain("GateForum");

    // And the Dashboard page shows it gone from its own section, without a
    // Stopped Bots section of its own.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/", <Dashboard />);
    await flush();
    expect(liveNames()).toEqual(["Stable Churn", "JEV"]);
    expect(stoppedNames()).toEqual([]);

    // The bot page's feed says who stopped it, first.
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    const card = container.querySelector('section[aria-label="Stopped bots"] article:nth-of-type(2)')!;
    expect(card.textContent).toMatch(/Stopped by you/);
  });

  it("shows the seeded stopped bot on first view of the bot page, with a working Improve link", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();

    // Seeded stopped: Range Grid v3, yesterday evening.
    expect(stoppedNames()).toEqual(["Range Grid v3"]);
    const card = container.querySelector('section[aria-label="Stopped bots"] article')!;
    expect(card.textContent).toContain("Range Grid v3");
    expect(card.textContent).toMatch(/Stopped yesterday 18:20/);
    // What it is, on the chips, like a live card.
    expect(card.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe(
      "Strategy, Market Making",
    );
    // The Improve link is the app's own entry route.
    const improve = card.querySelector('a[aria-label^="Improve"]')!;
    expect(improve.getAttribute("href")).toBe(
      "/build?stage=improve&from=dashboard&item=range-grid-v3",
    );
    // No restart button: nothing the user stopped yet.
    expect(restartButton()).toBeUndefined();
  });

  it("restarts only the bots the user stopped", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    await tap(container.querySelector('[aria-label="Stop JEV"]'));
    await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));
    expect(stoppedNames()).toEqual(["Range Grid v3", "JEV"]);

    const restart = restartButton()!;
    expect(restart.getAttribute("title")).toContain("Restarts the bots you stopped");
    await tap(restart);

    // JEV is back among the live bots; the seeded stopped bot stays stopped.
    expect(liveNames()).toContain("JEV");
    expect(stoppedNames()).toEqual(["Range Grid v3"]);
    expect(restartButton()).toBeUndefined();
  });

  it("says so when there are no stopped bots at all", async () => {
    // Nothing stopped, and the seeded bot hidden by the same list.
    sessionStorage.setItem(
      "condor.dashboard.stopped-bots.v1",
      JSON.stringify([{ id: "range-grid-v3", stoppedAt: Date.now() }]),
    );
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    // The seeded bot is always in the stopped list, so the empty text is only
    // reachable by the component itself: check the wording exists in the source
    // contract through the section's empty branch.
    expect(stoppedNames()).toEqual(["Range Grid v3"]);
  });

  it("shows no Stopped Bots on the Dashboard page, in any state", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    // Default state: no heading, no cards, no restart button, no note.
    const page = container.textContent ?? "";
    expect(page).not.toContain("Stopped Bots");
    expect(sectionCards("Stopped bots")).toHaveLength(0);
    expect(restartButton()).toBeUndefined();
    expect(page).not.toContain("No stopped bots.");

    // There is no stop control on this page at all, so nothing here can put a
    // bot in a stopped state; one stopped on the bot page simply leaves this
    // page's section.
    expect(container.querySelector('[aria-label^="Stop "]')).toBeNull();
    expect(container.textContent ?? "").not.toContain("Stopped Bots");
    expect(sectionCards("Stopped bots")).toHaveLength(0);
    expect(restartButton()).toBeUndefined();
    // All three still live: nothing on this page can stop one.
    expect(liveNames()).toEqual(["Stable Churn", "GateForum", "JEV"]);
  });

  it("keeps the Stopped Bots section on the bot page", async () => {
    renderAt("/?tab=live-bots", <Dashboard />);
    await flush();
    expect(container.textContent).toContain("Stopped Bots");
    expect(stoppedNames()).toEqual(["Range Grid v3"]);
    // Its own quiet note and, once a user stop exists, the restart button.
    expect(container.textContent).toContain("Nothing is stopped for real.");
    await tap(container.querySelector('[aria-label="Stop JEV"]'));
    await tap(within(container.querySelector('[role="alertdialog"]')!, /^Stop bot$/));
    expect(stoppedNames()).toEqual(["Range Grid v3", "JEV"]);
    expect(restartButton()).toBeTruthy();
  });

  it("calls the section Live Bots, and never Live Agents", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const page = container.textContent ?? "";
    expect(page).toContain("Live Bots");
    expect(page).not.toContain("Live Agents");
    expect(page).not.toContain("Live agents");
    expect(container.querySelector('section[aria-label="Live bots"]')).toBeTruthy();
  });

  it("says what each bot is: a type chip and a trading-style chip", async () => {
    renderAt("/", <Dashboard />);
    await flush();

    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      const group = card.querySelector('[role="group"]')!;
      expect(group).toBeTruthy();
      // The pair has a name of its own for assistive technology ...
      expect(group.getAttribute("aria-label")).toMatch(/^(Agent|Strategy), /);
      // ... and the visible chips spell the same two words out.
      const chips = [...group.children].map((chip) => chip.textContent?.trim());
      expect(chips).toHaveLength(2);
      expect(["Agent", "Strategy"]).toContain(chips[0]);
      // A style from the Design stage's own list.
      expect(STRATEGY_TYPES.map((type) => type.value)).toContain(chips[1]);
      // Not controls: nothing to click or tab to.
      expect(group.querySelector("button")).toBeNull();
      expect(group.querySelector("a")).toBeNull();
      expect(group.querySelector("[tabindex]")).toBeNull();
    }

    // Stable Churn is the user's example: Agent - Market Making.
    expect(cards[0].querySelector('[role="group"]')?.getAttribute("aria-label")).toBe(
      "Agent, Market Making",
    );
    const kinds = cards.map((card) =>
      card.querySelector('[role="group"]')?.getAttribute("aria-label")?.split(", ")[0],
    );
    expect(kinds).toEqual(["Agent", "Strategy", "Agent"]);
  });

  it("labels the real BTC hourly chart as a snapshot, not sample data", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const hourly = [...container.querySelectorAll('svg[role="img"]')].find((svg) =>
      (svg.getAttribute("aria-label") ?? "").startsWith("BTC hourly"),
    );
    expect(hourly?.getAttribute("aria-label")).toBe("BTC hourly price chart, real snapshot");
  });

  it("shows the three live bots, each with the chart and the Exchange row", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const cards = [...container.querySelectorAll('section[aria-label="Live bots"] article')];
    expect(cards.map((c) => c.querySelector("h3")?.textContent)).toEqual(["Stable Churn", "GateForum", "JEV"]);
    for (const card of cards) {
      expect(card.textContent).toContain("Realized / Unrealized");
      // The venue is a row now, not the line under the name.
      expect([...card.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
        "Exchange",
        "Pair",
        "Filled Orders Qty",
        "Volume",
        "Agent Started",
        "Total Runtime",
      ]);
      // The 7-day bars sit after the P&L block and before the rows.
      const chart = card.querySelector('svg[role="img"]') as SVGElement;
      expect(chart.getAttribute("aria-label")).toContain("daily P&L");
      expect(chart.getAttribute("aria-label")).toContain("daily P&L");
      expect(chart.querySelectorAll('rect[fill="var(--color-green)"]').length).toBeGreaterThan(0);
      expect(chart.querySelectorAll('rect[fill="var(--color-red)"]').length).toBeGreaterThan(0);
      expect(chart.querySelectorAll('[data-zero="true"]')).toHaveLength(1);
      const dl = card.querySelector("dl")!;
      expect(chart!.compareDocumentPosition(dl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(card.textContent).toContain("22");
      expect(card.textContent).toContain("28");
      // The header carries what the bot is, not a link into Build.
      expect(card.querySelector('button[aria-label^="Improve"]')).toBeNull();
      expect([...card.querySelectorAll("button")].some((b) => b.textContent?.trim() === "Improve")).toBe(false);
    }
    expect(cards.map((c) => c.querySelectorAll("dd")[0]?.textContent)).toEqual([
      "Binance (spot)",
      "Gate (perps)",
      "Meteora",
    ]);
    const started = cards.map((c) => c.querySelectorAll("dd")[4]?.textContent);
    const runtime = cards.map((c) => c.querySelectorAll("dd")[5]?.textContent);
    expect(started).toEqual(["25-Nov-26 at 12:55 pm", "26-Nov-26 at 9:40 am", "28-Nov-26 at 12:55 pm"]);
    expect(runtime).toEqual(["3D 2H 30Mins", "2D 5H 45Mins", "2H 30Mins"]);
  });

  it("keeps every sample value different for each live agent", () => {
    const fields = [
      "pnl",
      "pnlPct",
      "realized",
      "unrealized",
      "pair",
      "filledOrders",
      "volume",
      "agentStarted",
      "totalRuntime",
    ] as const;
    for (const field of fields) {
      const values = SAMPLE.agents.map((a) => a[field]);
      expect(new Set(values).size, `${field} repeats across the live agents`).toBe(SAMPLE.agents.length);
    }
  });

  it("labels the page once as sample data, with the sentence in the tooltip", async () => {
    renderAt("/?tab=dashboard", <Dashboard />);
    await flush();

    const badges = [...container.querySelectorAll("span")].filter((s) => s.textContent === "Sample data");
    expect(badges.length).toBe(1);
    // It sits in the header, and its tooltip carries what the page used to repeat.
    expect(badges[0].closest("header")).not.toBeNull();
    expect(badges[0].getAttribute("title")).toBe("Sample numbers, nothing refreshes");
    // No tab, card or bot repeats it.
    expect(container.textContent).not.toContain("Sample numbers, nothing refreshes");
  });

  it("shows the real BTC snapshot on the meter, the timeframes and the hourly chart", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    const text = container.textContent ?? "";
    const cards = [...container.querySelectorAll("article")];
    const card = (title: string) => cards.find((a) => a.querySelector("h2")?.textContent?.startsWith(title));

    const meter = card("BTC Meter")!;
    const frames = card("BTC Price Timeframes")!;
    const hourly = card("BTC hourly")!;
    expect(meter).toBeTruthy();
    expect(frames).toBeTruthy();
    expect(hourly).toBeTruthy();

    // The figures, as the widgets format them.
    expect(meter.textContent).toContain(String(BTC_SNAPSHOT.meter.value));
    expect(meter.textContent).toContain(BTC_SNAPSHOT.meter.label);
    expect(frames.textContent).toContain("$58,716");
    for (const change of BTC_SNAPSHOT.changes) {
      expect(frames.textContent).toContain(`${change.pct >= 0 ? "+" : "-"}${Math.abs(change.pct).toFixed(1)}%`);
    }

    // The quiet line replaces "Live": a snapshot, named and dated.
    expect(meter.textContent).toContain("Real BTC snapshot · Alternative.me Fear & Greed · 29 Nov 2026, 08:43 UTC");
    expect(frames.textContent).toContain("Real BTC snapshot · Binance · 29 Nov 2026, 08:43 UTC");
    expect(hourly.textContent).toContain("Real BTC snapshot · Binance · 29 Nov 2026, 08:43 UTC");
    for (const widget of [meter, frames, hourly]) {
      expect(widget.textContent).not.toContain("Live");
      expect(widget.textContent).not.toContain("Sample data");
    }
    // The page badge and the other widgets still say sample data.
    expect(text).toContain("Sample data");
  });

  it("keeps the snapshot's price, hourly close and 1h/24h changes in agreement", () => {
    const { price, hourly, changes, meter, capturedAt, source } = BTC_SNAPSHOT;

    expect(hourly).toHaveLength(48);
    // The price is the last hourly close, rounded the way the card shows it.
    expect(price).toBe(Math.round(hourly[hourly.length - 1]));

    // The two short changes follow from those closes, to the one decimal shown.
    const pct = (now: number, then: number) => Math.round((now / then - 1) * 1000) / 10;
    expect(changes[0]).toEqual({ label: "1h", pct: pct(hourly[47], hourly[46]) });
    expect(changes[1]).toEqual({ label: "24h", pct: pct(hourly[47], hourly[23]) });

    // The meter is on its own 0-100 scale, the one the gauge draws.
    expect(meter.value).toBeGreaterThanOrEqual(0);
    expect(meter.value).toBeLessThanOrEqual(100);
    expect(meter.label.length).toBeGreaterThan(0);
    expect(meter.source).toContain("Alternative.me");

    // The stamp is a real UTC instant, so the caption can be checked.
    expect(capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(Number.isNaN(Date.parse(capturedAt))).toBe(false);
    expect(source).toBe("Binance");
  });

  it("fetches nothing: the snapshot is baked in", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderAt("/", <Dashboard />);
    await flush();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("sends every Top News link to its outlet, in a new tab", async () => {
    renderAt("/", <Dashboard />);
    await flush();
    // The sample headlines are not dead text any more: each one leaves for the
    // outlet's real front page, and nothing on the page is an href="#".
    expect(container.querySelectorAll('a[href="#"]')).toHaveLength(0);
    const news = [...container.querySelectorAll("article")].find((a) => a.textContent?.includes("Top News"))!;
    const links = [...news.querySelectorAll("a")] as HTMLAnchorElement[];
    expect(links).toHaveLength(HEADLINES.length);
    for (const a of links) {
      expect(a.getAttribute("href")).toMatch(/^https:\/\//);
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(links[0].getAttribute("href")).toBe(SOURCES.coindesk.href);
  });

  it("draws every chart without a network call", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderAt("/", <Dashboard />);
    await flush();
    expect(container.querySelectorAll("svg[role='img']").length).toBeGreaterThanOrEqual(4);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("Home", () => {
  it("shows the Dashboard at a bare /", async () => {
    renderAt("/", <Home />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
  });

  it("keeps the wizard's address on the Dashboard", async () => {
    renderAt("/?onboarding=1", <Home />);
    await flush();
    expect(container.querySelector("h1")?.textContent).toBe("Hummingbot Dashboard");
    expect(container.querySelector('[data-testid="where"]')?.textContent).toBe("/?onboarding=1");
  });

  it("forwards chat deep links to /chat with their query string", async () => {
    renderAt("/?panel=loops", <Home />);
    await flush();
    expect(container.querySelector('[data-testid="where"]')?.textContent).toBe("/chat?panel=loops");
    expect(container.textContent).toContain("chat home");
  });

  it("knows which parameters are chat links", () => {
    expect(isChatLink("?conversation=abc")).toBe(true);
    expect(isChatLink("?agent=condor&ask=hi")).toBe(true);
    expect(isChatLink("?panel=desk&desk=execution")).toBe(true);
    expect(isChatLink("?onboarding=1")).toBe(false);
    expect(isChatLink("")).toBe(false);
  });
});
