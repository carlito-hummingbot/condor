/**
 * Dashboard > Charts: one market, one chart, and sample indicator cards under it.
 *
 * A price page — a market to pick, a timeframe to switch, a big candlestick
 * chart, and ten indicator cards that follow the same series. No executors, no
 * order form, no panels: the Trade tab already has those.
 *
 * The market and timeframe live in the address (`?tab=charts&market=ETH-USDT&tf=4h`),
 * written with `replace` so flipping timeframes does not fill the back button;
 * the defaults (BTC-USDT, 1d) are left out. Bad values fall back to the defaults
 * rather than showing an error.
 *
 * Everything it draws is sample data (`marketData`), generated in the browser and
 * labelled as such.
 */

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { SegmentedControl } from "@/components/ui/SegmentedControl";

import { IndicatorCards } from "./IndicatorCards";
import { PriceChart } from "./PriceChart";
import {
  CANDLE_COUNT,
  DEFAULT_MARKET,
  DEFAULT_TIMEFRAME,
  MARKETS,
  TIMEFRAMES,
  TIMEFRAME_LABEL,
  candlesFor,
  formatPrice,
  isPair,
  normalisePair,
  summarise,
  type Timeframe,
} from "./marketData";

/** How a timeframe is shown on its button. */
const OPTION_LABEL: Record<Timeframe, string> = { "15m": "15m", "1h": "1h", "4h": "4h", "1d": "1d" };

const readTimeframe = (raw: string | null): Timeframe =>
  TIMEFRAMES.includes(raw as Timeframe) ? (raw as Timeframe) : DEFAULT_TIMEFRAME;

const readMarket = (raw: string | null): string => {
  const value = raw?.trim() ?? "";
  return isPair(value) ? normalisePair(value) : DEFAULT_MARKET;
};

