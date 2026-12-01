/**
 * When the left rail, top bar, and phone tab bar use Style 2's page ground
 * (`#0a1226` / `#eef5ff`) instead of the app's black surface.
 *
 * Dashboard, Learn, and Build follow the saved Style (or Dashboard's Edit
 * preview on Dashboard only). Settings chrome follows the saved style. Style 1
 * keeps the dark chrome and the plain page. The shell never gets the `dash2`
 * class — only these three pieces change background (and border).
 */

import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";

import { isBuildActive, isExploreActive, isDashboardActive } from "@/lib/nav";

import { readDashboardStyle, type DashboardStyle } from "./dashboardStyle";

/** Dashboard publishes the style it is drawing (saved or preview). Null off the page. */
let dashboardShownStyle: DashboardStyle | null = null;
/** Bumped when the saved style is written so Learn/Build/chrome re-read storage. */
let savedStyleEpoch = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function setDashboardShownStyle(style: DashboardStyle | null): void {
  if (dashboardShownStyle === style) return;
  dashboardShownStyle = style;
  emit();
}

/** Call after writeDashboardStyle so Learn, Build, and chrome pick up the save. */
export function notifySavedDashboardStyle(): void {
  savedStyleEpoch += 1;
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

/** Cached primitive so useSyncExternalStore does not loop on a fresh object. */
function getChromeVersion(): string {
  return `${savedStyleEpoch}:${dashboardShownStyle ?? ""}`;
}

function onSettingsPage(pathname: string): boolean {
  return pathname === "/settings" || pathname.startsWith("/settings/");
}

/**
 * Whether the shell chrome should match the Style 2 page ground for this route.
 * Learn and Build use the saved style only (not an unsaved Dashboard preview).
 */
export function shouldUseStyle2Chrome(
  pathname: string,
  saved: DashboardStyle = readDashboardStyle(),
  shownOnDashboard: DashboardStyle | null = dashboardShownStyle,
): boolean {
  if (isExploreActive(pathname) || isBuildActive(pathname)) {
    return saved === "dashboard-2";
  }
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
  // Version bumps on Save and on Dashboard preview; re-reads storage each time.
  useSyncExternalStore(subscribe, getChromeVersion, () => "0:");
  const saved = readDashboardStyle();
  return shouldUseStyle2Chrome(pathname, saved, dashboardShownStyle);
}

/** Saved Dashboard style for Learn and Build page grounds (ignores Edit preview). */
export function useSavedDashboardStyle(): DashboardStyle {
  useSyncExternalStore(subscribe, getChromeVersion, () => "0:");
  return readDashboardStyle();
}
