/** Reading the passport, and a visit to the snack cart. */
import { besideTheView, celebrate, overTime, walkAllTheWay } from '../activity-kit.js';
import { sound } from '../../audio/sound-effects.js';
import { ZOO_STAMPS } from '../../config/zoo.js';
import { pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { changeNeed, say } from '../../game/session.js';
import { frameActivity } from '../../input/overview.js';
import { SNACK_CART } from '../../outings/zoo/index.js';
import { PASSPORT_BOARD, missingStamps, stampsCollected } from '../../outings/zoo/passport.js';
import { mouthAt, setStatus } from '../../pets/behavior/furniture-use.js';
import { treatModel } from '../../pets/care/treats.js';
import { holdPose } from '../../scripting/script-runner.js';

export function* readPassport(pet) {
  frameActivity(pet, () => [PASSPORT_BOARD.x + 0.3, 1, PASSPORT_BOARD.z, 2.9, 3.6, 0.12, 0]);
  setStatus(pet, 'checking the passport');
  yield* walkAllTheWay(pet, PASSPORT_BOARD.x + 0.45 + besideTheView(pet), PASSPORT_BOARD.z + 0.95);
  holdPose(pet, 'sit', Math.PI + 0.7, null);
  const missing = missingStamps();
  say(
    missing.length
      ? `${stampsCollected()} of ${ZOO_STAMPS.length} stamps. Still to meet: ${missing.join(', ').toLowerCase()}.`
      : 'Every stamp collected! You two are official friends of the zoo.',
  );
  yield seconds(6);
}

const ZOO_SNACKS = [
  { name: 'a warm pretzel', shape: 'bone', color: '#c98a4a' },
  { name: 'a frozen pupsicle', shape: 'stick', color: '#8ecfe0' },
  { name: 'a crunchy fish cracker', shape: 'fish', color: '#f0a45c' },
  { name: 'a little cheese puff', shape: 'chunk', color: '#f6c544' },
];

export function* visitSnackCart(pet) {
  const snack = pick(ZOO_SNACKS);
  const mesh = treatModel(snack);
  setStatus(pet, 'being very charming');
  try {
    yield* walkAllTheWay(pet, SNACK_CART.x + 0.2, SNACK_CART.z + 1);
    holdPose(pet, 'beg', Math.PI, null);
    yield seconds(1.2);
    pet.headTiltTimer = 1.2;
    pet.headTiltAngle = 0.4;
    yield seconds(1.1);
    scene.add(mesh);
    const from = vec3(SNACK_CART.x, 1.1, SNACK_CART.z + 0.3);
    yield* overTime(0.6, (progress) => mesh.position.lerpVectors(from, mouthAt(pet), progress));
    holdPose(pet, 'gnaw', 0.4);
    for (let bite = 0; bite < 5; bite++) {
      yield* overTime(0.4, (progress) => {
        mesh.position.copy(mouthAt(pet));
        mesh.scale.setScalar(1 - (bite + progress) * 0.17);
      });
      sound.crunch();
      pet.open(0.16);
    }
    mesh.visible = false;
    emitParticles('heart', pet.headPos(), 3);
    changeNeed(pet, 'food', 6);
    holdPose(pet, 'sit', 0, camera3d.position);
    say(`${pet.data.name} did the eyes, and got ${snack.name}.`);
    yield* celebrate(pet, 8);
  } finally {
    scene.remove(mesh);
  }
}
