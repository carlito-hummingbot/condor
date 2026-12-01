/**
 * Style 2 chrome: when the rail and top bar match the navy page ground.
 *
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DASHBOARD_STYLE_KEY } from "@/lib/sessionState";

import {
  resetDashboardShownStyle,
  setDashboardShownStyle,
  shouldUseStyle2Chrome,
} from "./style2Chrome";

beforeEach(() => {
  localStorage.clear();
  resetDashboardShownStyle();
});

afterEach(() => {
  localStorage.clear();
  resetDashboardShownStyle();
});

describe("shouldUseStyle2Chrome", () => {
  it("on Learn and Build follows the saved style only, not an unsaved Dashboard preview", () => {
    expect(shouldUseStyle2Chrome("/explore", "dashboard-1", null)).toBe(false);
    expect(shouldUseStyle2Chrome("/build", "dashboard-1", null)).toBe(false);
    expect(shouldUseStyle2Chrome("/build/design", "dashboard-1", "dashboard-2")).toBe(false);
    expect(shouldUseStyle2Chrome("/explore", "dashboard-2", null)).toBe(true);
    expect(shouldUseStyle2Chrome("/build", "dashboard-2", "dashboard-1")).toBe(true);
  });

  it("on Dashboard follows the shown style, including Edit Dashboard preview", () => {
    expect(shouldUseStyle2Chrome("/", "dashboard-1", null)).toBe(false);
    expect(shouldUseStyle2Chrome("/", "dashboard-1", "dashboard-2")).toBe(true);
    expect(shouldUseStyle2Chrome("/", "dashboard-2", null)).toBe(true);
    expect(shouldUseStyle2Chrome("/", "dashboard-2", "dashboard-1")).toBe(false);
  });

  it("on Settings uses the saved style only, so Style 2 chrome stays after leaving Dashboard", () => {
    expect(shouldUseStyle2Chrome("/settings", "dashboard-2", null)).toBe(true);
    expect(shouldUseStyle2Chrome("/settings/", "dashboard-2", null)).toBe(true);
    expect(shouldUseStyle2Chrome("/settings", "dashboard-1", "dashboard-2")).toBe(false);
  });

  it("leaves other routes on the dark chrome", () => {
    expect(shouldUseStyle2Chrome("/chat", "dashboard-2", null)).toBe(false);
    expect(shouldUseStyle2Chrome("/agents/foo", "dashboard-2", null)).toBe(false);
  });

  it("reacts when Dashboard publishes a shown style", () => {
    setDashboardShownStyle("dashboard-2");
    expect(shouldUseStyle2Chrome("/", "dashboard-1")).toBe(true);
    setDashboardShownStyle("dashboard-1");
    expect(shouldUseStyle2Chrome("/", "dashboard-1")).toBe(false);
  });
});
