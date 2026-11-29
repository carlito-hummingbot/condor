/**
 * The layout for the Sentiments coin heatmap: a treemap, each coin a tile, the
 * tile's area its share of the total market cap.
 *
 * Squarified: coins go in size order, a row at a time, and a coin joins the
 * current row only while that keeps the row's tiles closer to square. Thin
 * slivers would hide the symbol on the smaller coins, which is the whole point
 * of a glanceable map. Fractions of the box (0 to 1) come back, so the caller
 * can place tiles at any width and height.
 */

export interface HeatItem {
  sym: string;
  /** Market cap in billions of dollars; only the shares matter. */
  mcapB: number;
  change24h: number;
}

export interface HeatTile extends HeatItem {
  x: number;
  y: number;
  w: number;
  h: number;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** How far from square a row of tiles would be, laid against `side`; shares, not dollars. */
function aspect(row: readonly number[], side: number): number {
  const total = sum(row);
  const largest = Math.max(...row);
  const smallest = Math.min(...row);
  return Math.max((side * side * largest) / (total * total), (total * total) / (side * side * smallest));
}

/** Tiles for the given coins, filling the unit box, biggest first. */
export function heatmapTiles(items: readonly HeatItem[]): HeatTile[] {
  const rest = [...items].sort((a, b) => b.mcapB - a.mcapB);
  const total = sum(rest.map((i) => i.mcapB)) || 1;
  // Work in shares of the unit box, so `side` and the areas are the same unit.
  const share = (item: HeatItem) => item.mcapB / total;
  const tiles: HeatTile[] = [];
  let x = 0;
  let y = 0;
  let w = 1;
  let h = 1;
  let start = 0;

  while (start < rest.length) {
    const side = Math.min(w, h);
    // Grow the row while doing so keeps its tiles squarer than before.
    const row = [share(rest[start])];
    let end = start + 1;
    while (end < rest.length) {
      const grown = [...row, share(rest[end])];
      if (aspect(grown, side) > aspect(row, side)) break;
      row.push(share(rest[end]));
      end += 1;
    }
    const rowShare = sum(row);
    if (w >= h) {
      // A column down the left edge: its width is the row's area over the box height.
      const dw = rowShare / h;
      let at = y;
      for (const item of rest.slice(start, end)) {
        const ih = share(item) / dw;
        tiles.push({ ...item, x, y: at, w: dw, h: ih });
        at += ih;
      }
      x += dw;
      w -= dw;
    } else {
      // A row across the top edge: its height is the row's area over the box width.
      const dh = rowShare / w;
      let at = x;
      for (const item of rest.slice(start, end)) {
        const iw = share(item) / dh;
        tiles.push({ ...item, x: at, y, w: iw, h: dh });
        at += iw;
      }
      y += dh;
      h -= dh;
    }
    start = end;
  }
  return tiles;
}
