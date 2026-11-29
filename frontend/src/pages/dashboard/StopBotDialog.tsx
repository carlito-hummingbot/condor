/**
 * "Stop <bot>?" — the one question the stop button asks.
 *
 * A real modal, because stopping a running bot is the kind of thing a user
 * should not do by mis-tapping an icon: `alertdialog`, named by its title and
 * described by its line, focus landing on Cancel, a Tab trap, and Escape or
 * Cancel closing it and handing focus back to whatever opened it.
 *
 * Nothing is stopped for real — the note inside says so — and the bot is not
 * lost: it moves to Stopped Bots, where it can be improved at any time.
 */

import { useEffect, useRef } from "react";
import { Ban } from "lucide-react";

import { Button } from "@/components/ui/Button";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function StopBotDialog({
  name,
  onCancel,
  onConfirm,
}: {
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancel.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== "Tab") return;
      const items = [...(dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="stop-bot-title"
        aria-describedby="stop-bot-line"
        className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl"
      >
        <h2
          id="stop-bot-title"
          className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-text)]"
        >
          {/* The button's own mark, at title size: decorative, the words say it. */}
          <Ban aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--color-red)]" />
          Stop {name}?
        </h2>
        <p id="stop-bot-line" className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
          It will stop trading and cancel its open orders. You can improve it any time from
          Stopped Bots.
        </p>
        <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
          Sample data: nothing is stopped for real.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button ref={cancel} onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Stop bot
          </Button>
        </div>
      </div>
    </div>
  );
}
