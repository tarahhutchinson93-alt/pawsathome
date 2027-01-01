/** A small notice when a pet needs the salon or the vet, with a button that takes you there. */
import { CARE_SCHEDULE } from '../config/care-needs.js';
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { updateCamera } from '../engine/camera.js';
import { say } from '../game/session.js';
import { currentPlaceKey, ownPets, visitPlace } from '../house/travel.js';
import { ailmentOf, needsGroom } from '../pets/care/care-needs.js';
import { startActivity } from '../activities/home/base-activities.js';
import { clock } from '../state/clock.js';
import { session } from '../state/session.js';
import { selectPet } from './hud.js';

const PASTIMES = ['solo', 'item'];
const snoozed = new Map();

/** The vet comes first. */
function whatIsNeeded() {
  const pets = ownPets();
  const ill = pets.find(ailmentOf);
  if (ill) {
    return {
      pet: ill,
      key: `vet:${ill.data.id}`,
      text: `${ill.data.name} ${ailmentOf(ill).notice}.`,
      button: 'See the vet',
      place: 'vet',
      activity: 'vettreat',
    };
  }
  const scruffy = pets.find((pet) => needsGroom(pet) && !(snoozed.get(`salon:${pet.data.id}`) > clock.now));
  if (!scruffy) return null;
  return {
    pet: scruffy,
    key: `salon:${scruffy.data.id}`,
    text: `${scruffy.data.name} is ready for a groom.`,
    button: 'Go to salon',
    place: 'salon',
    activity: 'spatidy',
  };
}

/** Something the player started. A pet’s own little ideas and dawdling with a toy do not count. */
const isBusy = () => {
  const pet = session.selectedPet;
  const isPlaying = pet?.script && !PASTIMES.includes(pet.script.key);
  return (
    session.mode !== 'play' ||
    session.openGame ||
    session.gameButtons ||
    isPlaying ||
    pet?.activity === 'bath'
  );
};

let showing = null;

function go() {
  const { pet, place, activity } = showing;
  sound.pop();
  if (pet !== session.selectedPet) selectPet(pet);
  if (currentPlaceKey() !== place) visitPlace(place);
  pet.loc = place;
  startActivity(activity, pet);
}

function later() {
  snoozed.set(showing.key, clock.now + CARE_SCHEDULE.remindAgain);
  sound.pop();
  say('All right. I’ll remind you again in a little while.');
}

function refresh() {
  const need = isBusy() ? null : whatIsNeeded();
  const isShown = !!need && !(snoozed.get(need.key) > clock.now);
  const notice = byId('nudge');
  if (notice.hidden === isShown) notice.hidden = !isShown;
  if (!isShown) return;
  showing = need;
  const [text, button] = [byId('nudgeText'), byId('nudgeGo')];
  if (text.textContent !== need.text) text.textContent = need.text;
  if (button.textContent !== need.button) button.textContent = need.button;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('nudgeGo').onclick = go;
  byId('nudgeLater').onclick = later;
  updateCamera.extend(
    (base) =>
      function (dt, isInstant) {
        base(dt, isInstant);
        refresh();
      },
  );
}
