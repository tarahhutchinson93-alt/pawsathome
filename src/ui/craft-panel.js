/** Choosing what to make from a paw print or nose print, and looking back at what you made. */
import { sound } from '../audio/sound-effects.js';
import { CRAFT_BASES, CRAFT_LIMITS, CRAFT_OBJECTS, CRAFT_PAINTS } from '../config/crafts.js';
import { byId } from '../core/helpers.js';
import { ART_SIZE, DESIGNS, craftTitle, drawCraft } from '../crafts/designs.js';
import { whereIs } from '../crafts/display.js';
import { keptCrafts, ownsShelf, toggleOnShelf } from '../crafts/keepsakes.js';
import { petsHere } from '../house/travel.js';
import { saveGame } from '../save/game-save.js';
import { craftOrder } from '../state/craft-order.js';
import { session } from '../state/session.js';
import { createElement } from './hud.js';
import { ICONS, svgIcon } from './icons.js';
import { chipRow, sectionHeading } from '../wardrobe/design-studio.js';

const HELPER_PAINT_STEP = 4;
const PRINT_KINDS = [
  ['paw', 'Paw print'],
  ['nose', 'Nose print'],
];

const animalOf = (pet) => (pet.model.cat ? 'cat' : 'dog');

export const craftHelper = () =>
  petsHere().find((pet) => pet.data.id === craftOrder.helperId && pet !== session.selectedPet) ?? null;

/** The craft as it stands in the panel. A second pet gets a paint color of its own. */
export function orderedCraft() {
  const helper = craftHelper();
  const makers = [session.selectedPet, helper].filter(Boolean);
  const paintIndex = CRAFT_PAINTS.indexOf(craftOrder.paint);
  return {
    o: craftOrder.object,
    d: craftOrder.design,
    k: craftOrder.kind,
    a: makers.map(animalOf),
    c: makers.map((_, i) => CRAFT_PAINTS[(paintIndex + i * HELPER_PAINT_STEP) % CRAFT_PAINTS.length]),
    n: makers.map((pet) => pet.data.name),
    b: craftOrder.base,
    u: Date.now(),
    on: 0,
    at: null,
  };
}

export function artCanvasFor(craft) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ART_SIZE;
  canvas.style.background = craft.b;
  drawCraft(canvas.getContext('2d'), craft);
  return canvas;
}

function swatches(name, colors, current, choose) {
  const row = createElement('div');
  row.className = 'sw wide';
  colors.forEach((shade, i) => {
    const button = createElement('button', null, () => choose(shade), current === shade);
    button.style.background = shade;
    button.setAttribute('aria-label', `${name} ${i + 1}`);
    row.append(button);
  });
  return [sectionHeading(name), row];
}

/** On and off the keepsake shelf. Everything else is under Decorate. */
function moveFromPanel(craft) {
  if (craft.at || !ownsShelf()) return 'Choose a place for it under Decorate, Crafts.';
  return toggleOnShelf(craft) ? '' : `The shelf holds ${CRAFT_LIMITS.onShelf}. Tap one to take it off first.`;
}

function gallery() {
  const crafts = keptCrafts();
  if (!crafts.length) return [];
  return [
    sectionHeading('Made so far'),
    ...crafts.map((craft) => {
      const button = createElement(
        'button',
        null,
        () => {
          byId('crN').textContent = moveFromPanel(craft);
          sound.pop();
          saveGame();
          drawCraftPanel();
        },
        Boolean(craft.on),
      );
      button.append(
        artCanvasFor(craft),
        document.createTextNode(craftTitle(craft)),
        createElement('span', whereIs(craft)),
      );
      return button;
    }),
  ];
}

function drawCraftPanel() {
  const set = (field) => (value) => {
    craftOrder[field] = value;
    if (!DESIGNS[craftOrder.kind][craftOrder.design]) craftOrder.design = 'print';
    sound.pop();
    drawCraftPanel();
  };
  const others = petsHere().filter((pet) => pet !== session.selectedPet && pet.root.visible);
  const designs = Object.entries(DESIGNS[craftOrder.kind]).map(([key, { name }]) => [key, name]);
  const body = byId('crB');
  const scroll = byId('crafts').firstElementChild.scrollTop;
  byId('crP').replaceChildren(artCanvasFor(orderedCraft()));
  body.replaceChildren(
    ...chipRow('Use a', PRINT_KINDS, craftOrder.kind, set('kind')),
    ...chipRow('Turn it into', designs, craftOrder.design, set('design')),
    ...chipRow('Put it on', CRAFT_OBJECTS, craftOrder.object, set('object')),
    ...swatches('Paint', CRAFT_PAINTS, craftOrder.paint, set('paint')),
    ...swatches('Background', CRAFT_BASES, craftOrder.base, set('base')),
    ...(others.length
      ? chipRow(
          'Make it together',
          [['', 'By themselves'], ...others.map((pet) => [pet.data.id, `With ${pet.data.name}`])],
          craftHelper() ? craftOrder.helperId : '',
          set('helperId'),
        )
      : []),
    ...gallery(),
  );
  byId('crafts').firstElementChild.scrollTop = scroll;
}

export function openCraftPanel() {
  craftOrder.isOpen = true;
  craftOrder.chosen = null;
  byId('crT').textContent = `Make something with ${session.selectedPet.data.name}`;
  byId('crN').textContent = '';
  byId('crafts').hidden = false;
  drawCraftPanel();
  byId('crafts').firstElementChild.scrollTop = 0;
}

export function closeCraftPanel() {
  craftOrder.isOpen = false;
  byId('crafts').hidden = true;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('crX').innerHTML = svgIcon(ICONS.x);
  byId('crX').onclick = closeCraftPanel;
  byId('crafts').onclick = (event) => {
    if (event.target === byId('crafts')) closeCraftPanel();
  };
  byId('crG').onclick = () => {
    craftOrder.chosen = orderedCraft();
    closeCraftPanel();
  };
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && craftOrder.isOpen) closeCraftPanel();
  });
}
