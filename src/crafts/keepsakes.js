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

function restockShelves() {
  for (const item of roomState.items) if (item.k === SHELF_KEY) stockShelf(item.o.userData.holder);
}

const ownsShelf = () =>
  savedGame.store[SHELF_KEY] > 0 ||
  Object.values(savedGame.homes).some((home) => home.it.some(([key]) => key === SHELF_KEY));

/** Adds a craft. The first one comes with a shelf. Returns a sentence about where it went. */
export function keepCraft(craft) {
  const kept = [craft, ...keptCrafts()];
  if (kept.length > CRAFT_LIMITS.kept) kept.length = CRAFT_LIMITS.kept;
  kept
    .filter(({ on }) => on)
    .slice(CRAFT_LIMITS.onShelf)
    .forEach((oldest) => (oldest.on = 0));
  savedGame.crafts = kept;
  if (ownsShelf()) {
    restockShelves();
    return 'It’s on your keepsake shelf.';
  }
  return deliverFurniture(SHELF_KEY)
    ? 'Here’s a keepsake shelf to show it on.'
    : 'You also got a keepsake shelf. It’s in storage, under Decorate.';
}

/** Puts a craft on the shelf or takes it off. Returns false when the shelf is full. */
export function toggleOnShelf(craft) {
  if (!craft.on && shownCrafts().length >= CRAFT_LIMITS.onShelf) return false;
  craft.on = craft.on ? 0 : 1;
  restockShelves();
  return true;
}
