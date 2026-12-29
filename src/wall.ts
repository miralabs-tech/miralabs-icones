/** Where each icon stands so that all of them, once each, draw the m of miralabs. One unit is one stroke of the m, which is 8 wide. */

export interface Cell {
  readonly x: number;
  readonly y: number;
}

export const M = "M0 4.75V0H2.25A2.25 2.25 0 0 1 4 .836A2.25 2.25 0 0 1 8 2.25V4.75H7V2.25A1.25 1.25 0 0 0 4.5 2.25V4.75H3.5V2.25A1.25 1.25 0 0 0 2.25 1H1V4.11ZM1 4.76V5.91L0 6.55V5.4Z";

const AREA = 19.11;
const HEIGHT = 6.55;
const SLOPE = 0.64;
const STEP = 0.0125;
/** Keeps the corner of an icon from crossing the cut of the foot. */
const SHY = 0.04;

const ring = (x: number, y: number, centre: number) => {
  const d = Math.hypot(x - centre, y - 2.25);
  return y <= 2.25 && d >= 1.25 && d <= 2.25;
};

/** M read as a test: stems, arches, the cut foot and the shard under it. */
function inside(x: number, y: number): boolean {
  const cut = y + SLOPE * x;
  if (x <= 1) return cut <= 4.75 - SHY || (cut >= 5.4 + SHY && cut <= HEIGHT - SHY);
  if (x <= 2.25) return y <= 1;
  if (y > 2.25) return y <= 4.75 && ((x >= 3.5 && x <= 4.5) || x >= 7);
  return x <= 4 ? ring(x, y, 2.25) : ring(x, y, 5.75);
}

interface Run {
  readonly from: number;
  readonly width: number;
  readonly y: number;
}

function runs(y: number): Run[] {
  const found: Run[] = [];
  let from: number | null = null;
  for (let i = 0; i <= 8 / STEP; i++) {
    const on = i < 8 / STEP && inside((i + 0.5) * STEP, y);
    if (on && from === null) from = i * STEP;
    if (!on && from !== null) {
      found.push({ from, width: i * STEP - from, y });
      from = null;
    }
  }
  return found;
}

const isStem = (r: Run) => Math.abs(r.width - 1) < 2 * STEP;

/**
 * Lines of icons, each run filled edge to edge. A stem is as many icons wide as the top bar is high, so both keep straight
 * sides; the widest runs, where one more or one less does not show, make the total exact for any count.
 */
export function wall(count: number): readonly Cell[] {
  const across = Math.round(Math.sqrt(count / AREA));
  const lay = (below: number) => {
    const pitch = (4.75 - 1) / below;
    const ys = [
      ...Array.from({ length: across }, (_, i) => (i + 0.5) / across),
      ...Array.from({ length: Math.round((HEIGHT - 1) / pitch) }, (_, i) => 1 + (i + 0.5) * pitch),
    ];
    const all = ys.flatMap(runs);
    const held = all.map((r) => Math.floor(r.width * across + (r.width < 1 ? 0.3 : 0.5)));
    return { all, held, missing: count - held.reduce((a, b) => a + b, 0) };
  };
  const { all, held, missing } = Array.from({ length: 4 * across }, (_, i) => lay(across + i)).reduce((a, b) => (Math.abs(b.missing) < Math.abs(a.missing) ? b : a));
  const widest = all.map((_, i) => i).filter((i) => !isStem(all[i] as Run)).sort((a, b) => (all[b] as Run).width - (all[a] as Run).width);
  for (let i = 0; i < Math.abs(missing); i++) held[widest[i % widest.length] as number]! += Math.sign(missing);
  return all.flatMap((r, i) => Array.from({ length: held[i] as number }, (_, k) => ({ x: r.from + ((k + 0.5) * r.width) / (held[i] as number), y: r.y })));
}
