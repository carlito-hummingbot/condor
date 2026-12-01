/**
 * Dashboard > Charts: ten sample indicator cards under the main price chart.
 *
 * Each card zooms a short recent window of the same candles the main chart uses,
 * drawn as one SVG (no lightweight-charts). Readings are sample only; the chip
 * and caption follow the selected market and timeframe.
 */

import { useMemo, type ReactNode } from "react";

import {
  TIMEFRAME_LABEL,
  type Candle,
  type Timeframe,
} from "./marketData";

const UP = "var(--color-green)";
const DOWN = "var(--color-red)";
const MUTED = "var(--color-text-muted)";
const BORDER = "var(--color-border)";
const PRIMARY = "var(--color-primary)";

const DRAW_H = 220;
const DRAW_W = 400;

export type SignalBias = "bullish" | "bearish" | "neutral";

/** Theme tokens so Style 1/2, light, and colour-blind palettes still read. */
export const BIAS_COLOR: Record<SignalBias, string> = {
  bullish: "var(--color-green)",
  bearish: "var(--color-red)",
  neutral: "var(--color-warning)",
};

/**
 * Fixed chip label → bias. Contextual chips (Break, In pocket, Head and shoulders,
 * Retest) use the helpers below.
 */
export const FIXED_SIGNAL_BIAS: Readonly<Record<string, SignalBias>> = {
  Golden: "bullish",
  Death: "bearish",
  Oversold: "bullish",
  Overbought: "bearish",
  Mid: "neutral",
  "Up cross": "bullish",
  "Down cross": "bearish",
  Squeeze: "neutral",
  Outside: "neutral",
  "At support": "bullish",
  "At resistance": "bearish",
  Between: "neutral",
  Above: "bullish",
  Below: "bearish",
  "Above cloud": "bullish",
  "Below cloud": "bearish",
  "In cloud": "neutral",
  Triangle: "neutral",
  Sweep: "neutral",
};

/** Break: bullish when close is above the upper band, bearish below the lower. */
export function biasForBreak(close: number, upper: number, lower: number): SignalBias {
  if (close > upper) return "bullish";
  if (close < lower) return "bearish";
  return "neutral";
}

/** In pocket: bullish when the swing low comes first; bearish when the swing high does. Outside stays neutral. */
export function biasForInPocket(inPocket: boolean, swingHighFirst: boolean): SignalBias {
  if (!inPocket) return "neutral";
  return swingHighFirst ? "bearish" : "bullish";
}

/** Head and shoulders is bearish only after a neck break; Triangle stays neutral. */
export function biasForPattern(patternName: string, brokeNeck: boolean): SignalBias {
  if (patternName === "Head and shoulders" && brokeNeck) return "bearish";
  return "neutral";
}

/** Retest follows the impulse candle close; Sweep stays neutral. */
export function biasForOrderBlock(chip: string, impulseBullish: boolean): SignalBias {
  if (chip === "Sweep") return "neutral";
  return impulseBullish ? "bullish" : "bearish";
}

type Width = "wide" | "narrow";

interface CardModel {
  id: string;
  name: string;
  chip: string;
  bias: SignalBias;
  width: Width;
  caption: string;
  drawing: ReactNode;
}

function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

function ema(values: number[], period: number): number[] {
  const out: number[] = [];
  const k = 2 / (period + 1);
  let prev = values[0] ?? 0;
  for (let i = 0; i < values.length; i += 1) {
    prev = i === 0 ? values[i] : values[i] * k + prev * (1 - k);
    out.push(prev);
  }
  return out;
}

function rsiSeries(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i += 1) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i += 1) {
    const d = closes[i] - closes[i - 1];
    const g = d > 0 ? d : 0;
    const l = d < 0 ? -d : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function sliceWindow<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  return items.slice(items.length - count);
}

function scaleY(min: number, max: number, pad = 0.08) {
  const span = Math.max(max - min, Number.EPSILON);
  const lo = min - span * pad;
  const hi = max + span * pad;
  const range = hi - lo;
  return (v: number, top: number, height: number) => top + ((hi - v) / range) * height;
}

function pathFrom(values: (number | null)[], xAt: (i: number) => number, yAt: (v: number) => number): string {
  let d = "";
  let started = false;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v == null) continue;
    const cmd = started ? "L" : "M";
    d += `${cmd}${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)} `;
    started = true;
  }
  return d.trim();
}

