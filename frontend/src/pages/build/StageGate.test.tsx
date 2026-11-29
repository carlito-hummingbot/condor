/**
 * The gate around the four bot stages: its three states, and that the form
 * underneath is reachable only in the last one.
 *
 * The showcase always has its seeded bots, so the first state — nothing
 * designed anywhere — is only reachable through the component, which is what
 * this file does; a real user with no bots sees it.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDraft } from "./draftStore";
import { projectList, type Project } from "./projectModel";
import { StageGate } from "./StageGate";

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

const FORM = <p>the stage&apos;s own form</p>;

function draw({
  draft = emptyDraft(),
  rows,
  current = null,
  config = true,
}: {
  draft?: ReturnType<typeof emptyDraft>;
  rows: Project[];
  current?: Project | null;
  config?: boolean;
}) {
  const onPick = vi.fn();
  const onDesign = vi.fn();
  act(() => {
    root.render(
      <StageGate draft={draft} rows={rows} current={current} onPick={onPick} onDesign={onDesign} config={config}>
        {FORM}
      </StageGate>,
    );
  });
  return { onPick, onDesign };
}

async function click(el: Element | null | undefined) {
  await act(async () => {
    (el as HTMLElement).click();
  });
  await flush();
}

const text = () => container.textContent ?? "";
const gated = () => container.querySelector("[data-gated]");
const buttonNamed = (name: RegExp) =>
  [...container.querySelectorAll("button")].find((b) =>
    name.test(b.getAttribute("aria-label") ?? b.textContent ?? ""),
  ) as HTMLButtonElement | undefined;

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("the stage gate", () => {
  it("asks for a bot, offers Design, and keeps the form greyed, when nothing is designed", async () => {
    const props = draw({ rows: [] });

    expect(text()).toContain("Pick or design a bot first.");
    expect(gated()?.getAttribute("aria-disabled")).toBe("true");
    expect(gated()?.hasAttribute("inert")).toBe(true);
    expect(gated()?.textContent).toContain("the stage's own form");

    await click(buttonNamed(/^Design a bot$/));
    expect(props.onDesign).toHaveBeenCalled();
  });

  it("lists the designed bots when there are some and none is selected", async () => {
    const rows = projectList([], emptyDraft(), "Untitled");
    const props = draw({ rows });

    expect(text()).toContain("Choose a bot to start.");
    // Four designed sample bots, and no fifth for the empty draft.
    expect(text().match(/Sample data/g)).toHaveLength(4);
    expect(gated()).toBeTruthy();

    await click(buttonNamed(/^Use Stable Churn v1/));
    expect(props.onPick).toHaveBeenCalledWith(rows[0]);
  });

  it("shows the stage and its designed settings once a designed bot is selected", async () => {
    const rows = projectList([], emptyDraft(), "Untitled");
    const bot = rows[0];
    draw({ draft: bot.draft, rows, current: bot });

    expect(gated()).toBeNull();
    expect(text()).toContain("the stage's own form");
    expect(text()).toContain("Designed settings");
    expect(text()).toContain("Sample data");
    // The settings are the design's, in the wizard's order.
    expect(text()).toContain("Bot type");
    expect(text()).toContain("Trading Style");
    expect(text()).toContain("Exchange");
    expect(text()).toContain("Max positions");
    // The starting point is a Design question, not a setting.
    expect(text()).not.toContain("Starting point");
  });

  it("leaves the settings out where the stage does not want them, such as Improve", async () => {
    const rows = projectList([], emptyDraft(), "Untitled");
    const bot = rows[0];
    draw({ draft: bot.draft, rows, current: bot, config: false });

    expect(text()).toContain("the stage's own form");
    expect(text()).not.toContain("Designed settings");
  });

  it("folds the settings behind Show on a phone-sized header", async () => {
    const rows = projectList([], emptyDraft(), "Untitled");
    const bot = rows[0];
    draw({ draft: bot.draft, rows, current: bot });

    const toggle = buttonNamed(/^Hide$/);
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    await click(toggle);
    expect(buttonNamed(/^Show$/)?.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("#config-rows")?.className).toContain("hidden");
  });
});