export function ChartsPage() {
  const [params, setParams] = useSearchParams();
  const market = readMarket(params.get("market"));
  const timeframe = readTimeframe(params.get("tf"));

  // One address write per change, replacing the last: the back button leaves the
  // page rather than walking through every timeframe the user tried.
  const write = useCallback(
    (nextMarket: string, nextTimeframe: Timeframe) => {
      setParams(
        (current) => {
          const copy = new URLSearchParams(current);
          if (nextMarket === DEFAULT_MARKET) copy.delete("market");
          else copy.set("market", nextMarket);
          if (nextTimeframe === DEFAULT_TIMEFRAME) copy.delete("tf");
          else copy.set("tf", nextTimeframe);
          return copy;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // The series is a pure function of the pair, the timeframe and the clock when
  // the chart is drawn: coming back to a market redraws exactly the same shape.
  const [drawnAt] = useState(() => new Date());
  const candles = useMemo(
    () => candlesFor(market, timeframe, drawnAt),
    [market, timeframe, drawnAt],
  );
  const summary = useMemo(() => summarise(candles, timeframe), [candles, timeframe]);
  const up = summary.change >= 0;
  const label = `Price chart for ${market}, ${TIMEFRAME_LABEL[timeframe]} candles, sample data`;

  return (
    <section aria-label="Charts" className="mt-3">
      <div className="mb-2.5 flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">Charts</h2>
      </div>

      <div
        data-dash-card=""
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
      >
        {/* Header: the market on the left, the timeframe on the right. */}
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <MarketSearch
              market={market}
              onPick={(pair) => write(pair, timeframe)}
            />
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-2xl font-bold tracking-tight">{market}</h3>
              <span className="text-[15px] font-semibold tabular-nums">
                {formatPrice(summary.last)}
              </span>
              <span
                className={`text-[13px] font-semibold tabular-nums ${
                  up ? "text-[var(--color-green-strong)]" : "text-[var(--color-red)]"
                }`}
              >
                {up ? "▲" : "▼"} {up ? "+" : ""}
                {summary.change.toFixed(2)} ({up ? "+" : ""}
                {summary.changePct.toFixed(2)}%) 24h
              </span>
            </div>
          </div>
          <Timeframes value={timeframe} onChange={(next) => write(market, next)} />
        </div>

        <p className="mt-2 text-[11.5px] text-[var(--color-text-muted)]">
          Live prices come later.
        </p>

        {/* The chart fills the body: about 70% of the viewport on a desktop, and
            never taller than the first screen once the header above it is
            counted, so the whole chart is visible without scrolling. */}
        <div className="mt-2 h-[44vh] min-h-[300px] md:h-[min(70vh,calc(100vh-29rem))] md:min-h-[360px]">
          <PriceChart candles={candles} label={label} seriesKey={`${market}|${timeframe}`} />
        </div>

        {/* What the chart says, for a reader who cannot see it. */}
        <p className="sr-only">
          {market} on {TIMEFRAME_LABEL[timeframe]} candles, {CANDLE_COUNT} bars, sample data. Last
          price {formatPrice(summary.last)}, {up ? "up" : "down"} {Math.abs(summary.changePct).toFixed(2)}
          percent over the last 24 hours. The view's high is {formatPrice(summary.high)} and its low
          is {formatPrice(summary.low)}.
        </p>
      </div>

      <IndicatorCards market={market} timeframe={timeframe} candles={candles} />
    </section>
  );
}

/** The timeframe control, with arrow keys moving between its four options. */
function Timeframes({
  value,
  onChange,
}: {
  value: Timeframe;
  onChange: (next: Timeframe) => void;
}) {
  const group = useRef<HTMLDivElement>(null);
  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = TIMEFRAMES.indexOf(value);
    const last = TIMEFRAMES.length - 1;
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
    onChange(TIMEFRAMES[next]);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div
      ref={group}
      onKeyDown={move}
      className="w-full shrink-0 md:w-auto"
      aria-label="Candle timeframe"
    >
      <SegmentedControl
        aria-label="Candle timeframe"
        fullWidth
        options={TIMEFRAMES.map((tf) => ({ value: tf, label: OPTION_LABEL[tf] }))}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}

/**
 * The market search: a combobox over the sample list, which also offers a pair
 * typed by hand in BASE-QUOTE form. Filtering is a case-insensitive "contains",
 * so "eth" finds ETH-USDT and ETH-BTC.
 */
function MarketSearch({ market, onPick }: { market: string; onPick: (pair: string) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const typed = normalisePair(text);

  const matches = useMemo(() => {
    const needle = typed.toLowerCase();
    if (!needle) return MARKETS;
    return MARKETS.filter((pair) => pair.toLowerCase().includes(needle));
  }, [typed]);
  // A typed pair that is not on the list is still usable: it is offered last.
  const typedIsNew = isPair(typed) && !MARKETS.includes(typed);
  const options = typedIsNew ? [...matches, typed] : matches;
  const visible = open;
  const activeOption = visible && options[active] ? `${listId}-${active}` : undefined;

  const choose = (pair: string) => {
    onPick(pair);
    setText("");
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!visible) {
      if (event.key === "ArrowDown" || event.key === "Enter") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option);
    }
  };

  return (
    <div className="relative max-w-xs">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]"
        />
        <input
          type="text"
          role="combobox"
          aria-label="Search a market"
          aria-expanded={visible}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOption}
          autoComplete="off"
          value={text}
          placeholder="Search a market, e.g. ETH-USDT"
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-8 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] pl-8 pr-8 text-[13px] text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
        />
        {text && (
          <button
            type="button"
            aria-label="Clear the search"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setText("");
              setOpen(false);
            }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/60 focus-visible:outline-none"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {visible && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Sample markets"
          className="absolute z-20 mt-1 max-h-64 w-full list-none overflow-y-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-xl"
        >
          {options.length === 0 && (
            <li className="px-2 py-1.5 text-xs text-[var(--color-text-muted)]">
              No sample market matches. Type a pair like BTC-USDT.
            </li>
          )}
          {options.map((pair, index) => {
            const isTyped = typedIsNew && index === options.length - 1;
            return (
              <li key={pair} id={`${listId}-${index}`} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(pair)}
                  className={`w-full rounded px-2 py-1.5 text-left text-[12.5px] tabular-nums ${
                    index === active
                      ? "bg-[var(--color-surface-hover)] text-[var(--color-text)]"
                      : "text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]"
                  }`}
                >
                  {isTyped ? `Use ${pair}` : pair}
                  {pair === market && (
                    <span className="ml-1.5 text-[11px] text-[var(--color-text-muted)]">current</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
