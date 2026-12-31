/**
 * A way out of everything: one button that ends whatever the chosen pet is in the middle of, and a
 * safety net for pets that are left hanging when nothing is going on any more.
 */
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { updateCamera } from '../engine/camera.js';
import { say } from '../game/session.js';
import { freeCell } from '../house/pathfinding.js';
import { petsHere } from '../house/travel.js';
import { hideGameButtons } from '../outings/beach.js';
import { finishScript, scripts } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { craftOrder } from '../state/craft-order.js';
import { session } from '../state/session.js';
import { ICONS, svgIcon } from './icons.js';

/** The button waits a moment, so that quick little things do not make it flicker. */
const SHOW_AFTER = { usually: 0.8, ownIdea: 4 };
const STRANDED_SECONDS = 2;
const OFF_THE_FLOOR = 0.05;

/** What keeps this pet busy: its own script, or the ride or game somebody else started. */
const scriptHolding = (pet) =>
  pet.script ?? (pet.free || pet.ride || pet.hid ? scripts.find((script) => script.stage) : null) ?? null;

function canLeave() {
  const pet = session.selectedPet;
  if (!pet || session.mode !== 'play' || session.openGame || craftOrder.isOpen) return false;
  const script = scriptHolding(pet);
  if (!script) return false;
  const wait = script.key === 'solo' ? SHOW_AFTER.ownIdea : SHOW_AFTER.usually;
  return clock.now - script.startedAt > wait;
}

/** Back on the floor, visible, and free to go anywhere. */
function release(pet) {
  const [x, z] = freeCell(pet.pos.x, pet.pos.z);
  pet.leapArc = null;
  pet.free = false;
  pet.ride = 0;
  pet.hid = false;
  pet.root.visible = true;
  pet.pos.set(x, 0, z);
  pet.ground();
  pet.set('idle');
}

export function leaveActivity() {
  const pet = session.selectedPet;
  const script = pet && scriptHolding(pet);
  if (!script) return;
  finishScript(script);
  if (session.gameButtons) hideGameButtons();
  sound.pop();
  say(`${pet.data.name} is all done with that.`);
}

const isBusyTogether = () => scripts.some(({ key }) => key !== 'solo' && key !== 'item');

/** Nobody may be left up in the air, hidden or strapped in once the fun is over. */
function rescueStranded(dt) {
  const isWatching = session.mode === 'play' && !session.openGame && !isBusyTogether();
  for (const pet of petsHere()) {
    const isStranded =
      isWatching &&
      !pet.script &&
      !pet.leapArc &&
      !pet.leaving &&
      pet.activity !== 'bath' &&
      (pet.free || pet.ride || pet.hid || !pet.root.visible || Math.abs(pet.pos.y) > OFF_THE_FLOOR);
    pet.strandedFor = isStranded ? (pet.strandedFor ?? 0) + dt : 0;
    if (pet.strandedFor > STRANDED_SECONDS) release(pet);
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  const button = byId('leave');
  button.innerHTML = `${svgIcon(ICONS.x)}<span>Leave</span>`;
  button.onclick = leaveActivity;
  updateCamera.extend(
    (base) =>
      function (dt, isInstant) {
        base(dt, isInstant);
        const isHidden = !canLeave();
        if (button.hidden !== isHidden) button.hidden = isHidden;
        rescueStranded(dt);
      },
  );
}
