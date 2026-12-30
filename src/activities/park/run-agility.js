import * as THREE from 'three';
import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { chancePerFrame, clamp, ease, lerp, randomBetween, smoothstep } from '../../core/helpers.js';
import { HALF_PI, seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { gatherCrew, releaseCrew, setPlaySpeed } from '../../pets/social/park-regulars.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* call each piece of kit as they reach it */
function* runAgility(pet) {
  const O = [
    [-6.5, 'Jump'],
    [-7.8, 'Weave'],
    [-9.75, 'Climb'],
  ];
  const lv = (savedGame.ag = savedGame.ag | 0);
  const Z = -1.7;
  const sz = pet.root.scale.x * pet.model.H;
  const N = ['Jump', 'Weave', 'Climb'];
  let clean = 0;
  let perf = 0;
  let cmd = null;
  const rg = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.29, 30),
    new THREE.MeshBasicMaterial({
      color: '#ffd35c',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  rg.rotation.x = -Math.PI / 2;
  rg.visible = false;
  rg.renderOrder = 4;
  scene.add(rg);
  const C = gatherCrew(pet, 2);
  C.forEach((c, i) => {
    const q = freeCell(-3.7 + i * 1, 0.35 + i * 0.5);
    walkTo(c.q, q[0], q[1], false);
  });
  try {
    walkTo(pet, -5.3, Z, true);
    yield untilStill(pet);
    holdPose(pet, 'sit', -HALF_PI, camera3d.position);
    setStatus(pet, 'on the start line');
    say('Call each piece of kit before ' + pet.data.name + ' gets there. On the gold ring is perfect!');
    yield seconds(1.9);
    C.forEach((c) =>
      holdPose(
        c.q,
        'sit',
        angleTo(c.q, {
          x: -8,
          z: -1.7,
        }),
        pet.headPos(),
      ),
    );
    session.gameButtons = N.map((n) => [
      n + '!',
      () => {
        cmd = n;
      },
    ]);
    drawTray();
    pet.free = true;
    pet.isSolid = 1;
    const V0 =
      (1.05 + Math.min(lv, 9) * 0.1) * (pet.model.cat ? 0.95 : 1) * (1 - 0.35 * seniorAmount(pet.data));
    const run = function* (x1, s, v) {
      pet.fast = v > 1.2;
      while ((x1 - pet.pos.x) * s > 0.02) {
        pet.activity = 'do';
        pet.pose = 'stand';
        pet.look = null;
        pet.wantYaw = s * HALF_PI;
        pet.forcedSpeed = v / setPlaySpeed(pet);
        pet.pos.z = lerp(pet.pos.z, Z, ease(5, clock.frameSeconds));
        if (pet.v < 0.5 * v && (x1 - pet.pos.x) * s < 0.4) {
          pet.pos.x += s * clock.frameSeconds * 0.3;
        }
        yield seconds(0);
      }
    };
    for (const s of [-1, 1]) {
      const L = s < 0 ? O : [...O].reverse();
      for (const [x, n] of L) {
        const hw3 = n === 'Weave' ? 0.9 : n === 'Climb' ? 0.85 : 0.12;
        const at = x - s * (hw3 + 0.42);
        const v = V0;
        cmd = null;
        rg.visible = true;
        rg.position.set(at, 0.03, Z);
        rg.material.color.set('#ffd35c');
        let hit = null;
        const st = pet.pos.x;
        while ((at + s * 0.18 - pet.pos.x) * s > 0) {
          pet.activity = 'do';
          pet.pose = 'stand';
          pet.fast = v > 1.2;
          pet.look = null;
          pet.wantYaw = s * HALF_PI;
          pet.forcedSpeed = (v * (hit == null ? 0.85 : 1)) / setPlaySpeed(pet);
          pet.pos.z = lerp(pet.pos.z, Z, ease(5, clock.frameSeconds));
          if (pet.v < 0.25) {
            pet.pos.x += s * clock.frameSeconds * 0.5;
          }
          if (cmd && hit == null) {
            hit = cmd === n ? (Math.abs(pet.pos.x - at) < 0.3 ? 2 : 1) : 0;
            sound.tone(hit ? 700 : 220, hit ? 900 : 160, 0.08, 'triangle', 0.12);
            if (hit === 2) {
              rg.material.color.set('#7fe07a');
              perf++;
              emitParticles('star', pet.headPos(), 3);
            }
          }
          yield seconds(0);
        }
        rg.visible = false;
        const ok = hit > 0;
        if (ok) {
          clean++;
        } else {
          pet.forcedSpeed = 0;
          holdPose(pet, 'stand', null, camera3d.position);
          pet.headTiltTimer = 1;
          pet.headTiltAngle = 0.35;
          emitParticles('q', pet.headPos(), 1, {
            z: 0.2,
          });
          say(
            hit === 0
              ? '“' + cmd + '”? ' + pet.data.name + ' looks at you, then at it.'
              : pet.data.name + ' was waiting for the call.',
          );
          yield seconds(1.1);
        }
        const vv = ok ? v * 1.12 : v * 0.7;
        if (n === 'Jump') {
          pet.bound(Math.max(0.34, 0.3 + sz * 0.12), 0.62);
          sound.tone(260, 420, 0.12, 'sine', 0.05);
          const x1 = x + s * 0.75;
          for (let t = 0; t < 0.6; t += clock.frameSeconds) {
            pet.activity = 'do';
            pet.pose = 'stand';
            pet.forcedSpeed = 0;
            pet.pos.x += s * clock.frameSeconds * (Math.abs(x1 - st) > 0 ? 1.45 : 1.45);
            pet.v = 1.6;
            yield seconds(0);
          }
        } else if (n === 'Weave') {
          for (let u = 0; (x + s * 0.95 - pet.pos.x) * s > 0; u += clock.frameSeconds) {
            const k = (pet.pos.x + 7.1) / 0.28;
            const z = Z + Math.cos(k * Math.PI) * 0.17 * clamp((0.95 - Math.abs(pet.pos.x - x)) * 4, 0, 1);
            pet.activity = 'do';
            pet.pose = 'stand';
            pet.look = null;
            pet.wantYaw = s * HALF_PI + Math.sin(k * Math.PI) * 0.62;
            pet.forcedSpeed = 0;
            pet.v = vv * 0.72;
            pet.pos.x += s * clock.frameSeconds * vv * 0.62;
            pet.pos.z = lerp(pet.pos.z, z, ease(12, clock.frameSeconds));
            if (chancePerFrame(0.07)) {
              sound.tone(randomBetween(900, 700), 500, 0.03, 'triangle', 0.05);
            }
            yield seconds(0);
          }
        } else {
          for (; (x + s * 0.95 - pet.pos.x) * s > 0;) {
            const d = Math.abs(pet.pos.x - x);
            const y = 0.76 * clamp(1 - d / 0.86, 0, 1);
            const sl = d < 0.86 ? Math.sign(pet.pos.x - x) * s * 0.62 * smoothstep(0, 0.24, d) : 0;
            pet.activity = 'do';
            pet.pose = 'stand';
            pet.look = null;
            pet.wantYaw = s * HALF_PI;
            pet.forcedSpeed = 0;
            pet.v = vv * 0.6;
            pet.pos.x += s * clock.frameSeconds * vv * 0.55;
            pet.pos.y = lerp(pet.pos.y, y + 0.03, ease(16, clock.frameSeconds));
            pet.flip.rotation.x = lerp(pet.flip.rotation.x, sl, ease(7, clock.frameSeconds));
            pet.pos.z = lerp(pet.pos.z, Z, ease(6, clock.frameSeconds));
            yield seconds(0);
          }
          pet.pos.y = 0;
          C.forEach((c) => {
            c.q.open(0.3);
            c.q.wag = 1;
          });
          if (C[0] && !C[0].q.model.cat) {
            sound.voice(C[0].q);
          }
        }
      }
      if (s < 0) {
        pet.forcedSpeed = 0;
        yield* run(-10.95, -1, V0);
        pet.forcedSpeed = 0;
        holdPose(pet, 'stand', HALF_PI);
        say('Turn, and all the way back!');
        yield seconds(0.55);
      }
    }
    yield* run(-5.4, 1, V0);
    pet.forcedSpeed = 0;
    pet.free = false;
    session.gameButtons = null;
    drawTray();
    holdPose(pet, pet.model.cat ? 'sit' : 'bow', 0.3, camera3d.position);
    pet.delight = 1;
    C.forEach((c) => {
      if (!c.q.model.cat) {
        holdPose(c.q, 'bow');
        c.q.wiggleTimer = 0.7;
      }
    });
    const pay = 1 + Math.ceil(clean / 2) + Math.floor(perf / 2);
    earnCoins(pay, 'agil');
    if (clean > 4) {
      savedGame.ag = Math.min(12, lv + 1);
      sound.yay();
      emitParticles('star', pet.headPos(), 8, {
        sp: 2,
      });
    }
    changeNeed(pet, 'joy', 6 + clean);
    changeNeed(pet, 'energy', -6);
    say(
      clean === 6
        ? 'A clean round' +
            (perf ? ' with ' + perf + ' perfect calls' : '') +
            '! ' +
            coinText(pay) +
            '. Next time ' +
            pet.data.name +
            ' goes faster.'
        : clean +
            ' of 6 clean' +
            (perf ? ', ' + perf + ' perfect' : '') +
            '. ' +
            coinText(pay) +
            ' for ' +
            pet.data.name +
            '.',
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    session.gameButtons = null;
    drawTray();
    scene.remove(rg);
    pet.isSolid = 0;
    releaseCrew(C);
  }
}
