/**
 * The small pieces of the app's assistant look: its avatar and its bubble.
 *
 * Two places now speak as an assistant — Build > Improve's chat, and the recent
 * activity feed on Dashboard > Live Bots — so the circle and the bubble live
 * here rather than being drawn twice. Import them rather than restyling: the
 * point is that an assistant looks the same wherever it speaks.
 */

import type { ReactNode } from "react";
import { Bot } from "lucide-react";

/** The assistant's circle, in the app's gold, sizing itself to the text. */
export function AssistantAvatar({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)]/35 bg-[var(--color-primary)]/10 text-[var(--color-primary)] ${className}`}
    >
      <Bot className="h-3.5 w-3.5" />
    </span>
  );
}

/** One assistant bubble: the same shape and type as the Improve chat's. */
export function AssistantBubble({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`max-w-[92%] rounded-xl border px-3.5 py-2.5 text-[13.5px] leading-relaxed sm:max-w-[86%] ${className}`}
    >
      {children}
    </div>
  );
}
