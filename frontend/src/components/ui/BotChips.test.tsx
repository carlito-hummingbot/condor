/**
 * The Agent/Strategy and Trading Style chips: one component, so the Dashboard's
 * Live Bots cards and Learn's Live Bots and Bots Hub cards cannot drift.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BotChips, BotKindChip, BotStyleChip } from "./BotChips";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("bot chips", () => {
  it("draws the tinted kind chip with its icon, then the neutral style chip", () => {
    act(() => {
      root.render(<BotChips kind="agent" style="Market Making" />);
    });
    const group = container.querySelector('[role="group"]') as HTMLElement;
    expect(group.getAttribute("aria-label")).toBe("Agent, Market Making");
    const kind = group.querySelector('[data-bot-chip="kind"]') as HTMLElement;
    const style = group.querySelector('[data-bot-chip="style"]') as HTMLElement;
    expect(group.firstElementChild).toBe(kind);
    expect(group.lastElementChild).toBe(style);
    expect(kind.textContent?.trim()).toBe("Agent");
    expect(kind.className).toContain("rounded-full");
    expect(kind.className).toContain("border-[var(--color-primary)]/35");
    expect(kind.querySelector("svg")).not.toBeNull();
    expect(style.textContent?.trim()).toBe("Market Making");
    expect(style.className).toContain("border-[var(--color-border)]");
    // The label is the signal, not the colour.
    expect(style.className).toContain("text-[var(--color-text-muted)]");
  });

  it("names a strategy and its style the same way", () => {
    act(() => {
      root.render(<BotChips kind="strategy" style="Cross Exchange MM" />);
    });
    const group = container.querySelector('[role="group"]') as HTMLElement;
    expect(group.getAttribute("aria-label")).toBe("Strategy, Cross Exchange MM");
    expect(group.querySelector('[data-bot-chip="kind"]')?.textContent?.trim()).toBe("Strategy");
    expect(group.querySelector('[data-bot-chip="style"]')?.textContent?.trim()).toBe("Cross Exchange MM");
  });

  it("leaves each chip usable on its own", () => {
    act(() => {
      root.render(
        <div>
          <BotKindChip kind="strategy" />
          <BotStyleChip style="LP" />
        </div>,
      );
    });
    expect(container.textContent).toContain("Strategy");
    expect(container.textContent).toContain("LP");
    expect(container.querySelector('[role="group"]')).toBeNull();
  });

  it("is the one copy: the Dashboard card and Learn both import it", () => {
    // Read the two sources as text, so the check is the import, not a render.
    const sources = import.meta.glob(["/src/pages/dashboard/BotCard.tsx", "/src/pages/Explore.tsx"], {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    const botCard = sources["/src/pages/dashboard/BotCard.tsx"];
    const explore = sources["/src/pages/Explore.tsx"];
    expect(botCard).toContain('from "@/components/ui/BotChips"');
    expect(explore).toContain('from "@/components/ui/BotChips"');
    // Neither file keeps its own copy of the chip markup any more.
    const chipMarkup = "border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10";
    expect(botCard).not.toContain(chipMarkup);
    expect(explore).not.toContain(chipMarkup);
  });
});
