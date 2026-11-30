/**
 * The strip above the page holds one control and nothing else: the light/dark
 * switch. The server and Gateway chips were removed.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const { ShellControls } = await import("./ShellControls");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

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

describe("ShellControls", () => {
  it("shows the switch mode control and nothing else, and no bell", () => {
    act(() => root.render(<ShellControls />));
    const strip = container.firstElementChild!;
    const kids = [...strip.children].map((el) => el.getAttribute("aria-label"));
    expect(kids).toHaveLength(1);
    expect(kids[0]).toMatch(/^Switch Mode/);
    expect(strip.textContent).toBe("");
    expect(strip.querySelector('[aria-label*="otification"]')).toBeNull();
  });
});
