/** The crafts you have made, and which of them stand on the keepsake shelf. */
import { CRAFT_LIMITS } from '../config/crafts.js';
import { craftModel } from './craft-models.js';
import { deliverFurniture } from '../house/decorating.js';
import { flatten } from '../house/room-builder.js';
import { savedGame } from '../save/game-save.js';
import { roomState } from '../state/room-state.js';

export const SHELF_KEY = 'keepsakes';
const PLACES = { perRow: 3, gap: 0.46, firstY: 0.47, rowHeight: 0.5 };

const isValidCraft = (craft) =>
  craft && Array.isArray(craft.c) && Array.isArray(craft.n) && Array.isArray(craft.a) && craft.c.length > 0;

/** Newest first. */
export function keptCrafts() {
  if (!Array.isArray(savedGame.crafts)) savedGame.crafts = [];
  return savedGame.crafts.filter(isValidCraft);
}

const shownCrafts = () =>
  keptCrafts()
    .filter((craft) => craft.on)
    .slice(0, CRAFT_LIMITS.onShelf);

/** Fills a shelf model with whatever is on show. */
export function stockShelf(holder) {
  flatten(holder);
  holder.clear();
  shownCrafts().forEach((craft, i) => {
    const model = craftModel(craft);
    const row = Math.floor(i / PLACES.perRow);
    model.position.set(
      ((i % PLACES.perRow) - 1) * PLACES.gap,
      PLACES.firstY + (2 - row) * PLACES.rowHeight,
      0.02,
    );
    holder.add(model);
  });
}

export function restockShelves() {
  for (const item of roomState.items) if (item.k === SHELF_KEY) stockShelf(item.o.userData.holder);
}

export const ownsShelf = () =>
  savedGame.store[SHELF_KEY] > 0 ||
  Object.values(savedGame.homes).some((home) => home.it.some(([key]) => key === SHELF_KEY));

/** Keeps the newest. When there are too many, one that is in storage goes first. */
function makeRoom(crafts) {
  while (crafts.length > CRAFT_LIMITS.kept) {
    const stored = crafts.findLastIndex((craft) => !craft.on && !craft.at);
    crafts.splice(stored > 0 ? stored : crafts.length - 1, 1);
  }
  return crafts;
}

/** Puts a new craft in storage. The first one comes with a keepsake shelf. */
export function keepCraft(craft) {
  const isFirst = !keptCrafts().length && !ownsShelf();
  savedGame.crafts = makeRoom([craft, ...keptCrafts()]);
  if (isFirst) deliverFurniture(SHELF_KEY);
}

/** Puts a craft on the keepsake shelf. Returns false when the shelf is full. */
export function showOnShelf(craft) {
  if (!craft.on && shownCrafts().length >= CRAFT_LIMITS.onShelf) return false;
  craft.on = 1;
  restockShelves();
  return true;
}

/** Takes a craft off the keepsake shelf, or puts it there. Returns false when the shelf is full. */
export function toggleOnShelf(craft) {
  if (!craft.on) return showOnShelf(craft);
  craft.on = 0;
  restockShelves();
  return true;
}
