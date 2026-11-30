/**
 * The Dashboard pencil at the right end of the page's tab row, and the one panel
 * it opens: the layout (Dashboard 1 or Dashboard 2), the circle's picture, the
 * Dashboard title and the welcome name.
 *
 * One panel rather than three pens: the same fields in both layouts, saved
 * together. Showcase only: Save writes `localStorage` (see `dashboardStyle` and
 * `dashboardHeader`) and the page redraws with what was chosen. Nothing is
 * uploaded and nothing is written to the account, which the panel says.
 */

import { Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { AVATAR_READ_ERROR, AVATAR_TYPES, shrinkAvatar } from "./avatarImage";
import { AVATAR_SRC, HEADER_MAX, type HeaderEdits } from "./dashboardHeader";
import { DASHBOARD_STYLES, type DashboardStyle } from "./dashboardStyle";

const FIELD =
  "w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-[13px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

const ROW =
  "mt-0.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--color-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

/** The dot a picked radio shows, so the choice is not colour alone. */
function Dot({ picked }: { picked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
        picked ? "border-[var(--color-primary)]" : "border-[var(--color-text-muted)]/60"
      }`}
    >
      {picked && <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />}
    </span>
  );
}

export function DashboardEditor({
  style,
  edits,
  defaultTitle,
  defaultName,
  onSave,
  onReset,
}: {
  style: DashboardStyle;
  edits: HeaderEdits;
  /** The account's own title and name, for the placeholders and Reset. */
  defaultTitle: string;
  defaultName: string;
  /** False when the browser refused to store it; the panel says so. */
  onSave: (next: { style: DashboardStyle; edits: HeaderEdits }) => boolean;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draftStyle, setDraftStyle] = useState<DashboardStyle>(style);
  const [draft, setDraft] = useState<HeaderEdits>(edits);
  const [message, setMessage] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const accountId = `${panelId}-account`;
  const styleId = `${panelId}-style`;

  // Open on what the page shows now, not on what was abandoned last time.
  const toggle = () => {
    if (!open) {
      setDraft(edits);
      setDraftStyle(style);
    }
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

  const set = (patch: Partial<HeaderEdits>) => {
    setMessage("");
    setDraft((d) => ({ ...d, ...patch }));
  };

  // The file the person picked: checked, cropped and shrunk here, then shown in
  // the panel at once. Save is what keeps it.
  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const image = await shrinkAvatar(file);
      setMessage("");
      setDraft((d) => ({ ...d, avatarImage: image, showAvatar: true }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : AVATAR_READ_ERROR);
    }
  };

  const save = () => {
    const stored = onSave({
      style: draftStyle,
      edits: { ...draft, title: draft.title.trim(), name: draft.name.trim() },
    });
    if (!stored) {
      setMessage("This browser would not store it. Try a smaller picture.");
      return;
    }
    setOpen(false);
    trigger.current?.focus();
  };
  const reset = () => {
    onReset();
    setDraftStyle("dashboard-1");
    setDraft({ showAvatar: true, avatarImage: "", title: "", name: "" });
    setMessage("");
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div ref={box} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label="Edit dashboard"
        title="Edit dashboard"
        onClick={toggle}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none ${
          open ? "bg-[var(--color-surface-hover)] text-[var(--color-text)]" : ""
        }`}
      >
        <Pencil aria-hidden="true" className="h-4 w-4" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Edit dashboard"
          className="absolute right-0 top-full z-30 mt-1.5 max-h-[min(78vh,640px)] w-[284px] overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left shadow-lg"
        >
          {/* Two labelled sections: who this Dashboard belongs to, then how it
              looks. Save and Reset at the bottom apply to both. */}
          <section role="group" aria-labelledby={accountId}>
            <h4
              id={accountId}
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
            >
              Account
            </h4>

            {/* One picture, and the choices about it: whether it shows, and
                whether it is the logo or the person's own image. */}
            <label className="mt-1.5 flex items-center gap-2.5 rounded-lg py-1 pr-1 text-[12.5px] text-[var(--color-text)]">
              <input
                type="checkbox"
                role="switch"
                aria-checked={draft.showAvatar}
                checked={draft.showAvatar}
                onChange={(event) => set({ showAvatar: event.target.checked })}
                className="h-4 w-4 shrink-0 accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
              />
              <span className="flex items-center gap-2">
                {(draft.avatarImage || AVATAR_SRC) && (
                  <img
                    src={draft.avatarImage || AVATAR_SRC}
                    alt={draft.avatarImage ? "Your avatar" : "Hummingbot logo"}
                    className={`h-6 w-6 shrink-0 rounded-full bg-[var(--color-primary)]/10 object-cover ${
                      draft.showAvatar ? "" : "opacity-40"
                    }`}
                  />
                )}
                Show avatar
              </span>
            </label>

            {/* The person's own picture: their file, shrunk here, kept here. */}
            <div className="mt-1 flex flex-wrap items-center gap-2 pl-[26px]">
              <input
                ref={fileInput}
                type="file"
                accept={AVATAR_TYPES.join(",")}
                aria-label="Upload avatar image"
                className="sr-only"
                onChange={onFile}
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="rounded-lg border border-[var(--color-border)] px-2 py-1 text-[12px] font-semibold text-[var(--color-text)] hover:border-[var(--color-border-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
              >
                Upload
              </button>
              {draft.avatarImage && (
                <button
                  type="button"
                  onClick={() => set({ avatarImage: "" })}
                  className="rounded-lg px-2 py-1 text-[12px] font-semibold text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                >
                  Use Hummingbot logo
                </button>
              )}
            </div>
            <p className="mt-1 pl-[26px] text-[11px] leading-snug text-[var(--color-text-muted)]">
              Stays in this browser, not uploaded.
            </p>
            {message && (
              <p role="status" className="mt-1 pl-[26px] text-[11.5px] leading-snug text-[var(--color-red)]">
                {message}
              </p>
            )}

            <label className="mt-2.5 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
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
          </section>

          <section
            role="group"
            aria-labelledby={styleId}
            className="mt-3 border-t border-[var(--color-border)] pt-2.5"
          >
            <h4
              id={styleId}
              className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
            >
              Dashboard style
            </h4>
            <div role="radiogroup" aria-label="Dashboard style" className="mt-0.5">
              {DASHBOARD_STYLES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={option.id === draftStyle}
                  onClick={() => setDraftStyle(option.id)}
                  className={`${ROW} ${option.id === draftStyle ? "bg-[var(--color-primary)]/10" : ""}`}
                >
                  <Dot picked={option.id === draftStyle} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-[var(--color-text)]">
                      {option.name}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug text-[var(--color-text-muted)]">
                      {option.note}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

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
