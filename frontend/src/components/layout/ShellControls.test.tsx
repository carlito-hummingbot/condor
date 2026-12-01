/**
 * The strip above the page holds one control and nothing else: the light/dark
 * switch. The server and Gateway chips were removed.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DASHBOARD_STYLE_KEY } from "@/lib/sessionState";
import { resetDashboardShownStyle } from "@/pages/dashboard/style2Chrome";

const { ShellControls } = await import("./ShellControls");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

function renderAt(path: string) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <ShellControls />
      </MemoryRouter>,
    );
  });
}

beforeEach(() => {
  localStorage.clear();
  resetDashboardShownStyle();
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  resetDashboardShownStyle();
});

describe("ShellControls", () => {
  it("shows the switch mode control and nothing else, and no bell", () => {
    renderAt("/");
    const strip = container.firstElementChild!;
    const kids = [...strip.children].map((el) => el.getAttribute("aria-label"));
    expect(kids).toHaveLength(1);
    expect(kids[0]).toMatch(/^Switch Mode/);
    expect(strip.textContent).toBe("");
    expect(strip.querySelector('[aria-label*="otification"]')).toBeNull();
  });

  it("leaves Style 1 Learn and Dashboard unmarked, and marks Learn when Style 2 is saved", () => {
    localStorage.setItem(DASHBOARD_STYLE_KEY, "dashboard-1");
    renderAt("/explore");
    expect(container.firstElementChild?.hasAttribute("data-style2-chrome")).toBe(false);

    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/");
    expect(container.firstElementChild?.hasAttribute("data-style2-chrome")).toBe(false);

    localStorage.setItem(DASHBOARD_STYLE_KEY, "dashboard-2");
    act(() => root.unmount());
    root = createRoot(container);
    renderAt("/explore");
    expect(container.firstElementChild?.hasAttribute("data-style2-chrome")).toBe(true);
  });

  it("marks Style 2 chrome on Dashboard when Style 2 is saved", () => {
    localStorage.setItem(DASHBOARD_STYLE_KEY, "dashboard-2");
    renderAt("/");
    expect(container.firstElementChild?.hasAttribute("data-style2-chrome")).toBe(true);
  });
});
