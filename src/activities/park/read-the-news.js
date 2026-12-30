import { REWARDS } from '../../config/rewards.js';
import { pick } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { REGULARS } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { noseReach } from '../../pets/social/together.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';

export function* readTheNews(pet) {
  const x = -2.2;
  const z = -2.75;
  walkTo(pet, x + noseReach(pet) * 0.8, z + 0.75, true, pet.model.cat ? null : 'sniff');
  yield untilStill(pet);
  setStatus(pet, 'reading the news');
  holdPose(pet, 'sniff', Math.atan2(x - pet.pos.x, z - pet.pos.z));
  for (let i = 0; i < 4; i++) {
    emitParticles('q', pet.headPos(), 1, {
      z: 0.16,
    });
    yield seconds(0.7);
  }
  holdPose(pet, 'snoop');
  yield seconds(0.6);
  const w = pick(REGULARS).name;
  changeNeed(pet, 'joy', 5);
  earnCoins(REWARDS.readTheNews.coins, 'news', REWARDS.readTheNews.cooldownSeconds);
  say(
    pet.model.cat
      ? pet.data.name + ' has read enough. Dogs were here.'
      : pet.data.name + ' reports: ' + w + ' was here this morning, and had chicken.',
  );
  holdPose(pet, 'sit', 0, camera3d.position);
  yield seconds(2);
}
