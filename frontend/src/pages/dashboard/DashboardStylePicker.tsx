/**
 * The pencil at the right of the Dashboard's tab row, and the little popover it
 * opens: which of the two sample layouts this Dashboard draws.
 *
 * It is a popover, not a page: a button that says whether it is open, a list of
 * two radio options with the current one marked, Escape and a click elsewhere
 * closing it, and the choice written to `localStorage` (see `dashboardStyle`).
 * The tab row scrolls sideways on a phone, so the pencil sits outside it, at the
 * end of the same line.
 */

import { Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { DASHBOARD_STYLES, type DashboardStyle } from "./dashboardStyle";

export function DashboardStylePicker({
  style,
  onPick,
}: {
  style: DashboardStyle;
  onPick: (style: DashboardStyle) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  // Escape closes it and hands focus back; a click outside just closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        title="Dashboard style"
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none ${
          open ? "bg-[var(--color-surface-hover)] text-[var(--color-text)]" : ""
        }`}
      >
        <Pencil aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">Edit dashboard style</span>
      </button>

      {open && (
        <div
          id={listId}
          role="dialog"
          aria-label="Dashboard style"
          className="absolute right-0 z-20 mt-1.5 w-[268px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg"
        >
          <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Dashboard style
          </p>
          <div role="radiogroup" aria-label="Dashboard styles">
            {DASHBOARD_STYLES.map((option) => {
              const picked = option.id === style;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  onClick={() => {
                    onPick(option.id);
                    setOpen(false);
                    trigger.current?.focus();
                  }}
                  className={`mt-0.5 flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-[var(--color-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none ${
                    picked ? "bg-[var(--color-primary)]/10" : ""
                  }`}
                >
                  {/* A radio mark, filled and outlined in the app's own yellow. */}
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                      picked ? "border-[var(--color-primary)]" : "border-[var(--color-text-muted)]/60"
                    }`}
                  >
                    {picked && <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-[var(--color-text)]">
                      {option.name}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug text-[var(--color-text-muted)]">
                      {option.note}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="px-2 pb-0.5 pt-1.5 text-[11px] text-[var(--color-text-muted)]">
            Sample layouts. Nothing here saves to your account.
          </p>
        </div>
      )}
    </div>
  );
}
