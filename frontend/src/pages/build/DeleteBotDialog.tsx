/**
 * The one question the Bots table asks: "Delete <name>?"
 *
 * A real modal, because deleting a bot cannot be undone: role `alertdialog`,
 * named by its title and described by its line, opened with focus inside on
 * Cancel (the safe answer), trapped while it is open, and closed by Escape or
 * Cancel — which puts focus back on the X that opened it, so a keyboard user
 * does not have to hunt for their place again.
 *
 * It is small on purpose: two buttons, no backdrop click, no close glyph
 * competing with the real choice.
 */

import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/Button";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DeleteBotDialog({
  name,
  onCancel,
  onConfirm,
}: {
  /** The bot's name, as the table shows it. */
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  // Focus in on open. Handing it back is the table's job (`Projects`), because
  // the opener may be gone: a confirmed delete removes the very row whose X had
  // it, and the answer then is the next row's X, not a node that no longer
  // exists. Restoring it here ran too early and landed on <body>.
  useEffect(() => {
    cancel.current?.focus();
  }, []);

  // Escape closes; Tab cycles inside, so focus cannot wander behind the dialog.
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
      const active = document.activeElement;
      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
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
        aria-labelledby="delete-bot-title"
        aria-describedby="delete-bot-line"
        className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl"
      >
        <h2 id="delete-bot-title" className="text-[15px] font-semibold text-[var(--color-text)]">
          Delete {name}?
        </h2>
        <p id="delete-bot-line" className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
          This removes the bot from your Bots. This can&apos;t be undone.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button ref={cancel} onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
