/**
 * Colors out of the ordinary, for everything in the closet.
 * They go after an item's own colors, because saved outfits remember a color by its number.
 */
import { WARDROBE_ITEMS } from './base-items.js';

const WILD_COLORS = [
  ['#ff4fb8', '#5fe8ff', '#fff36b'],
  ['#8fff4a', '#7a3cff', '#ffffff'],
  ['#7a4cff', '#ffc93f', '#ff8ad8'],
  ['#12c8b8', '#ff7a4f', '#fff4e2'],
  ['#ff6a2f', '#3f5fff', '#ffe83f'],
  ['#a9b9ff', '#ff9fe0', '#9ff5d8'],
];

const isColor = (value) => /^#[0-9a-f]{3,8}$/i.test(value);

/** The same number of colors as the item has, and still one color where it only ever uses one. */
function recolor(item, wild) {
  const isOneColor = item.cols.every((colors) => colors.every((value) => value === colors[0]));
  return item.cols[0].map((value, i) => (isColor(value) ? wild[isOneColor ? 0 : i % wild.length] : value));
}

/** Runs once at start-up, after everything that adds clothes. */
export function setup() {
  for (const item of WARDROBE_ITEMS)
    if (Array.isArray(item.cols?.[0])) item.cols.push(...WILD_COLORS.map((wild) => recolor(item, wild)));
}
