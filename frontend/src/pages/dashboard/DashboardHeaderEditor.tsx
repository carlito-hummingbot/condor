/**
 * The pencil on the Dashboard 2 header's circle, and the popover it opens: the
 * picture in the circle, the Dashboard title and the name in the welcome line.
 *
 * A showcase editor: Save writes to `localStorage` (see `dashboardHeader`) and
 * the header redraws with what was typed. Nothing is uploaded and nothing is
 * written to the account, which the popover says in as many words.
 */

import { Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { initialsFrom } from "@/hooks/useDisplayName";

import {
  AVATARS,
  HEADER_MAX,
  type AvatarId,
  type HeaderEdits,
} from "./dashboardHeader";

const FIELD =
  "w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-[13px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

export function DashboardHeaderEditor({
  edits,
  defaultTitle,
  defaultName,
  onSave,
  onReset,
}: {
  /** What the header shows now. */
  edits: HeaderEdits;
  /** The account's own title and name, for the placeholders and Reset. */
  defaultTitle: string;
  defaultName: string;
  onSave: (edits: HeaderEdits) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<HeaderEdits>(edits);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Open on what is showing now, not on what was abandoned last time.
  const toggle = () => {
    if (!open) setDraft(edits);
    setOpen(!open);
  };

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

  const set = (patch: Partial<HeaderEdits>) => setDraft((d) => ({ ...d, ...patch }));
  const save = () => {
    onSave({ ...draft, title: draft.title.trim(), name: draft.name.trim() });
    setOpen(false);
    trigger.current?.focus();
  };
  const reset = () => {
    onReset();
    setDraft({ avatar: "logo", title: "", name: "" });
    setOpen(false);
    trigger.current?.focus();
  };

  const preview = (id: AvatarId) => AVATARS.find((a) => a.id === id)!;
  const name = draft.name.trim() || defaultName;

  return (
    <div ref={box} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label="Edit header"
        title="Edit header"
        onClick={toggle}
        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
      >
        <Pencil aria-hidden="true" className="h-3 w-3" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Edit header"
          className="absolute left-0 top-full z-30 mt-2 w-[272px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left shadow-lg"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Header
          </p>

          <div role="radiogroup" aria-label="Avatar" className="mt-2 flex items-center gap-2">
            {AVATARS.map((option) => {
              const picked = option.id === draft.avatar;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  aria-label={`Avatar: ${option.label}`}
                  onClick={() => set({ avatar: option.id })}
                  className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 bg-[var(--color-primary)]/10 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none ${
                    picked ? "border-[var(--color-primary)]" : "border-transparent hover:border-[var(--color-border)]"
                  }`}
                >
                  {preview(option.id).src ? (
                    <img src={preview(option.id).src} alt="" className="h-6 w-6 object-contain" />
                  ) : (
                    <span className="text-[11px] font-bold text-[var(--color-primary)]">
                      {initialsFrom(name)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <label className="mt-3 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
            Title
            <input
              value={draft.title}
              maxLength={HEADER_MAX}
              placeholder={defaultTitle}
              onChange={(event) => set({ title: event.target.value })}
              className={`mt-1 ${FIELD}`}
            />
          </label>

          <label className="mt-2 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
            Welcome name
            <input
              value={draft.name}
              maxLength={HEADER_MAX}
              placeholder={defaultName}
              onChange={(event) => set({ name: event.target.value })}
              className={`mt-1 ${FIELD}`}
            />
          </label>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg px-2 py-1.5 text-[12px] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded-lg bg-[var(--color-primary-fill)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
            >
              Save
            </button>
          </div>

          <p className="mt-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
            Sample only. Saved in this browser, not in your account.
          </p>
        </div>
      )}
    </div>
  );
}
