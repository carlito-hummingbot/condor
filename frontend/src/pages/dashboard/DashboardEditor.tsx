/**
 * The Dashboard's edit panel: docked beside the page instead of floating over
 * it, so the page it changes stays in view while it is open.
 *
 * On a desktop it is a column at the left of the content, full height, with its
 * own scroll; on a phone it is a full screen drawer with the same close button,
 * because there is no width to share. Escape closes it and focus goes back to
 * the pencil.
 *
 * Three sections, in the order a person sets the page up: who it belongs to
 * (Account), what it hides (Privacy), and how it is laid out (Dashboard style).
 * Save keeps all of it, Reset puts the page back to its defaults.
 *
 * Showcase only: Save writes `localStorage` (see `dashboardStyle`,
 * `dashboardHeader` and `balances`) and the page redraws. Nothing is uploaded
 * and nothing is written to the account.
 */

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { AVATAR_READ_ERROR, AVATAR_TYPES, shrinkAvatar } from "./avatarImage";
import {
  DEFAULT_LAYOUT_ID,
  DEFAULT_LAYOUT_NAME,
  LAYOUT_NAME_MAX,
  STYLE_CARDS,
  activeLayout,
  layoutsFor,
  moveCard,
  nameProblem,
  newLayoutId,
  viewFor,
  withLayout,
  withoutLayout,
  writeLayouts,
  type LayoutStore,
  type LayoutView,
} from "./dashboardLayout";
import { AVATAR_SRC, HEADER_MAX, type HeaderEdits } from "./dashboardHeader";
import { DASHBOARD_STYLES, type DashboardStyle } from "./dashboardStyle";

const FIELD =
  "w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-[13px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

const ROW =
  "mt-0.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--color-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

const SMALL =
  "rounded-lg px-2 py-1 text-[12px] font-semibold focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none";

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

export interface DashboardDraft {
  style: DashboardStyle;
  edits: HeaderEdits;
  hideBalances: boolean;
  /** The layout the shown style keeps. */
  layoutId: string;
}

