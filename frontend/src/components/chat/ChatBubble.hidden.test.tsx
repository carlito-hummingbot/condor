/**
 * Where the quick-chat launcher is not shown.
 *
 * The launcher was hidden on the home, `/chat` and `/hub` because the chat is
 * already there. Learn (`/explore`) and Build (`/build`) join them: both pages
 * put cards and stage actions in the bottom-right corner, so the button sat on
 * top of the content it was meant to help with. Every other page keeps it.
 *
 * Needs a DOM, so this file overrides vitest's default `node` environment.
 *
 * @vitest-environment jsdom
 */

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChatSlot } from "@/hooks/useChatSocket";

const chat = {
  isConnected: true,
  slots: [] as ChatSlot[],
  resolveSlotId: (id: string) => id,
  isSlotStreaming: () => false,
  isSlotQueued: () => false,
  permissionFor: () => null,
  resolvePermission: vi.fn(),
  activeSlotId: null as string | null,
};

vi.mock("@/hooks/useChat", () => ({
  useChat: () => chat,
  useSessionOptions: () => ({ defaultAgent: "claude", agents: [] }),
}));
vi.mock("@/hooks/useServer", () => ({ useServer: () => ({ server: "srv" }) }));
vi.mock("@/hooks/useStarters", () => ({ useStarters: () => [] }));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQuery: () => ({ data: [] }),
}));

const { ChatBubble } = await import("./ChatBubble");

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let container: HTMLDivElement;
let root: Root;

function renderAt(path: string) {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <ChatBubble />
      </MemoryRouter>,
    );
  });
}

const launcher = () => container.querySelector('button[aria-label="Open quick chat"]');

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("the quick-chat launcher", () => {
  it("is not shown on Learn, including its tabs", () => {
    renderAt("/explore");
    expect(launcher()).toBeNull();
    expect(container.textContent).toBe("");

    // Learn's tabs are query parameters on the same pathname.
    renderAt("/explore?tab=agents");
    expect(launcher()).toBeNull();
    renderAt("/explore?tab=news&from=rail");
    expect(launcher()).toBeNull();
  });

  it("is not shown on Build, whatever stage is open", () => {
    renderAt("/build");
    expect(launcher()).toBeNull();

    renderAt("/build?stage=deploy");
    expect(launcher()).toBeNull();
    renderAt("/build?stage=improve&from=dashboard&item=churn");
    expect(launcher()).toBeNull();
  });

  it("keeps the pages that already hid it", () => {
    for (const path of ["/", "/chat", "/hub"]) {
      renderAt(path);
      expect(launcher()).toBeNull();
    }
  });

  it("is still there on every other page", () => {
    for (const path of ["/portfolio", "/sentiments", "/fleet", "/agents/alpha", "/settings"]) {
      renderAt(path);
      expect(launcher(), path).not.toBeNull();
    }
  });
});
