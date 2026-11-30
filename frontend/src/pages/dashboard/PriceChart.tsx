/**
 * The Charts page's one chart: candlesticks and a volume strip, in the app's own
 * up/down colours, with a crosshair readout and a last-price line.
 *
 * It is `lightweight-charts`, which the app already uses for candles (the Trade
 * charts), so nothing is added: the library is imported dynamically, as there,
 * and the theme's colours come from `getThemeColorsFor`, asked of the element
 * the chart draws into, so dark, light, the colour-blind overlay and a page
 * colour-blind palette all read correctly.
 *
 * No live feed: the caller hands it a sample series. Nothing animates beyond the
 * library's own redraw, which `prefers-reduced-motion` does not need to change.
 */

import { useEffect, useRef, useState } from "react";

import { getThemeColorsFor } from "@/lib/theme-colors";

import { formatPrice, type Candle } from "./marketData";

export interface PriceChartProps {
  candles: readonly Candle[];
  /** What the chart says it is, for assistive technology. */
  label: string;
  /** Changes whenever market or timeframe does, so the series is re-applied. */
  seriesKey: string;
}

interface Readout {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

const stamp = (seconds: number) =>
  new Date(seconds * 1_000).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

export function PriceChart({ candles, label, seriesKey }: PriceChartProps) {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<import("lightweight-charts").IChartApi | null>(null);
  const candlesRef = useRef<import("lightweight-charts").ISeriesApi<"Candlestick"> | null>(null);
  const volumeRef = useRef<import("lightweight-charts").ISeriesApi<"Histogram"> | null>(null);
  const priceLine = useRef<import("lightweight-charts").IPriceLine | null>(null);
  // The bars by time, so the crosshair readout never depends on how the library
  // hands a series' data back: the pointer's time looks the bar up here.
  const byTime = useRef(new Map<number, Candle>());
  const [readout, setReadout] = useState<Readout | null>(null);
  // The library is imported dynamically, so the series does not exist on the
  // first render: this flips once it does, and the data effect waits for it.
  const [ready, setReady] = useState(false);

  // Build the chart once. `autoSize` makes a window resize redraw it without a
  // A page can scope its own palette to its own block (Dashboard 2 does), which
  // the canvas has to be drawn in; and switching style from the edit panel must
  // repaint it, so the scope is watched and the chart rebuilt when it changes.
  const [scoped, setScoped] = useState(false);
  useEffect(() => {
    const el = container.current;
    const page = el?.closest("[data-dashboard-style]") ?? null;
    if (!el) return;
    const read = () => setScoped(!!el.closest(".dash2"));
    read();
    if (!page) return;
    const observer = new MutationObserver(read);
    observer.observe(page, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // reload, and the container's height is the page's business, not the chart's.
  useEffect(() => {
    let cancelled = false;
    let chart: import("lightweight-charts").IChartApi | null = null;

    import("lightweight-charts").then((mod) => {
      if (cancelled || !container.current) return;
      const colors = getThemeColorsFor(container.current);
      chart = mod.createChart(container.current, {
        autoSize: true,
        layout: {
          background: { type: mod.ColorType.Solid, color: colors.bg },
          textColor: colors.text,
          attributionLogo: false,
        },
        grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
        crosshair: { mode: mod.CrosshairMode.Normal },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
        localization: { priceFormatter: (price: number) => formatPrice(price) },
      });
      chartRef.current = chart;

      candlesRef.current = chart.addSeries(mod.CandlestickSeries, {
        upColor: colors.up,
        downColor: colors.down,
        wickUpColor: colors.up,
        wickDownColor: colors.down,
        borderVisible: false,
      });

      // The volume strip shares the x-axis in a pane of its own: cheap, and it
      // never squeezes the candles.
      volumeRef.current = chart.addSeries(
        mod.HistogramSeries,
        { priceFormat: { type: "volume" }, priceScaleId: "", lastValueVisible: false, priceLineVisible: false },
        1,
      );
      // A short strip for the volume pane; older builds without panes just keep
      // one, which is harmless.
      (chart.panes?.() ?? [])[1]?.setHeight(90);
      setReady(true);

      // The crosshair readout: the bar under the pointer, or nothing on leave.
      chart.subscribeCrosshairMove((param) => {
        // TEMP DEBUG
        (window as unknown as Record<string, unknown>).__cross =
          ((window as unknown as Record<string, number>).__cross ?? 0) + 1;
        (window as unknown as Record<string, unknown>).__lastParam = {
          time: param.time,
          point: param.point ? true : false,
          sized: byTime.current.size,
        };
        if (!param.time || !param.point) {
          setReadout(null);
          return;
        }
        const time = Number(param.time);
        const bar = byTime.current.get(time);
        if (!bar) {
          setReadout(null);
          return;
        }
        setReadout({
          time,
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
        });
      });
    });

    return () => {
      cancelled = true;
      chart?.remove();
      chartRef.current = null;
      candlesRef.current = null;
      volumeRef.current = null;
      priceLine.current = null;
      setReady(false);
    };
  }, [scoped]);

  // One series per market/timeframe: the data, its volume, and the last-price line.
  useEffect(() => {
    const series = candlesRef.current;
    const volume = volumeRef.current;
    if (!ready || !series || candles.length === 0) return;
    const colors = getThemeColorsFor(container.current);
    byTime.current = new Map(candles.map((candle) => [candle.time, candle]));

    series.setData(
      candles.map((candle) => ({
        time: candle.time as import("lightweight-charts").UTCTimestamp,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );
    volume?.setData(
      candles.map((candle) => ({
        time: candle.time as import("lightweight-charts").UTCTimestamp,
        value: candle.volume,
        color: candle.close >= candle.open ? `${colors.up}55` : `${colors.down}55`,
      })),
    );

    if (priceLine.current) series.removePriceLine(priceLine.current);
    const last = candles[candles.length - 1];
    priceLine.current = series.createPriceLine({
      price: last.close,
      color: colors.text,
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: "",
    });

    chartRef.current?.timeScale().fitContent();
    setReadout(null);
  }, [candles, seriesKey, ready, scoped]);

  return (
    <div className="relative h-full min-h-[320px] w-full">
      <div ref={container} role="img" aria-label={label} className="h-full w-full" />
      {readout && (
        <div
          data-testid="ohlc-readout"
          className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-x-3 gap-y-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-2 py-1 text-[11.5px] tabular-nums text-[var(--color-text)]"
        >
          <span className="text-[var(--color-text-muted)]">{stamp(readout.time)}</span>
          <span>
            <span className="text-[var(--color-text-muted)]">O </span>
            {formatPrice(readout.open)}
          </span>
          <span>
            <span className="text-[var(--color-text-muted)]">H </span>
            {formatPrice(readout.high)}
          </span>
          <span>
            <span className="text-[var(--color-text-muted)]">L </span>
            {formatPrice(readout.low)}
          </span>
          <span>
            <span className="text-[var(--color-text-muted)]">C </span>
            {formatPrice(readout.close)}
          </span>
        </div>
      )}
    </div>
  );
}
