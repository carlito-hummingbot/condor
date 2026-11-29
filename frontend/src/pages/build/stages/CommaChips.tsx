/**
 * A comma field: type "BTC-USDT, ETH-USDT", get chips under the box.
 *
 * The one control the Markets and Limits steps share. It keeps the raw text (so
 * going Back, or checking Dynamic and unchecking it, never loses what was
 * typed) and reports the parsed entries back through `onChange`. Each entry is
 * normalised — trimmed, uppercased where the caller asks, de-duplicated — and a
 * bad one is flagged inline without blocking the good ones, which is why the
 * parse returns two lists.
 *
 * A chip's × removes that entry from the text. Everything is sample data; the
 * values go into the draft and nowhere else.
 */

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

import { Input } from "@/components/ui/Field";

/** The sample pairs a field can suggest, and the two messages it needs. */
export interface CommaSuggestions {
  /** Every candidate, e.g. the chosen exchange's sample pairs. */
  candidates: readonly string[];
  /** The listbox's accessible name: "Sample pairs for Binance". */
  listLabel: string;
  /** Shown inside the open list when nothing matches. */
  emptyText: string;
  /** One quiet line under the field while suggestions are available. */
  hint: string;
}

export function CommaChips({
  id,
  label,
  hint,
  placeholder,
  value,
  entries,
  invalid,
  disabled,
  error,
  onChange,
  format = (entry) => entry,
  suggestions,
  firstFocus = false,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  placeholder: string;
  /** The raw text, exactly as typed. */
  value: string;
  /** The good entries, already normalised by the caller's parser. */
  entries: readonly string[];
  /** The entries that did not parse, shown in the error colour. */
  invalid: readonly string[];
  disabled?: boolean;
  error?: string | null;
  onChange: (next: string) => void;
  /** How an entry is shown on its chip (pairs add nothing, spreads add "%"). */
  format?: (entry: string) => string;
  /** Sample entries to offer for the token being typed; absent means none. */
  suggestions?: CommaSuggestions;
  /** Take focus when its step opens, the way a plain field can with `data-step-first`. */
  firstFocus?: boolean;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  // True between a pointer going down outside and the click that follows it.
  const pointerLeft = useRef(false);

  // The token being typed is whatever follows the last comma.
  const token = value.slice(value.lastIndexOf(",") + 1).trim();
  const taken = new Set(entries.map((entry) => entry.toUpperCase()));
  const matches = suggestions
    ? suggestions.candidates.filter(
        (pair) => !taken.has(pair.toUpperCase()) && pair.toLowerCase().includes(token.toLowerCase()),
      )
    : [];
  const listVisible = Boolean(suggestions) && !disabled && open;
  // The list is in the flow, so it pushes the form's buttons down rather than
  // covering them: closing it on blur would move the button out from under the
  // pointer between mousedown and mouseup, and the click would be lost. So a
  // press outside only closes the list once its click has been delivered.
  useEffect(() => {
    if (!listVisible) return;
    const inside = (target: EventTarget | null) =>
      Boolean(wrap.current && target instanceof Node && wrap.current.contains(target));
    const onDown = (event: Event) => {
      pointerLeft.current = !inside(event.target);
    };
    const onClick = (event: Event) => {
      if (!inside(event.target)) setOpen(false);
      pointerLeft.current = false;
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [listVisible]);

  // While the list is open the token is still being typed, so it is not yet an
  // error to fix: "Not reading as a valid entry: ET." would sit under the list.
  const shownInvalid = listVisible
    ? invalid.filter((entry) => entry.toUpperCase() !== token.toUpperCase())
    : invalid;
  const activeOption = listVisible && matches[active] ? `${listId}-${active}` : undefined;

  /** Put a suggestion where the token was, then a comma so typing can go on. */
  const choose = (pair: string) => {
    const comma = value.lastIndexOf(",");
    const head = comma === -1 ? "" : value.slice(0, comma + 1).replace(/[\s,]+$/, ", ");
    onChange(`${head}${pair}, `);
    setOpen(false);
    setKeyboard(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestions) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!listVisible) {
      // Down on a closed list opens it, which is the usual combobox reflex.
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setOpen(true);
        setKeyboard(false);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setKeyboard(true);
      setActive((index) => {
        const step = event.key === "ArrowDown" ? 1 : -1;
        if (matches.length === 0) return 0;
        return (index + step + matches.length) % matches.length;
      });
      return;
    }
    if (event.key === "Enter" && matches[active]) {
      event.preventDefault();
      choose(matches[active]);
    }
  };

  const remove = (entry: string) => {
    // Drop the entry from the typed text, leaving the rest as they were.
    const kept = value
      .split(",")
      .filter((part) => part.trim().toUpperCase() !== entry.toUpperCase());
    onChange(kept.join(", ").replace(/^[,\s]+|[,\s]+$/g, ""));
  };

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <label htmlFor={id} className="text-xs font-medium text-[var(--color-text)]">
          {label}
        </label>
      </div>
      <div ref={wrap}>
        <Input
          id={id}
          data-step-first={firstFocus ? "true" : undefined}
          role={suggestions ? "combobox" : undefined}
          aria-expanded={suggestions ? listVisible : undefined}
          aria-controls={suggestions ? listId : undefined}
          aria-autocomplete={suggestions ? "list" : undefined}
          aria-activedescendant={activeOption}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          aria-invalid={shownInvalid.length > 0 || Boolean(error)}
          onChange={(event) => {
            onChange(event.target.value);
            if (suggestions) {
              setOpen(true);
              setActive(0);
              setKeyboard(false);
            }
          }}
          onFocus={() => suggestions && !disabled && setOpen(true)}
          onBlur={() => {
            // A click elsewhere closes the list after that click has landed (see
            // the pointer listener below), so the list never collapses out from
            // under a button that is being pressed.
            if (!pointerLeft.current) setOpen(false);
          }}
          onKeyDown={onKeyDown}
          className={disabled ? "opacity-50" : undefined}
        />
        {listVisible && suggestions && (
          <ul
            id={listId}
            role="listbox"
            aria-label={suggestions.listLabel}
            className="mt-1 max-h-56 w-full list-none overflow-y-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-xl"
          >
            {matches.length === 0 && (
              <li className="px-2 py-1.5 text-xs text-[var(--color-text-muted)]">{suggestions.emptyText}</li>
            )}
            {matches.map((pair, index) => (
              <li key={pair} id={`${listId}-${index}`} role="option" aria-selected={index === active && keyboard}>
                <button
                  type="button"
                  // Keep the input's focus, so the click lands as a pick not a blur.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(pair)}
                  className={`w-full rounded px-2 py-1.5 text-left text-[12.5px] tabular-nums ${
                    index === active && keyboard
                      ? "bg-[var(--color-surface-hover)] text-[var(--color-text)]"
                      : "text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
                  }`}
                >
                  {pair}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {entries.length > 0 && (
        <ul aria-label={`${label} entries`} className="m-0 mt-1.5 flex list-none flex-wrap gap-1.5 p-0">
          {entries.map((entry) => (
            <li key={entry}>
              <span
                className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[12px] text-[var(--color-text)] ${
                  disabled ? "opacity-50" : ""
                }`}
              >
                {format(entry)}
                <button
                  type="button"
                  aria-label={`Remove ${format(entry)}`}
                  disabled={disabled}
                  onClick={() => remove(entry)}
                  className="rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:cursor-not-allowed"
                >
                  <X aria-hidden="true" className="h-3 w-3" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {shownInvalid.length > 0 && (
        <p role="alert" className="mt-1.5 text-xs text-[var(--color-red)]">
          Not reading as a valid entry: {shownInvalid.join(", ")}.
        </p>
      )}
      {error && !shownInvalid.length && <p className="mt-1.5 text-xs text-[var(--color-red)]">{error}</p>}
      {/* The list floats over the line under the field, so the quiet hint waits
          its turn until the list closes. */}
      {!listVisible && (hint ?? suggestions?.hint) && (
        <p className="mt-1.5 text-xs leading-snug text-[var(--color-text-muted)]">
          {hint ?? suggestions?.hint}
        </p>
      )}
    </div>
  );
}