export function DashboardEditor({
  id,
  style,
  edits,
  hideBalances,
  defaultTitle,
  defaultName,
  onSave,
  onReset,
  onPreview,
  onSaved,
  onClose,
  layouts,
  layout,
  onPreviewLayout,
  onLayouts,
}: {
  /** The id the pencil's aria-controls points at. */
  id: string;
  /** The layout the page is showing, preview included. */
  style: DashboardStyle;
  edits: HeaderEdits;
  hideBalances: boolean;
  /** The account's own title and name, for the placeholders and Reset. */
  defaultTitle: string;
  defaultName: string;
  /** False when the browser refused to store it; the panel says so. */
  onSave: (next: DashboardDraft) => boolean;
  onReset: () => void;
  /** Show a layout on the page before it is saved. */
  onPreview: (style: DashboardStyle) => void;
  /** Save worked: close the panel and keep what it wrote. */
  onSaved: () => void;
  /** Close and put the saved layout back. */
  onClose: () => void;
  /** The saved layouts, and the one the shown style is drawing. */
  layouts: LayoutStore;
  layout: LayoutView;
  /** Show a layout, or a draft of one, before it is kept. */
  onPreviewLayout: (view: LayoutView | null) => void;
  /** Save or delete a layout: these are written at once. */
  onLayouts: (store: LayoutStore) => void;
}) {
  const [draftStyle, setDraftStyle] = useState<DashboardStyle>(style);
  const [draft, setDraft] = useState<HeaderEdits>(edits);
  const [draftHidden, setDraftHidden] = useState(hideBalances);
  const [selectedLayout, setSelectedLayout] = useState(
    () => activeLayout(layouts, style)?.id ?? DEFAULT_LAYOUT_ID,
  );
  const [customizing, setCustomizing] = useState(false);
  const [draftOrder, setDraftOrder] = useState<string[]>(layout.order);
  const [draftOff, setDraftOff] = useState<string[]>(layout.hidden);
  const [draftName, setDraftName] = useState("");
  const [layoutMessage, setLayoutMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [announceMove, setAnnounceMove] = useState("");
  const [message, setMessage] = useState("");
  const panel = useRef<HTMLElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const accountId = useId();
  const privacyId = useId();
  const styleId = useId();
  const layoutId = useId();

  // Open on what the page shows now, take focus, and give it back on close.
  useEffect(() => {
    setDraft(edits);
    setDraftStyle(style);
    setDraftHidden(hideBalances);
    setSelectedLayout(activeLayout(layouts, style)?.id ?? DEFAULT_LAYOUT_ID);
    panel.current?.focus();
    // Only when the panel first opens: later saves must not reset the draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cancel, the X and Escape all mean the same: keep nothing, put the page back.
  const close = () => onClose();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (patch: Partial<HeaderEdits>) => {
    setMessage("");
    setDraft((d) => ({ ...d, ...patch }));
  };

  // The file the person picked: checked, cropped and shrunk here, then shown at
  // once. Save is what keeps it.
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
      hideBalances: draftHidden,
      layoutId: selectedLayout,
    });
    if (stored) {
      onSaved();
      return;
    }
    setMessage("This browser would not store it. Try a smaller picture.");
  };

  // Reset puts the page back to its defaults, preview included, and leaves the
  // privacy choice alone.
  const reset = () => {
    onReset();
    setDraftStyle("dashboard-1");
    onPreview("dashboard-1");
    // The page goes back to Default, so the label must say Default too.
    setSelectedLayout(DEFAULT_LAYOUT_ID);
    setCustomizing(false);
    setDraft({ showAvatar: true, avatarImage: "", title: "", name: "" });
    setMessage("");
  };

  return (
    <>
      {/* A phone has no width to share, so the panel covers the page there. */}
      <div
        aria-hidden="true"
        onClick={close}
        className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
      />
      <aside
        id={id}
        ref={panel}
        tabIndex={-1}
        aria-label="Edit dashboard"
        className="fixed inset-0 z-40 flex w-full flex-col overflow-y-auto bg-[var(--color-surface)] p-4 text-[var(--color-text)] focus-visible:outline-none md:static md:z-auto md:h-full md:w-[320px] md:shrink-0 md:rounded-xl md:border md:border-[var(--color-border)] md:p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold">Edit dashboard</h2>
          <button
            type="button"
            aria-label="Close edit panel"
            title="Close"
            onClick={close}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <section role="group" aria-labelledby={accountId}>
          <h3
            id={accountId}
            className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
          >
            Account
          </h3>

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
              <img
                src={draft.avatarImage || AVATAR_SRC}
                alt={draft.avatarImage ? "Your avatar" : "Hummingbot logo"}
                className={`h-6 w-6 shrink-0 rounded-full bg-[var(--color-primary)]/10 object-cover ${
                  draft.showAvatar ? "" : "opacity-40"
                }`}
              />
              Show avatar
            </span>
          </label>

          {/* The person's own picture: their file, shrunk here, kept here. */}
          <div className="mt-1 flex flex-wrap items-center gap-2 pl-[26px]">
            <input
              ref={fileInput}
              type="file"
              accept={AVATAR_TYPES.join(",")}
              aria-label="Change avatar"
              className="sr-only"
              onChange={onFile}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className={`${SMALL} border border-[var(--color-border)] text-[var(--color-text)] hover:border-[var(--color-border-hover)]`}
            >
              Change avatar
            </button>
            {draft.avatarImage && (
              <button
                type="button"
                onClick={() => set({ avatarImage: "" })}
                className={`${SMALL} text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)]`}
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
          aria-labelledby={privacyId}
          className="mt-3 border-t border-[var(--color-border)] pt-2.5"
        >
          <h3
            id={privacyId}
            className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
          >
            Privacy
          </h3>
          <label className="mt-1.5 flex items-center gap-2.5 rounded-lg py-1 pr-1 text-[12.5px] text-[var(--color-text)]">
            <input
              type="checkbox"
              role="switch"
              aria-checked={draftHidden}
              checked={draftHidden}
              onChange={(event) => setDraftHidden(event.target.checked)}
              className="h-4 w-4 shrink-0 accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
            />
            Hide balances
          </label>
          <p className="mt-1 text-[11px] leading-snug text-[var(--color-text-muted)]">
            Hides amounts on Dashboard and Portfolio.
          </p>
        </section>

        <section
          role="group"
          aria-labelledby={styleId}
          className="mt-3 border-t border-[var(--color-border)] pt-2.5"
        >
          <h3
            id={styleId}
            className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
          >
            Dashboard style
          </h3>
          <div role="radiogroup" aria-label="Dashboard style" className="mt-0.5">
            {DASHBOARD_STYLES.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={option.id === draftStyle}
                onClick={() => {
                  setDraftStyle(option.id);
                  onPreview(option.id);
                  // The list follows the style: its own layout, or Default.
                  setSelectedLayout(activeLayout(layouts, option.id)?.id ?? DEFAULT_LAYOUT_ID);
                  setCustomizing(false);
                }}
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

        <section
          role="group"
          aria-labelledby={layoutId}
          className="mt-3 border-t border-[var(--color-border)] pt-2.5"
        >
          <h3
            id={layoutId}
            className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]"
          >
            Dashboard layout
          </h3>

          {customizing ? (
            <div className="mt-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold text-[var(--color-text)]">Customize</p>
                <button
                  type="button"
                  onClick={() => {
                    setCustomizing(false);
                    setLayoutMessage("");
                    onPreviewLayout(null);
                  }}
                  className={`${SMALL} text-[var(--color-text-muted)] hover:text-[var(--color-text)]`}
                >
                  Back
                </button>
              </div>

              <ul className="m-0 mt-1.5 list-none space-y-1 p-0">
                {draftOrder.map((id, index) => {
                  const card = STYLE_CARDS[style].find((row) => row.id === id);
                  if (!card) return null;
                  const shown = !draftOff.includes(id);
                  return (
                    <li
                      key={id}
                      className="flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2 py-1.5"
                    >
                      <label className="flex min-w-0 flex-1 items-center gap-2 text-[12px]">
                        <input
                          type="checkbox"
                          checked={shown}
                          aria-label={`Show ${card.name}`}
                          onChange={(event) => {
                            const nextOff = event.target.checked
                              ? draftOff.filter((row) => row !== id)
                              : [...draftOff, id];
                            setDraftOff(nextOff);
                            setLayoutMessage(
                              nextOff.length >= draftOrder.length ? "Show at least one card" : "",
                            );
                            onPreviewLayout({ order: draftOrder, hidden: nextOff });
                          }}
                          className="h-3.5 w-3.5 shrink-0 accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                        />
                        <span className={`truncate ${shown ? "" : "text-[var(--color-text-muted)]"}`}>
                          {card.name}
                        </span>
                      </label>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-[var(--color-text-muted)]">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        aria-label={`Move ${card.name} up`}
                        disabled={index === 0}
                        onClick={() => {
                          const next = moveCard(draftOrder, id, -1);
                          setDraftOrder(next);
                          setAnnounceMove(`${card.name} moved to position ${index} of ${next.length}`);
                          onPreviewLayout({ order: next, hidden: draftOff });
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                      >
                        <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${card.name} down`}
                        disabled={index === draftOrder.length - 1}
                        onClick={() => {
                          const next = moveCard(draftOrder, id, 1);
                          setDraftOrder(next);
                          setAnnounceMove(`${card.name} moved to position ${index + 2} of ${next.length}`);
                          onPreviewLayout({ order: next, hidden: draftOff });
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                      >
                        <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p role="status" className="mt-1 min-h-[1rem] text-[11px] text-[var(--color-text-muted)]">
                {announceMove}
              </p>

              <label className="mt-1 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Layout name
                <input
                  value={draftName}
                  maxLength={LAYOUT_NAME_MAX}
                  placeholder="For example, Trading focus"
                  onChange={(event) => {
                    setDraftName(event.target.value);
                    setLayoutMessage("");
                  }}
                  className={`mt-1 ${FIELD}`}
                />
              </label>
              {layoutMessage && (
                <p role="status" className="mt-1 text-[11.5px] leading-snug text-[var(--color-red)]">
                  {layoutMessage}
                </p>
              )}

              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomizing(false);
                    setLayoutMessage("");
                    onPreviewLayout(null);
                  }}
                  className={`${SMALL} text-[var(--color-text-muted)] hover:text-[var(--color-text)]`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const problem =
                      draftOff.length >= draftOrder.length
                        ? "Show at least one card"
                        : nameProblem(draftName, style, layouts);
                    if (problem) {
                      setLayoutMessage(problem);
                      return;
                    }
                    const id = newLayoutId(layouts);
                    const next = withLayout(layouts, {
                      id,
                      name: draftName.trim(),
                      style,
                      order: draftOrder,
                      hidden: draftOff,
                    });
                    if (!writeLayouts(next)) {
                      setLayoutMessage("This browser would not store the layout.");
                      return;
                    }
                    onLayouts(next);
                    setSelectedLayout(id);
                    setLayoutMessage("");
                    setAnnounceMove("");
                    setCustomizing(false);
                  }}
                  disabled={draftOff.length >= draftOrder.length}
                  className="rounded-lg bg-[var(--color-primary-fill)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-primary)] disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
                >
                  Save layout
                </button>
              </div>
            </div>
          ) : (
            <>
              <label className="mt-1.5 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Layout
                <select
                  value={selectedLayout}
                  onChange={(event) => {
                    const id = event.target.value;
                    setSelectedLayout(id);
                    const row = layoutsFor(layouts, style).find((layout) => layout.id === id);
                    onPreviewLayout(row ? viewFor(style, { order: row.order, hidden: row.hidden }) : null);
                  }}
                  className={`mt-1 ${FIELD}`}
                >
                  <option value={DEFAULT_LAYOUT_ID}>{DEFAULT_LAYOUT_NAME}</option>
                  {layoutsFor(layouts, style).map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraftOrder(layout.order);
                    setDraftOff(layout.hidden);
                    setDraftName("");
                    setLayoutMessage("");
                    setAnnounceMove("");
                    setConfirmDelete(false);
                    setCustomizing(true);
                  }}
                  className={`${SMALL} border border-[var(--color-border)] text-[var(--color-text)] hover:border-[var(--color-border-hover)]`}
                >
                  Customize
                </button>
                {selectedLayout !== DEFAULT_LAYOUT_ID &&
                  (confirmDelete ? (
                    <span className="flex items-center gap-1.5 text-[11.5px]">
                      <span className="text-[var(--color-text-muted)]">Delete this layout?</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = withoutLayout(layouts, selectedLayout);
                          if (!writeLayouts(next)) {
                            setLayoutMessage("This browser would not store it.");
                            return;
                          }
                          onLayouts(next);
                          setSelectedLayout(DEFAULT_LAYOUT_ID);
                          setConfirmDelete(false);
                          onPreviewLayout(null);
                        }}
                        className={`${SMALL} text-[var(--color-red)]`}
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className={`${SMALL} text-[var(--color-text-muted)]`}
                      >
                        Keep
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className={`${SMALL} text-[var(--color-text-muted)] underline underline-offset-2 hover:text-[var(--color-text)]`}
                    >
                      Delete layout
                    </button>
                  ))}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[var(--color-text-muted)]">
                Choose which cards to show and in what order.
              </p>
            </>
          )}
        </section>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
          <button
            type="button"
            onClick={reset}
            className={`${SMALL} text-[var(--color-text-muted)] hover:text-[var(--color-text)]`}
          >
            Reset
          </button>
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={close}
              className={`${SMALL} text-[var(--color-text-muted)] hover:text-[var(--color-text)]`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded-lg bg-[var(--color-primary-fill)] px-3 py-1.5 text-[12px] font-semibold text-[var(--on-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
            >
              Save
            </button>
          </span>
        </div>

        <p className="mt-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
          Sample only. Saved in this browser, not in your account.
        </p>
      </aside>
    </>
  );
}
