import svg2ttf from "svg2ttf";
import SvgPath from "svgpath";
import { codepoint, type DataModule } from "./build-core.js";

// Metrics of Mira Sans SemiBold, so the glyph sets as a letter beside it.
const UNITS_PER_EM = 1000;
const ASCENT = 960;
const DESCENT = -240;
const X_HEIGHT = 532;
const SIDE_BEARING = 76;
const ADVANCE = 1048;
// Placement of m.shard: font units per unit of the icons' 24 grid, then its left edge and the foot of its legs on that grid.
const GRID_UNIT = 56;
const LEFT = 4;
const BASELINE = 15.5;

export function miralabsMFont(data: DataModule): Uint8Array {
  const index = data.SYMBOLS.findIndex((s) => s.name === "m.shard");
  const d = new SvgPath(data.SYMBOLS[index]!.f!)
    .abs()
    .unarc()
    .matrix([GRID_UNIT, 0, 0, -GRID_UNIT, SIDE_BEARING - LEFT * GRID_UNIT, BASELINE * GRID_UNIT])
    .round(2)
    .toString();
  const unicode = `&#x${codepoint(index).slice(2)};`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="Miralabs M" horiz-adv-x="${ADVANCE}"><font-face font-family="Miralabs M" units-per-em="${UNITS_PER_EM}" ascent="${ASCENT}" descent="${DESCENT}" x-height="${X_HEIGHT}"/><missing-glyph horiz-adv-x="${ADVANCE}"/><glyph glyph-name="m.shard" unicode="${unicode}" horiz-adv-x="${ADVANCE}" d="${d}"/></font></defs></svg>`;
  return svg2ttf(svg, {
    ts: 0,
    copyright: "miralabs-tech",
    description: "The miralabs m, see LICENSE-BRANDS",
    url: "https://github.com/miralabs-tech/miralabs-icones",
  }).buffer;
}