function candlePath(
  candles: readonly Candle[],
  xAt: (i: number) => number,
  yAt: (v: number) => number,
  barW: number,
): ReactNode {
  return candles.map((c, i) => {
    const x = xAt(i);
    const up = c.close >= c.open;
    const color = up ? UP : DOWN;
    const bodyTop = yAt(Math.max(c.open, c.close));
    const bodyBot = yAt(Math.min(c.open, c.close));
    const h = Math.max(bodyBot - bodyTop, 1);
    return (
      <g key={i}>
        <line x1={x} x2={x} y1={yAt(c.high)} y2={yAt(c.low)} stroke={color} strokeWidth="1" />
        <rect x={x - barW / 2} y={bodyTop} width={barW} height={h} fill={color} />
      </g>
    );
  });
}

function Frame({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${DRAW_W} ${DRAW_H}`}
      className="h-full w-full"
      role="img"
      aria-label={label}
      data-indicator-drawing=""
    >
      {children}
    </svg>
  );
}

function Chip({ label, bias }: { label: string; bias: SignalBias }) {
  return (
    <span
      data-bias={bias}
      className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide"
      style={{ color: BIAS_COLOR[bias] }}
    >
      {label}
    </span>
  );
}

function CardShell({
  name,
  chip,
  bias,
  width,
  caption,
  children,
}: {
  name: string;
  chip: string;
  bias: SignalBias;
  width: Width;
  caption: string;
  children: ReactNode;
}) {
  const basis = width === "wide" ? "flex-[1_1_22rem]" : "flex-[1_1_16rem]";
  return (
    <article
      data-dash-card=""
      data-indicator-card={name}
      className={`${basis} min-w-0 max-w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-3`}
    >
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[12.5px] font-semibold tracking-tight text-[var(--color-text)]">{name}</h3>
        <Chip label={chip} bias={bias} />
      </header>
      <div className="min-h-[220px] h-[220px] w-full overflow-hidden rounded-md border border-[var(--color-border)]/60 bg-[var(--color-bg)]/40">
        {children}
      </div>
      <p className="mt-2 text-[11.5px] leading-snug text-[var(--color-text-muted)]">{caption}</p>
    </article>
  );
}

function buildCards(candles: readonly Candle[], market: string, timeframe: Timeframe): CardModel[] {
  const tf = TIMEFRAME_LABEL[timeframe];
  const closes = candles.map((c) => c.close);
  const n = candles.length;

  // 1. Golden / death cross — 50 and 200 on this timeframe.
  const ma50 = sma(closes, 50);
  const ma200 = sma(closes, 200);
  let crossAt = -1;
  let golden = false;
  for (let i = 1; i < n; i += 1) {
    const a0 = ma50[i - 1];
    const b0 = ma200[i - 1];
    const a1 = ma50[i];
    const b1 = ma200[i];
    if (a0 == null || b0 == null || a1 == null || b1 == null) continue;
    if ((a0 - b0) * (a1 - b1) <= 0 && a1 !== b1) {
      crossAt = i;
      golden = a1 > b1;
    }
  }
  const last50 = ma50[n - 1];
  const last200 = ma200[n - 1];
  if (crossAt < 0) {
    golden = (last50 ?? 0) >= (last200 ?? 0);
    crossAt = Math.max(n - 30, 200);
  }
  const crossStart = Math.max(0, Math.min(crossAt - 24, n - 48));
  const crossEnd = Math.min(n, crossStart + 48);
  const crossCandles = candles.slice(crossStart, crossEnd);
  const crossMa50 = ma50.slice(crossStart, crossEnd);
  const crossMa200 = ma200.slice(crossStart, crossEnd);
  const crossMin = Math.min(...crossCandles.flatMap((c) => [c.low, ...[crossMa50, crossMa200].flat().filter((v): v is number => v != null)]));
  const crossMax = Math.max(...crossCandles.flatMap((c) => [c.high, ...[crossMa50, crossMa200].flat().filter((v): v is number => v != null)]));
  const yCross = scaleY(crossMin, crossMax);
  const xCross = (i: number) => 8 + (i / Math.max(crossCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWCross = Math.max(2, (DRAW_W - 16) / crossCandles.length * 0.55);

  // 2. RSI — last 40 readings.
  const rsiAll = rsiSeries(closes);
  const rsiWin = sliceWindow(rsiAll.filter((v): v is number => v != null), 40);
  const rsiLast = rsiWin[rsiWin.length - 1] ?? 50;
  const rsiChip = rsiLast >= 70 ? "Overbought" : rsiLast <= 30 ? "Oversold" : "Mid";
  const xRsi = (i: number) => 8 + (i / Math.max(rsiWin.length - 1, 1)) * (DRAW_W - 16);
  const yRsi = (v: number) => 12 + ((100 - v) / 100) * (DRAW_H - 28);

  // 3. MACD
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signal = ema(macdLine, 9);
  const hist = macdLine.map((v, i) => v - signal[i]);
  const macdStart = Math.max(0, n - 48);
  const macdHist = hist.slice(macdStart);
  const macdL = macdLine.slice(macdStart);
  const macdS = signal.slice(macdStart);
  let macdCross = "Up cross";
  for (let i = 1; i < macdL.length; i += 1) {
    if ((macdL[i - 1] - macdS[i - 1]) * (macdL[i] - macdS[i]) <= 0) {
      macdCross = macdL[i] >= macdS[i] ? "Up cross" : "Down cross";
    }
  }
  const macdExt = Math.max(...macdHist.map(Math.abs), ...macdL.map(Math.abs), ...macdS.map(Math.abs), Number.EPSILON);
  const yMacd = (v: number) => DRAW_H / 2 - (v / macdExt) * (DRAW_H * 0.38);
  const xMacd = (i: number) => 8 + (i / Math.max(macdHist.length - 1, 1)) * (DRAW_W - 16);
  const barWMacd = Math.max(2, (DRAW_W - 16) / macdHist.length * 0.6);

  // 4. Bollinger — last 50
  const bbPeriod = 20;
  const mid = sma(closes, bbPeriod);
  const bbWin = 50;
  const bbStart = Math.max(bbPeriod, n - bbWin);
  const bbCandles = candles.slice(bbStart);
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];
  for (let i = 0; i < n; i += 1) {
    if (mid[i] == null || i < bbPeriod - 1) {
      upper.push(null);
      lower.push(null);
      continue;
    }
    let sq = 0;
    for (let j = i - bbPeriod + 1; j <= i; j += 1) sq += (closes[j] - mid[i]!) ** 2;
    const sd = Math.sqrt(sq / bbPeriod);
    upper.push(mid[i]! + 2 * sd);
    lower.push(mid[i]! - 2 * sd);
  }
  const uWin = upper.slice(bbStart);
  const lWin = lower.slice(bbStart);
  const mWin = mid.slice(bbStart);
  const widths = uWin.map((u, i) => (u != null && lWin[i] != null ? u - lWin[i]! : null));
  const avgW =
    widths.filter((v): v is number => v != null).reduce((a, b) => a + b, 0) /
    Math.max(widths.filter((v): v is number => v != null).length, 1);
  const lastU = uWin[uWin.length - 1];
  const lastL = lWin[lWin.length - 1];
  const lastC = bbCandles[bbCandles.length - 1]?.close ?? 0;
  const lastWidth = widths[widths.length - 1] ?? avgW;
  const broke = lastU != null && lastL != null && (lastC > lastU || lastC < lastL);
  const squeeze = !broke && lastWidth < avgW * 0.85;
  const bbChip = broke ? "Break" : squeeze ? "Squeeze" : "Squeeze";
  const bbBias: SignalBias = broke
    ? biasForBreak(lastC, lastU ?? lastC, lastL ?? lastC)
    : "neutral";
  const bbMin = Math.min(...bbCandles.map((c) => c.low), ...lWin.filter((v): v is number => v != null));
  const bbMax = Math.max(...bbCandles.map((c) => c.high), ...uWin.filter((v): v is number => v != null));
  const yBb = scaleY(bbMin, bbMax);
  const xBb = (i: number) => 8 + (i / Math.max(bbCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWBb = Math.max(2, (DRAW_W - 16) / bbCandles.length * 0.55);

  // 5. Fibonacci — last swing in 60 bars
  const fibCandles = sliceWindow(candles, 60);
  let swingHi = fibCandles[0];
  let swingLo = fibCandles[0];
  for (const c of fibCandles) {
    if (c.high > swingHi.high) swingHi = c;
    if (c.low < swingLo.low) swingLo = c;
  }
  const hiFirst = fibCandles.indexOf(swingHi) < fibCandles.indexOf(swingLo);
  const top = Math.max(swingHi.high, swingLo.high);
  const bot = Math.min(swingHi.low, swingLo.low);
  const span = top - bot;
  const lvl618 = hiFirst ? top - span * 0.618 : bot + span * 0.618;
  const lvl65 = hiFirst ? top - span * 0.65 : bot + span * 0.65;
  const pocketLo = Math.min(lvl618, lvl65);
  const pocketHi = Math.max(lvl618, lvl65);
  const fibLast = fibCandles[fibCandles.length - 1].close;
  const fibInPocket = fibLast >= pocketLo && fibLast <= pocketHi;
  const fibChip = fibInPocket ? "In pocket" : "Outside";
  const fibBias = biasForInPocket(fibInPocket, hiFirst);
  const yFib = scaleY(bot, top);
  const xFib = (i: number) => 8 + (i / Math.max(fibCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWFib = Math.max(2, (DRAW_W - 16) / fibCandles.length * 0.55);

  // 6. Support / resistance — three zones from recent pivots
  const srCandles = sliceWindow(candles, 55);
  const pivots = [...srCandles].sort((a, b) => b.high - a.high);
  const lows = [...srCandles].sort((a, b) => a.low - b.low);
  const res1 = pivots[0].high;
  const res2 = pivots[Math.min(3, pivots.length - 1)].high;
  const sup1 = lows[0].low;
  const zones = [
    { lo: res1 * 0.997, hi: res1 * 1.003, kind: "res" as const },
    { lo: res2 * 0.997, hi: res2 * 1.003, kind: "res" as const },
    { lo: sup1 * 0.997, hi: sup1 * 1.003, kind: "sup" as const },
  ];
  const srLast = srCandles[srCandles.length - 1].close;
  let srChip = "Between";
  for (const z of zones) {
    if (srLast >= z.lo && srLast <= z.hi) {
      srChip = z.kind === "sup" ? "At support" : "At resistance";
      break;
    }
  }
  if (srChip === "Between") {
    if (Math.abs(srLast - sup1) / srLast < 0.004) srChip = "At support";
    else if (Math.abs(srLast - res1) / srLast < 0.004) srChip = "At resistance";
  }
  const srMin = Math.min(...srCandles.map((c) => c.low), sup1);
  const srMax = Math.max(...srCandles.map((c) => c.high), res1);
  const ySr = scaleY(srMin, srMax);
  const xSr = (i: number) => 8 + (i / Math.max(srCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWSr = Math.max(2, (DRAW_W - 16) / srCandles.length * 0.55);

  // 7. VWAP — volume-weighted from window start
  const vwapCandles = sliceWindow(candles, 48);
  let cumPv = 0;
  let cumV = 0;
  const vwapLine: number[] = [];
  for (const c of vwapCandles) {
    const typical = (c.high + c.low + c.close) / 3;
    cumPv += typical * c.volume;
    cumV += c.volume;
    vwapLine.push(cumPv / Math.max(cumV, Number.EPSILON));
  }
  const vwapLast = vwapLine[vwapLine.length - 1];
  const vwapChip = vwapCandles[vwapCandles.length - 1].close >= vwapLast ? "Above" : "Below";
  const vwapMin = Math.min(...vwapCandles.map((c) => c.low), ...vwapLine);
  const vwapMax = Math.max(...vwapCandles.map((c) => c.high), ...vwapLine);
  const yVwap = scaleY(vwapMin, vwapMax);
  const xVwap = (i: number) => 8 + (i / Math.max(vwapCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWVwap = Math.max(2, (DRAW_W - 16) / vwapCandles.length * 0.55);

  // 8. Ichimoku — simplified cloud (span A/B) on last 60
  const ichiPeriod = 9;
  const ichiCandles = sliceWindow(candles, 60);
  const ichiCloses = ichiCandles.map((c) => c.close);
  const tenkan = sma(
    ichiCandles.map((c) => (c.high + c.low) / 2),
    ichiPeriod,
  );
  const kijun = sma(
    ichiCandles.map((c) => (c.high + c.low) / 2),
    26,
  );
  const spanA: (number | null)[] = tenkan.map((t, i) =>
    t != null && kijun[i] != null ? (t + kijun[i]!) / 2 : null,
  );
  const spanB = sma(
    ichiCandles.map((c) => (c.high + c.low) / 2),
    52,
  );
  const lastPrice = ichiCloses[ichiCloses.length - 1];
  const lastA = spanA[spanA.length - 1];
  const lastB = spanB[spanB.length - 1];
  const cloudTop = Math.max(lastA ?? lastPrice, lastB ?? lastPrice);
  const cloudBot = Math.min(lastA ?? lastPrice, lastB ?? lastPrice);
  const ichiChip =
    lastPrice > cloudTop ? "Above cloud" : lastPrice < cloudBot ? "Below cloud" : "In cloud";
  const ichiMin = Math.min(
    ...ichiCandles.map((c) => c.low),
    ...spanA.filter((v): v is number => v != null),
    ...spanB.filter((v): v is number => v != null),
  );
  const ichiMax = Math.max(
    ...ichiCandles.map((c) => c.high),
    ...spanA.filter((v): v is number => v != null),
    ...spanB.filter((v): v is number => v != null),
  );
  const yIchi = scaleY(ichiMin, ichiMax);
  const xIchi = (i: number) => 8 + (i / Math.max(ichiCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWIchi = Math.max(2, (DRAW_W - 16) / ichiCandles.length * 0.5);
  const cloudPath = (() => {
    const ptsA: string[] = [];
    const ptsB: string[] = [];
    for (let i = 0; i < ichiCandles.length; i += 1) {
      if (spanA[i] == null || spanB[i] == null) continue;
      ptsA.push(`${xIchi(i).toFixed(1)},${yIchi(spanA[i]!, 12, DRAW_H - 24).toFixed(1)}`);
      ptsB.push(`${xIchi(i).toFixed(1)},${yIchi(spanB[i]!, 12, DRAW_H - 24).toFixed(1)}`);
    }
    if (ptsA.length < 2) return "";
    return `M${ptsA[0]} L${ptsA.slice(1).join(" L")} L${ptsB.reverse().join(" L")} Z`;
  })();

  // 9. Chart pattern — head and shoulders silhouette on recent highs
  const patCandles = sliceWindow(candles, 45);
  const third = Math.floor(patCandles.length / 3);
  const left = patCandles.slice(0, third);
  const midP = patCandles.slice(third, third * 2);
  const right = patCandles.slice(third * 2);
  const leftShoulder = Math.max(...left.map((c) => c.high));
  const head = Math.max(...midP.map((c) => c.high));
  const rightShoulder = Math.max(...right.map((c) => c.high));
  const neck = Math.min(
    ...patCandles.slice(Math.floor(third * 0.7), Math.floor(third * 2.3)).map((c) => c.low),
  );
  const brokeNeck = patCandles[patCandles.length - 1].close < neck;
  const patternName = head > leftShoulder && head > rightShoulder ? "Head and shoulders" : "Triangle";
  const patChip = patternName;
  const patBias = biasForPattern(patternName, brokeNeck);
  const patMin = Math.min(...patCandles.map((c) => c.low), neck);
  const patMax = Math.max(...patCandles.map((c) => c.high), head);
  const yPat = scaleY(patMin, patMax);
  const xPat = (i: number) => 8 + (i / Math.max(patCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWPat = Math.max(2, (DRAW_W - 16) / patCandles.length * 0.55);
  const lsIdx = left.reduce((best, c, i) => (c.high >= left[best].high ? i : best), 0);
  const hIdx = third + midP.reduce((best, c, i) => (c.high >= midP[best].high ? i : best), 0);
  const rsIdx = third * 2 + right.reduce((best, c, i) => (c.high >= right[best].high ? i : best), 0);

  // 10. Order block — shaded zone + retest
  const obCandles = sliceWindow(candles, 50);
  const impulseIdx = obCandles.reduce((best, c, i) => {
    const range = c.high - c.low;
    const bestRange = obCandles[best].high - obCandles[best].low;
    return range > bestRange ? i : best;
  }, Math.floor(obCandles.length * 0.35));
  const impulse = obCandles[impulseIdx];
  const bullish = impulse.close >= impulse.open;
  const zoneLo = Math.min(impulse.open, impulse.close);
  const zoneHi = Math.max(impulse.open, impulse.close);
  const after = obCandles.slice(impulseIdx + 1);
  const retested = after.some((c) => c.low <= zoneHi && c.high >= zoneLo);
  const swept = after.some((c) => (bullish ? c.low < zoneLo : c.high > zoneHi));
  const obChip = swept && !retested ? "Sweep" : "Retest";
  const obBias = biasForOrderBlock(obChip, bullish);
  const obMin = Math.min(...obCandles.map((c) => c.low), zoneLo);
  const obMax = Math.max(...obCandles.map((c) => c.high), zoneHi);
  const yOb = scaleY(obMin, obMax);
  const xOb = (i: number) => 8 + (i / Math.max(obCandles.length - 1, 1)) * (DRAW_W - 16);
  const barWOb = Math.max(2, (DRAW_W - 16) / obCandles.length * 0.55);

  return [
    {
      id: "cross",
      name: "Golden / death cross",
      chip: golden ? "Golden" : "Death",
      bias: golden ? FIXED_SIGNAL_BIAS.Golden : FIXED_SIGNAL_BIAS.Death,
      width: "wide",
      caption: `${market} · ${tf} · 50 and 200 averages on this timeframe, window around the latest cross.`,
      drawing: (
        <Frame label={`${market} golden or death cross on ${tf}`}>
          {candlePath(crossCandles, xCross, (v) => yCross(v, 12, DRAW_H - 24), barWCross)}
          <path
            d={pathFrom(crossMa50, xCross, (v) => yCross(v, 12, DRAW_H - 24))}
            fill="none"
            stroke={PRIMARY}
            strokeWidth="1.8"
          />
          <path
            d={pathFrom(crossMa200, xCross, (v) => yCross(v, 12, DRAW_H - 24))}
            fill="none"
            stroke={MUTED}
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />
        </Frame>
      ),
    },
    {
      id: "rsi",
      name: "RSI",
      chip: rsiChip,
      bias: FIXED_SIGNAL_BIAS[rsiChip],
      width: "narrow",
      caption: `${market} · ${tf} · Oscillator only, bands at 30 and 70.`,
      drawing: (
        <Frame label={`${market} RSI on ${tf}`}>
          <rect x="8" y={yRsi(70)} width={DRAW_W - 16} height={yRsi(30) - yRsi(70)} fill={PRIMARY} opacity="0.08" />
          <line x1="8" x2={DRAW_W - 8} y1={yRsi(70)} y2={yRsi(70)} stroke={BORDER} strokeDasharray="3 3" />
          <line x1="8" x2={DRAW_W - 8} y1={yRsi(30)} y2={yRsi(30)} stroke={BORDER} strokeDasharray="3 3" />
          <line x1="8" x2={DRAW_W - 8} y1={yRsi(50)} y2={yRsi(50)} stroke={BORDER} opacity="0.5" />
          <path
            d={pathFrom(rsiWin, xRsi, yRsi)}
            fill="none"
            stroke={rsiLast >= 70 ? DOWN : rsiLast <= 30 ? UP : PRIMARY}
            strokeWidth="2"
          />
        </Frame>
      ),
    },
    {
      id: "macd",
      name: "MACD",
      chip: macdCross,
      bias: FIXED_SIGNAL_BIAS[macdCross],
      width: "narrow",
      caption: `${market} · ${tf} · Histogram and the two lines at the last crossover.`,
      drawing: (
        <Frame label={`${market} MACD on ${tf}`}>
          <line x1="8" x2={DRAW_W - 8} y1={DRAW_H / 2} y2={DRAW_H / 2} stroke={BORDER} />
          {macdHist.map((h, i) => (
            <rect
              key={i}
              x={xMacd(i) - barWMacd / 2}
              y={h >= 0 ? yMacd(h) : DRAW_H / 2}
              width={barWMacd}
              height={Math.max(Math.abs(yMacd(h) - DRAW_H / 2), 1)}
              fill={h >= 0 ? UP : DOWN}
              opacity="0.75"
            />
          ))}
          <path d={pathFrom(macdL, xMacd, yMacd)} fill="none" stroke={PRIMARY} strokeWidth="1.8" />
          <path d={pathFrom(macdS, xMacd, yMacd)} fill="none" stroke={MUTED} strokeWidth="1.6" />
        </Frame>
      ),
    },
    {
      id: "bollinger",
      name: "Bollinger Bands",
      chip: bbChip,
      bias: bbBias,
      width: "wide",
      caption: `${market} · ${tf} · Bands pinch, then a close outside. Squeeze does not claim a direction.`,
      drawing: (
        <Frame label={`${market} Bollinger Bands on ${tf}`}>
          <path
            d={(() => {
              const top = pathFrom(uWin, xBb, (v) => yBb(v, 12, DRAW_H - 24));
              const bot = [...lWin]
                .map((v, i) => (v == null ? null : { i, v }))
                .filter((p): p is { i: number; v: number } => p != null)
                .reverse();
              if (!top || bot.length === 0) return "";
              let d = top;
              for (const p of bot) {
                d += ` L${xBb(p.i).toFixed(1)} ${yBb(p.v, 12, DRAW_H - 24).toFixed(1)}`;
              }
              return d + " Z";
            })()}
            fill={PRIMARY}
            opacity="0.12"
            stroke="none"
          />
          <path d={pathFrom(uWin, xBb, (v) => yBb(v, 12, DRAW_H - 24))} fill="none" stroke={MUTED} strokeWidth="1.2" />
          <path d={pathFrom(lWin, xBb, (v) => yBb(v, 12, DRAW_H - 24))} fill="none" stroke={MUTED} strokeWidth="1.2" />
          <path d={pathFrom(mWin, xBb, (v) => yBb(v, 12, DRAW_H - 24))} fill="none" stroke={PRIMARY} strokeWidth="1.4" strokeDasharray="3 2" />
          {candlePath(bbCandles, xBb, (v) => yBb(v, 12, DRAW_H - 24), barWBb)}
        </Frame>
      ),
    },
    {
      id: "fibonacci",
      name: "Fibonacci",
      chip: fibChip,
      bias: fibBias,
      width: "narrow",
      caption: `${market} · ${tf} · Last swing with the 0.618 to 0.65 pocket shaded.`,
      drawing: (
        <Frame label={`${market} Fibonacci pocket on ${tf}`}>
          <rect
            x="8"
            y={yFib(pocketHi, 12, DRAW_H - 24)}
            width={DRAW_W - 16}
            height={Math.max(yFib(pocketLo, 12, DRAW_H - 24) - yFib(pocketHi, 12, DRAW_H - 24), 2)}
            fill={PRIMARY}
            opacity="0.2"
          />
          <line x1="8" x2={DRAW_W - 8} y1={yFib(top, 12, DRAW_H - 24)} y2={yFib(top, 12, DRAW_H - 24)} stroke={BORDER} strokeDasharray="2 2" />
          <line x1="8" x2={DRAW_W - 8} y1={yFib(bot, 12, DRAW_H - 24)} y2={yFib(bot, 12, DRAW_H - 24)} stroke={BORDER} strokeDasharray="2 2" />
          {candlePath(fibCandles, xFib, (v) => yFib(v, 12, DRAW_H - 24), barWFib)}
        </Frame>
      ),
    },
    {
      id: "sr",
      name: "Support / resistance",
      chip: srChip,
      bias: FIXED_SIGNAL_BIAS[srChip],
      width: "narrow",
      caption: `${market} · ${tf} · Two or three horizontal zones and the last reaction.`,
      drawing: (
        <Frame label={`${market} support and resistance on ${tf}`}>
          {zones.map((z, i) => (
            <rect
              key={i}
              x="8"
              y={ySr(z.hi, 12, DRAW_H - 24)}
              width={DRAW_W - 16}
              height={Math.max(ySr(z.lo, 12, DRAW_H - 24) - ySr(z.hi, 12, DRAW_H - 24), 3)}
              fill={z.kind === "sup" ? UP : DOWN}
              opacity="0.18"
            />
          ))}
          {candlePath(srCandles, xSr, (v) => ySr(v, 12, DRAW_H - 24), barWSr)}
        </Frame>
      ),
    },
    {
      id: "vwap",
      name: "VWAP",
      chip: vwapChip,
      bias: FIXED_SIGNAL_BIAS[vwapChip],
      width: "narrow",
      caption: `${market} · ${tf} · Price against one average anchored at the start of this window.`,
      drawing: (
        <Frame label={`${market} VWAP on ${tf}`}>
          {candlePath(vwapCandles, xVwap, (v) => yVwap(v, 12, DRAW_H - 24), barWVwap)}
          <path
            d={pathFrom(vwapLine, xVwap, (v) => yVwap(v, 12, DRAW_H - 24))}
            fill="none"
            stroke={PRIMARY}
            strokeWidth="2"
          />
        </Frame>
      ),
    },
    {
      id: "ichimoku",
      name: "Ichimoku",
      chip: ichiChip,
      bias: FIXED_SIGNAL_BIAS[ichiChip],
      width: "wide",
      caption: `${market} · ${tf} · Cloud and price, enough to see above, inside, or below.`,
      drawing: (
        <Frame label={`${market} Ichimoku cloud on ${tf}`}>
          {cloudPath ? <path d={cloudPath} fill={PRIMARY} opacity="0.18" /> : null}
          {candlePath(ichiCandles, xIchi, (v) => yIchi(v, 12, DRAW_H - 24), barWIchi)}
          <path
            d={pathFrom(spanA, xIchi, (v) => yIchi(v, 12, DRAW_H - 24))}
            fill="none"
            stroke={UP}
            strokeWidth="1.2"
          />
          <path
            d={pathFrom(spanB, xIchi, (v) => yIchi(v, 12, DRAW_H - 24))}
            fill="none"
            stroke={DOWN}
            strokeWidth="1.2"
          />
        </Frame>
      ),
    },
    {
      id: "pattern",
      name: "Chart pattern",
      chip: patChip,
      bias: patBias,
      width: "wide",
      caption: `${market} · ${tf} · ${patternName}${brokeNeck ? " with a neckline break" : " forming on recent bars"}.`,
      drawing: (
        <Frame label={`${market} ${patternName} on ${tf}`}>
          {candlePath(patCandles, xPat, (v) => yPat(v, 12, DRAW_H - 24), barWPat)}
          <polyline
            points={`${xPat(lsIdx)},${yPat(leftShoulder, 12, DRAW_H - 24)} ${xPat(hIdx)},${yPat(head, 12, DRAW_H - 24)} ${xPat(rsIdx)},${yPat(rightShoulder, 12, DRAW_H - 24)}`}
            fill="none"
            stroke={PRIMARY}
            strokeWidth="2"
          />
          <line
            x1="8"
            x2={DRAW_W - 8}
            y1={yPat(neck, 12, DRAW_H - 24)}
            y2={yPat(neck, 12, DRAW_H - 24)}
            stroke={brokeNeck ? DOWN : MUTED}
            strokeDasharray="4 3"
            strokeWidth="1.5"
          />
        </Frame>
      ),
    },
    {
      id: "order-block",
      name: "Order block",
      chip: obChip,
      bias: obBias,
      width: "wide",
      caption: `${market} · ${tf} · One shaded zone and a small retest on the sample bars.`,
      drawing: (
        <Frame label={`${market} order block on ${tf}`}>
          <rect
            x={xOb(impulseIdx) - 4}
            y={yOb(zoneHi, 12, DRAW_H - 24)}
            width={Math.max(DRAW_W - xOb(impulseIdx) - 4, 40)}
            height={Math.max(yOb(zoneLo, 12, DRAW_H - 24) - yOb(zoneHi, 12, DRAW_H - 24), 4)}
            fill={bullish ? UP : DOWN}
            opacity="0.22"
          />
          {candlePath(obCandles, xOb, (v) => yOb(v, 12, DRAW_H - 24), barWOb)}
        </Frame>
      ),
    },
  ];
}

export function IndicatorCards({
  market,
  timeframe,
  candles,
}: {
  market: string;
  timeframe: Timeframe;
  candles: readonly Candle[];
}) {
  const cards = useMemo(
    () => buildCards(candles, market, timeframe),
    [candles, market, timeframe],
  );

  return (
    <div className="mt-3" data-testid="indicator-cards">
      <p className="mb-2.5 text-[11.5px] text-[var(--color-text-muted)]">
        Sample readings. Live indicators come later.
      </p>
      <div className="flex flex-wrap gap-3">
        {cards.map((card) => (
          <CardShell
            key={card.id}
            name={card.name}
            chip={card.chip}
            bias={card.bias}
            width={card.width}
            caption={card.caption}
          >
            {card.drawing}
          </CardShell>
        ))}
      </div>
    </div>
  );
}

export const INDICATOR_NAMES = [
  "Golden / death cross",
  "RSI",
  "MACD",
  "Bollinger Bands",
  "Fibonacci",
  "Support / resistance",
  "VWAP",
  "Ichimoku",
  "Chart pattern",
  "Order block",
] as const;
