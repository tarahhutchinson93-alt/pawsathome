/** Offers each pet its own habits, and things to do with friends and animals, when it decides. */
import { naturalChoices, isPetHere } from './persona-habits.js';
import { showSignature } from './signature-moves.js';
import { ownWaysOf } from './own-ways.js';
import { ailmentOf } from '../care/care-needs.js';
import { dropToy, setStatus } from '../behavior/furniture-use.js';
import { freeSpot } from '../movement/personal-space.js';
import { animalsAround, meetAnimal } from '../social/animal-moments.js';
import {
  checkOnFriend,
  copyFriend,
  joinFriend,
  squeezeIn,
  watchTogether,
  yawnAround,
  zoomTogether,
} from '../social/everyday-moments.js';
import { isPetFree } from '../social/together.js';
import { URGES } from '../../config/own-ways.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { holdPose, playScript, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

const TIRED_BELOW = 45;
const LIVELY_ABOVE = 60;
const CLOSE_TO_YOU = 1.7;

/** Starts something the pets thought of themselves, which any request from you can interrupt. */
function onTheirOwn(cast, story) {
  const script = playScript(cast, story, () => cast.forEach(dropToy));
  script.key = 'solo';
}

function* goToFavoriteSpot(pet, spot, friend) {
  setStatus(pet, 'in their favorite spot');
  if (spot === 'friend' && friend) {
    yield* joinFriend(pet, friend);
  } else {
    const b = walkableBounds();
    const places = {
      front: [pet.pos.x / 2, CLOSE_TO_YOU],
      corner: [pet.pos.x < 0 ? b.x0 + 1 : b.x1 - 1, b.z0 + 1],
      middle: [0, (b.z0 + b.z1) / 2],
    };
    const [x, z] = freeSpot(pet, ...(places[spot] ?? places.middle));
    walkTo(pet, x, z);
    yield untilStill(pet);
  }
  holdPose(pet, spot === 'middle' ? 'sploot' : 'lie');
  yield seconds(8);
}

function offerOwnIdeas(pet, add) {
  const ways = ownWaysOf(pet.data);
  const friends = petsHere().filter((q) => q !== pet && isPetHere(q) && isPetFree(q) && !q.script);
  const friend = friends.length ? pick(friends) : null;
  const animals = animalsAround();

  add(URGES.signature, 'signature', () => onTheirOwn([pet], showSignature(pet, ways.move)));
  add(URGES.spot, 'spot', () => onTheirOwn([pet], goToFavoriteSpot(pet, ways.spot, friend)));
  if (animals.length) {
    const animal = pick(animals);
    add(URGES.animals, 'animals', () => onTheirOwn([pet], meetAnimal(pet, animal, ways.manners)));
  }
  if (!friend) return;
  const together = (urge, name, story) =>
    add(urge, name, () => onTheirOwn([pet, friend], story(pet, friend)));

  if (ailmentOf(friend) && !ailmentOf(pet)) together(URGES.checkOnSick, 'checkOn', checkOnFriend);
  const fussed = session.selectedPet;
  if (fussed !== pet && fussed?.petted > clock.now && isPetHere(fussed)) {
    add(URGES.squeezeIn, 'squeeze', () => onTheirOwn([pet], squeezeIn(pet, fussed)));
  }
  const bothLively = Math.min(pet.data.energy, friend.data.energy) > LIVELY_ABOVE;
  if (bothLively) together(URGES.zoomTogether, 'zoomTogether', zoomTogether);
  if (pet.data.energy < TIRED_BELOW) together(URGES.yawnAround, 'yawns', yawnAround);
  if (pet.model.cat === friend.model.cat) {
    together(URGES.copyFriend, 'copy', (a, b) => copyFriend(a, b, ways.move));
  }
  const seen = animals.length ? pick(animals).o.getWorldPosition(vec3(0, 0, 0)) : vec3(0, 1, -4);
  together(URGES.watchTogether, 'watch', (a, b) => watchTogether(a, b, seen));
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  naturalChoices.extend(
    (base) =>
      function (pet, add) {
        base(pet, add);
        offerOwnIdeas(pet, add);
      },
  );
}
