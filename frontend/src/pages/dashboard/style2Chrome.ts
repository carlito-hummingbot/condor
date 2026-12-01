/**
 * When the left rail, top bar, and phone tab bar use Style 2's page ground
 * (`#0a1226` / `#eef5ff`) instead of the app's black surface.
 *
 * Learn and Build always. Dashboard while Style 2 is shown (saved or Edit
 * Dashboard preview). Settings when the saved style is Style 2. Style 1 on
 * Dashboard keeps the dark chrome. The shell never gets the `dash2` class —
 * only these three pieces change background (and border).
 */

import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";

import { isBuildActive, isExploreActive, isDashboardActive } from "@/lib/nav";

import { readDashboardStyle, type DashboardStyle } from "./dashboardStyle";

/** Dashboard publishes the style it is drawing (saved or preview). Null off the page. */
let dashboardShownStyle: DashboardStyle | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function setDashboardShownStyle(style: DashboardStyle | null): void {
  if (dashboardShownStyle === style) return;
  dashboardShownStyle = style;
  emit();
}

/** Test helper: clear the Dashboard publish so cases start from saved style only. */
export function resetDashboardShownStyle(): void {
  dashboardShownStyle = null;
  emit();
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

function getSnapshot(): DashboardStyle | null {
  return dashboardShownStyle;
}

function onSettingsPage(pathname: string): boolean {
  return pathname === "/settings" || pathname.startsWith("/settings/");
}

/**
 * Whether the shell chrome should match the Style 2 page ground for this route.
 */
export function shouldUseStyle2Chrome(
  pathname: string,
  saved: DashboardStyle = readDashboardStyle(),
  shownOnDashboard: DashboardStyle | null = dashboardShownStyle,
): boolean {
  if (isExploreActive(pathname) || isBuildActive(pathname)) return true;
  if (isDashboardActive(pathname)) {
    return (shownOnDashboard ?? saved) === "dashboard-2";
  }
  if (onSettingsPage(pathname)) {
    return saved === "dashboard-2";
  }
  return false;
}

/** Live flag for SideRail, ShellControls, and MobileTabBar. */
export function useStyle2Chrome(): boolean {
  const { pathname } = useLocation();
  const shownOnDashboard = useSyncExternalStore(subscribe, getSnapshot, () => null);
  // Re-read storage each render: Save on Dashboard writes before a Settings visit.
  const saved = readDashboardStyle();
  return shouldUseStyle2Chrome(pathname, saved, shownOnDashboard);
}
