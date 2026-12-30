import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, clamp, ease, lerp, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { OUTINGS, wetShake } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* surfing */
function* goSurfing(pet) {
  const O = OUTINGS.beach;
  const b = O.sg;
  const lv = savedGame.sf | 0;
  let lean = 0;
  let vel = 0;
  let fell = 0;
  let t0 = 0;
  const wv = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 20),
    new THREE.MeshStandardMaterial({
      color: '#6cc4d8',
      roughness: 0.12,
      transparent: true,
      opacity: 0.85,
      envMapIntensity: 0.8,
    }),
  );
  wv.scale.set(3.1, 0.55, 0.6);
  {
    const fo = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 12), matte('#f4fdff'));
    fo.scale.set(0.86, 0.2, 0.35);
    fo.position.set(0, 0.9, 0.3);
    wv.add(fo);
  }
  wv.visible = false;
  scene.add(wv);
  const C = gatherFamily(pet, 2);
  try {
    frameActivity(pet, () => [
      pet.pos.x * 0.9,
      0.4,
      Math.min(-3.4, pet.pos.z),
      lerp(2.7, 3.6, clamp(pet.root.scale.x - 0.4, 0, 1)),
      lerp(4, 6.4, clamp(pet.root.scale.x - 0.4, 0, 1)),
      0.44,
      0,
    ]);
    walkTo(pet, 0, -2.05, true);
    C.forEach((c, i) => {
      const s = freeCell(i ? 3.2 : -3.2, -1.2);
      walkTo(c.q, s[0], s[1]);
    });
    yield untilStill(pet);
    holdPose(pet, pet.model.cat ? 'crouch' : 'bow', Math.PI);
    pet.wiggleTimer = 0.6;
    b.visible = true;
    b.position.set(0, 0.07, -3.6);
    yield seconds(1);
    pet.free = true;
    pet.isSolid = 1;
    pet.leap(0, 0.12, -3.6);
    yield () => !pet.leapArc;
    setStatus(pet, 'surfing');
    C.forEach((c) => holdPose(c.q, 'sit', Math.PI, pet.headPos()));
    say('Lean against the wobble to keep ' + pet.data.name + ' on the board!');
    showGameButtons([
      [
        'Left',
        () => {
          vel -= 1.15;
        },
      ],
      [
        'Right',
        () => {
          vel += 1.15;
        },
      ],
    ]);
    wv.visible = true;
    const T = 17;
    const sg = () => (chance(0.5) ? -1 : 1);
    let push = sg() * 0.5;
    let pt = 1.2;
    for (let t = 0; t < T && !fell; t += clock.frameSeconds) {
      t0 = t;
      const D = (0.5 + lv * 0.075) * (1 + t * 0.035) * smoothstep(-0.5, 2, t);
      if ((pt -= clock.frameSeconds) < 0) {
        pt = randomBetween(1.5, 0.8);
        push = sg() * randomBetween(1, 0.45) * D;
      }
      vel += (push + lean * 1.1) * clock.frameSeconds;
      vel *= 1 - 0.6 * clock.frameSeconds;
      lean += vel * clock.frameSeconds;
      const x = Math.sin(t * 0.55) * 2.7;
      const z = -5.1 - Math.sin(t * 0.8) * 0.5 * smoothstep(0, 2, t) + (1 - smoothstep(0, 2, t)) * 1.4;
      const y = 0.17 + Math.sin(t * 2.1) * 0.05 + smoothstep(0, 2, t) * 0.16;
      const dir1 = Math.cos(t * 0.55) >= 0 ? 1 : -1;
      b.position.set(x, y, z);
      b.rotation.set(0, lerp(b.rotation.y, dir1 * 1.25, ease(2.5, clock.frameSeconds)), lean * 0.62);
      pet.activity = 'do';
      pet.pose = Math.abs(lean) > 0.55 ? 'crouch' : pet.model.cat ? 'crouch' : 'stand';
      pet.look = null;
      pet.v = 0;
      pet.wantYaw = b.rotation.y;
      pet.pos.set(x, y + 0.05, z);
      pet.sway = lean * 0.5;
      pet.wag = 0.7;
      wv.position.set(
        x - dir1 * 0.3,
        -0.55 + smoothstep(0, 2.5, t) * 0.6 + Math.sin(t * 2.1) * 0.04,
        z - 0.8,
      );
      if (chancePerFrame(0.3)) {
        emitParticles('drop', vec3(x - dir1 * 0.6, 0.2, z + 0.1), 1, {
          z: 0.08,
          g: 3,
          vy: 1,
        });
      }
      if (chancePerFrame(0.02)) {
        sound.splash();
      }
      if (Math.abs(lean) > 1) {
        fell = 1;
      }
      yield seconds(0);
    }
    hideGameButtons();
    wv.visible = false;
    pet.sway = 0;
    if (fell) {
      sound.splash();
      emitParticles('drop', pet.headPos(), 14, {
        z: 0.13,
        g: 4,
        vy: 2.4,
      });
      pet.mill = 1;
      say('Splash! ' + pet.data.name + ' lasted ' + t0.toFixed(0) + ' seconds.');
    } else {
      say('Rode it all the way in! ' + pet.data.name + ' is a natural.');
    }
    const x0 = pet.pos.x;
    const z0 = pet.pos.z;
    const y0 = pet.pos.y;
    for (let t = 0; t < 1.9; t += clock.frameSeconds) {
      const u = t / 1.9;
      pet.activity = 'do';
      pet.pose = 'stand';
      pet.wantYaw = 0;
      pet.pos.set(
        x0,
        fell ? -0.27 * pet.root.scale.x * (1 - smoothstep(0.75, 1, u)) : y0 * (1 - u * 0.4),
        lerp(z0, -2.2, u),
      );
      if (!fell) {
        b.position.set(x0, pet.pos.y - 0.05, pet.pos.z);
        b.rotation.set(0, lerp(b.rotation.y, 0, ease(3, clock.frameSeconds)), 0);
      }
      yield seconds(0);
    }
    pet.mill = 0;
    b.visible = false;
    if (!fell) {
      pet.leap(x0, 0, -1.5);
      yield () => !pet.leapArc;
    }
    pet.pos.y = 0;
    pet.free = false;
    pet.isSolid = 0;
    if (fell || !pet.model.cat) {
      wetShake(pet);
      yield seconds(1);
    }
    const pay = fell ? 1 + Math.floor(t0 / 6) : 5;
    if (!fell) {
      savedGame.sf = Math.min(9, lv + 1);
      sound.yay();
      for (const c of C) {
        c.q.delight = 0.8;
        c.q.open(0.3);
        if (!c.q.model.cat) {
          sound.voice(c.q);
        }
      }
    }
    earnCoins(pay, 'surf', REWARDS.goSurfing.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    pet.delight = 0.9;
    changeNeed(pet, 'joy', 12);
    saveGame();
    yield seconds(2.2);
  } finally {
    hideGameButtons();
    wv.visible = false;
    scene.remove(wv);
    b.visible = false;
    pet.sway = 0;
    pet.free = false;
    pet.isSolid = 0;
    pet.mill = 0;
    if (!pet.leapArc) {
      pet.pos.y = 0;
    }
    releaseCrew(C);
  }
}
