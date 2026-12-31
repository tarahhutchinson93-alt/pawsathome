/** The Crafts tab under Decorate: everything you made, and where it should go. */
import { artCanvasFor } from './craft-panel.js';
import { createElement } from './hud.js';
import { sound } from '../audio/sound-effects.js';
import { CRAFT_LIMITS } from '../config/crafts.js';
import { byId } from '../core/helpers.js';
import { craftTitle } from '../crafts/designs.js';
import {
  displayedModel,
  hangOnWall,
  hasFurnitureSpot,
  isOnThisWall,
  moveOnWall,
  putInStorage,
  resizeOnWall,
  showCrafts,
  standOnFurniture,
  wallLimits,
  whereIs,
} from '../crafts/display.js';
import { keptCrafts, ownsShelf, showOnShelf } from '../crafts/keepsakes.js';
import * as THREE from 'three';
import { raycaster } from '../game/session.js';
import {
  decorDown,
  decorMove,
  decorNote,
  drawDecor,
  drawSelectionRing,
  dropItem,
  revertItem,
  canPlace,
} from '../house/decorating.js';
import { saveGame } from '../save/game-save.js';
import { decorator } from '../state/decorator.js';
import { roomState } from '../state/room-state.js';
import { clamp } from '../core/helpers.js';

const redraw = () => {
  sound.pop();
  drawDecor();
  saveGame();
};

function choose(craft) {
  if (decorator.selected && canPlace(decorator.selected)) revertItem(decorator.selected);
  decorator.selected = null;
  drawSelectionRing();
  decorator.craft = craft;
  redraw();
}

function drawActions() {
  const box = byId('dCraft');
  const { craft } = decorator;
  box.hidden = decorator.tab !== 'craft' || !craft;
  if (box.hidden) return;
  const act = (label, run) =>
    createElement('button', label, () => {
      const note = run();
      redraw();
      if (note) decorNote(note);
    });
  const isWall = isOnThisWall(craft);
  const isStored = !craft.on && !craft.at;
  const actions = [
    isWall
      ? act('Change size', () => (resizeOnWall(craft) ? '' : 'No room for that size here'))
      : act('Hang on the wall', () => (hangOnWall(craft) ? 'Drag it to move it' : 'This wall is full')),
    act(craft.at && !isWall ? 'Next spot' : 'Put on a shelf', () => {
      if (!hasFurnitureSpot()) return 'Add a craft shelf first, under Furniture';
      const name = standOnFurniture(craft);
      return name ? `On the ${name.toLowerCase()}` : 'Every spot is taken. Add another craft shelf';
    }),
  ];
  if (ownsShelf() && !craft.on)
    actions.push(
      act('Keepsake shelf', () => {
        craft.at = null;
        const hasFitted = showOnShelf(craft);
        showCrafts();
        return hasFitted ? '' : `The shelf holds ${CRAFT_LIMITS.onShelf}`;
      }),
    );
  if (!isStored) actions.push(act('Put in storage', () => putInStorage(craft)));
  const row = createElement('div');
  row.className = 'acts';
  row.append(...actions);
  box.replaceChildren(createElement('b', craftTitle(craft)), createElement('span', whereIs(craft)), row);
}

function craftCards() {
  const crafts = keptCrafts();
  const intro = createElement(
    'p',
    crafts.length
      ? 'Tap a craft, then choose where it goes. Drag the ones on the wall to move them.'
      : 'Nothing here yet. Make something with “Paw and nose crafts” in the Explore menu.',
  );
  intro.className = 'wide';
  const isStored = (craft) => !craft.on && !craft.at;
  return [
    intro,
    ...[...crafts]
      .sort((a, b) => isStored(b) - isStored(a))
      .map((craft) => {
        const button = createElement('button', null, () => choose(craft), craft === decorator.craft);
        button.append(
          artCanvasFor(craft),
          document.createTextNode(craftTitle(craft)),
          createElement('span', whereIs(craft)),
        );
        button.id = `dc-${craft.u}`;
        return button;
      }),
  ];
}

/** Where the finger points on the back wall. */
function pointOnWall() {
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -roomState.backZ);
  return raycaster.ray.intersectPlane(plane, new THREE.Vector3());
}

function craftUnderFinger() {
  const shown = keptCrafts()
    .filter((craft) => craft.at)
    .map(displayedModel)
    .filter((model) => model.parent);
  const [hit] = raycaster.intersectObjects(shown, true);
  if (!hit) return null;
  const [inFront] = raycaster.intersectObjects(
    roomState.items.map((item) => item.o),
    true,
  );
  let part = hit.object;
  while (!part.userData.craft) part = part.parent;
  return !inFront || hit.distance <= inFront.distance + 0.01 ? part.userData.craft : null;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  drawDecor.extend(
    (base) =>
      function () {
        if (decorator.selected) decorator.craft = null;
        base();
        showCrafts();
        const list = byId('dItems');
        if (decorator.tab === 'craft') {
          const top = list.scrollTop;
          list.replaceChildren(...craftCards());
          list.scrollTop = top;
        }
        drawActions();
      },
  );
  decorDown.extend(
    (base) =>
      function () {
        const craft = craftUnderFinger();
        if (!craft) {
          if (decorator.craft && decorator.tab !== 'craft') decorator.craft = null;
          return base();
        }
        decorator.tab = 'craft';
        if (craft !== decorator.craft || decorator.selected) choose(craft);
        const point = pointOnWall();
        decorator.drag =
          isOnThisWall(craft) && point
            ? { craft, x: point.x - craft.at.x, y: point.y - craft.at.y }
            : { craft };
        return true;
      },
  );
  decorMove.extend(
    (base) =>
      function () {
        const { drag } = decorator;
        if (!drag?.craft) return base();
        const point = drag.x === undefined ? null : pointOnWall();
        if (!point) return undefined;
        const { left, right, bottom, top } = wallLimits();
        drag.to = [clamp(point.x - drag.x, left, right), clamp(point.y - drag.y, bottom, top)];
        const model = displayedModel(drag.craft);
        [model.position.x, model.position.y] = drag.to;
        decorator.movingCraft = drag;
        return undefined;
      },
  );
  dropItem.extend(
    (base) =>
      function () {
        const moved = decorator.movingCraft;
        decorator.movingCraft = null;
        if (!moved) return base();
        if (moveOnWall(moved.craft, ...moved.to)) sound.pop();
        else decorNote('Something else hangs there');
        saveGame();
        return undefined;
      },
  );
}
