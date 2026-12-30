import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, lerp, pick, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { dropToy, mouthAt, setStatus, toyMesh } from '../../pets/behavior/furniture-use.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* buried treasure: warmer, colder */
function* huntTreasure(pet) {
  const G = [...Array(5)].map((_, i) => lerp(-4.4, 4.4, i / 4));
  const Zs = [-0.9, 0.3, 1.5];
  const lv = savedGame.tr2 | 0;
  const N = Math.max(4, 7 - Math.floor(lv / 2));
  let cx = 2;
  let cz = 1;
  let tx;
  let tz;
  let ch = null;
  let left = N;
  let won = 0;
  let last = 9;
  frameActivity(pet, () => [pet.pos.x * 0.8, 0.4, pet.pos.z, 3.6, 4.2, 0.45, 0]);
  do {
    tx = (Math.random() * 5) | 0;
    tz = (Math.random() * 3) | 0;
  } while (Math.abs(tx - cx) + Math.abs(tz - cz) < 2);
  const D = () => Math.abs(tx - cx) + Math.abs(tz - cz);
  try {
    setStatus(pet, 'hunting for treasure');
    walkTo(pet, ...freeCell(G[cx], Zs[cz]), true);
    yield untilStill(pet);
    last = D();
    say('Treasure is buried nearby! ' + N + ' sniffs to find it. Follow ' + pet.data.name + '’s nose.');
    while (left > 0 && !won) {
      const L = [];
      if (cx > 0) {
        L.push(['←', 'x', -1]);
      }
      if (cx < 4) {
        L.push(['→', 'x', 1]);
      }
      if (cz > 0) {
        L.push(['↑', 'z', -1]);
      }
      if (cz < 2) {
        L.push(['↓', 'z', 1]);
      }
      ch = null;
      showGameButtons([
        ...L.map((a) => [
          a[0],
          () => {
            ch = a;
          },
        ]),
        [
          'Dig',
          () => {
            ch = 'dig';
          },
        ],
      ]);
      holdPose(pet, 'sniff', null, null);
      for (let t = 0; ch == null && t < 60; t += clock.frameSeconds) {
        yield seconds(0);
      }
      hideGameButtons();
      if (ch == null) {
        break;
      }
      left--;
      if (ch === 'dig') {
        holdPose(pet, 'dig');
        for (let i = 0; i < 5; i++) {
          emitParticles('dirt', vec3(pet.pos.x, 0.12, pet.pos.z + 0.2), 2, {
            z: 0.1,
            g: 4,
            vy: 1.3,
          });
          yield seconds(0.22);
        }
        if (D() === 0) {
          won = 1;
        } else {
          pet.headTiltTimer = 1;
          pet.headTiltAngle = 0.3;
          emitParticles('q', pet.headPos(), 1, {
            z: 0.2,
          });
          say('Just sand. ' + (left ? left + ' sniffs left.' : ''));
          yield seconds(0.7);
        }
        continue;
      }
      if (ch[1] === 'x') {
        cx += ch[2];
      } else {
        cz += ch[2];
      }
      const q = freeCell(G[cx], Zs[cz]);
      walkTo(pet, q[0], q[1], true, 'sniff');
      yield untilStill(pet);
      const d = D();
      holdPose(pet, 'sniff');
      pet.wag = clamp(1 - d * 0.22, 0.05, 1);
      if (d === 0) {
        pet.wiggleTimer = 1;
        pet.tw = 0.3;
        say('Red hot! ' + pet.data.name + ' is shaking all over. Dig!');
      } else {
        say((d < last ? 'Warmer!' : 'Colder.') + ' ' + left + (left === 1 ? ' sniff' : ' sniffs') + ' left.');
      }
      last = d;
      yield seconds(0.8);
    }
    hideGameButtons();
    if (won) {
      const o = (pet.toy = toyMesh(pick(['bone', 'plush', 'stick'])));
      holdPose(pet, 'stand', 0, camera3d.position);
      pet.delight = 1;
      for (let t = 0; t < 1.2; t += clock.frameSeconds) {
        o.position.copy(mouthAt(pet));
        yield seconds(0);
      }
      const pay = 4 + left;
      savedGame.tr2 = Math.min(8, lv + 1);
      earnCoins(pay, 'treas');
      sound.yay();
      emitParticles('star', pet.headPos(), 8, {
        sp: 2,
      });
      say('Treasure! ' + coinText(pay) + ' and something to chew.');
    } else {
      const q = freeCell(G[tx], Zs[tz]);
      walkTo(pet, q[0], q[1]);
      yield untilStill(pet);
      holdPose(pet, 'sniff');
      yield seconds(0.6);
      earnCoins(REWARDS.huntTreasure.coins, 'treas', REWARDS.huntTreasure.cooldownSeconds);
      say('It was here all along. Next time!');
    }
    changeNeed(pet, 'joy', won ? 11 : 5);
    saveGame();
    yield seconds(2.2);
  } finally {
    hideGameButtons();
    dropToy(pet);
  }
}
