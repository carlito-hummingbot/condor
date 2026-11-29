/**
 * The page nav: the short row of sections under a page's heading.
 *
 * One look for every page that has one — Dashboard, Explore and Build — taken
 * from Build's tab row: the selected item is yellow on a yellow tint
 * (`bg-[var(--color-primary)]/15 text-[var(--color-primary)]`), the rest stay
 * muted, and the row scrolls sideways on a phone rather than wrapping. This is
 * the page's own nav; the side rail (Dashboard, Explore, Build) is separate and
 * unchanged.
 *
 * It is a real `tablist`: one selected tab, roving `tabIndex`, and arrow, Home
 * and End keys, so a keyboard user can move along it. What a tab shows is the
 * caller's business — Explore's four sections, Build's five stages, the
 * Dashboard's sample panels.
 *
 * Showcase only, like the pages that use it.
 */

import { Fragment, useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

export interface PageNavItem {
  id: string;
  /** What the tab reads. Build passes "1 Design", Explore "Strategies". */
  label: string;
  /** An optional count or dot after the label. */
  badge?: ReactNode;
  /**
   * "outline" marks an item that is not part of the numbered path but an action
   * in its own right (Build's Improve, which does not follow Deploy): a yellow
   * border instead of the filled selected pill, and a dot so its selected state
   * is not colour alone.
   */
  variant?: "solid" | "outline";
}

const TAB =
  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors";
const ON = "bg-[var(--color-primary)]/15 text-[var(--color-primary)]";
const OFF =
  "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]";
/** The outlined action: always a yellow border, filled only while selected. */
const OUTLINE_ON =
  "border border-[var(--color-primary)] bg-[var(--color-primary)]/15 font-bold text-[var(--color-primary)]";
const OUTLINE_OFF =
  "border border-[var(--color-primary)]/55 font-semibold text-[var(--color-text)] hover:bg-[var(--color-primary)]/10";

export function PageNav({
  label,
  items,
  current,
  onSelect,
  idPrefix,
  separatorBefore,
}: {
  /** The tablist's accessible name: "Dashboard sections", "Build stages". */
  label: string;
  items: readonly PageNavItem[];
  current: string;
  onSelect: (id: string) => void;
  /** Prefix for the tab and panel ids, so two pages never share one. */
  idPrefix: string;
  /** Draw a divider before this item: it is set apart from the rest. */
  separatorBefore?: string;
}) {
  // A phone shows about three tabs and the row scrolls. When the current tab is
  // off the right edge — which it is whenever the stage changes from outside
  // the row, such as a link from Projects or a keyboard Home — bring it back
  // into view. `scrollIntoView` on the tab would also move the page, so the
  // row's own `scrollLeft` is moved instead.
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = row.current;
    const tab = list?.querySelector<HTMLButtonElement>(`[aria-selected="true"]`);
    if (!list || !tab) return;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < list.scrollLeft) list.scrollLeft = left - 4;
    else if (right > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = right - list.clientWidth + 4;
    }
  }, [current, items]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((item) => item.id === current);
    const last = items.length - 1;
    const next =
      event.key === "ArrowRight"
        ? Math.min(index + 1, last)
        : event.key === "ArrowLeft"
          ? Math.max(index - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    onSelect(items[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      ref={row}
      onKeyDown={onKeyDown}
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const selected = item.id === current;
        const outline = item.variant === "outline";
        const look = outline ? (selected ? OUTLINE_ON : OUTLINE_OFF) : selected ? ON : OFF;
        return (
          <Fragment key={item.id}>
            {item.id === separatorBefore && (
              <span
                aria-hidden="true"
                className="mx-0.5 my-1 w-px shrink-0 self-stretch bg-[var(--color-border)]"
              />
            )}
            <button
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(item.id)}
              className={`${TAB} ${look}`}
            >
              {/* A dot as well as the fill: an outlined tab must not rely on colour. */}
              {outline && selected && (
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
              {item.label}
              {item.badge}
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
