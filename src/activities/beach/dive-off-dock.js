import * as THREE from 'three';
import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { chancePerFrame, clamp, ease, lerp, smoothstep, vec3 } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { wetShake } from '../../outings/destinations.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { releaseCrew } from '../../pets/social/park-regulars.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { finishScript, holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';

export /* dock diving */
function* diveOffDock(pet) {
  const X = -7.6;
  const rg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.22),
    new THREE.MeshBasicMaterial({
      color: '#ffd35c',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  rg.rotation.x = -Math.PI / 2;
  rg.position.set(X, 0.36, -6.5);
  rg.visible = false;
  const C = gatherFamily(pet, 1).filter((c) => !c.q.model.cat || (finishScript(c.s), 0));
  const best = savedGame.dk || 0;
  let top = 0;
  if (pet.model.cat) {
    try {
      frameActivity(pet, () => [X, 0.4, -4.6, 5, 5, 0.34, 1.1]);
      walkTo(pet, X, -1.7);
      yield untilStill(pet);
      pet.free = true;
      pet.leap(X, 0.35, -3);
      yield () => !pet.leapArc;
      setStatus(pet, 'fishing off the dock');
      for (let z = -3; z > -6.2; z -= clock.frameSeconds * 0.6) {
        pet.activity = 'do';
        pet.pose = 'stand';
        pet.wantYaw = Math.PI;
        pet.v = 0.6;
        pet.pos.z = z;
        yield seconds(0);
      }
      pet.v = 0;
      holdPose(pet, 'crouch', Math.PI, vec3(X, 0, -7.4));
      yield seconds(1.4);
      for (let i = 0; i < 3; i++) {
        pet.wiggleTimer = 0.4;
        yield seconds(0.8);
        holdPose(pet, 'five');
        sound.splash();
        emitParticles('drop', vec3(X, 0.1, -6.9), 4, {
          z: 0.08,
          g: 3,
        });
        yield seconds(0.5);
        holdPose(pet, 'crouch');
      }
      say(pet.data.name + ' doesn’t dive. ' + pet.data.name + ' supervises, and nearly caught a fish.');
      earnCoins(REWARDS.diveOffDock.coins, 'dockd', REWARDS.diveOffDock.cooldownSeconds);
      changeNeed(pet, 'joy', 8);
      holdPose(pet, 'loaf', Math.PI - 0.5);
      yield seconds(3);
      for (let z = pet.pos.z; z < -2.9; z += clock.frameSeconds * 0.9) {
        pet.activity = 'do';
        pet.pose = 'stand';
        pet.wantYaw = 0;
        pet.v = 0.9;
        pet.pos.z = z;
        yield seconds(0);
      }
      pet.v = 0;
      pet.leap(X, 0, -1.5);
      yield () => !pet.leapArc;
      pet.free = false;
      holdPose(pet, 'sit', 0, camera3d.position);
      yield seconds(1);
    } finally {
      releaseCrew(C);
    }
    return;
  }
  scene.add(rg);
  let tap = 0;
  const dive = function* (other, mine) {
    walkTo(other, X, -1.6, true);
    yield untilStill(other);
    holdPose(other, 'bow', Math.PI);
    other.wiggleTimer = 0.6;
    yield mine ? 0.9 : 0.4;
    other.free = true;
    other.isSolid = 1;
    setStatus(other, 'dock diving');
    other.leap(X, 0.35, -2.6);
    yield () => !other.leapArc;
    let v = 0;
    let z = other.pos.z;
    let out = 0;
    let late = 0;
    tap = 0;
    if (mine) {
      rg.visible = true;
    }
    while (!out) {
      v = Math.min(v + clock.frameSeconds * 3.2, 3.1);
      z -= v * clock.frameSeconds;
      other.activity = 'do';
      other.pose = 'stand';
      other.fast = true;
      other.wantYaw = Math.PI;
      other.v = v;
      other.look = null;
      other.pos.set(lerp(other.pos.x, X, ease(6, clock.frameSeconds)), 0.35, z);
      if (mine ? tap : z < -6.35 - Math.random() * 0.1) {
        out = 1;
      } else if (z < -6.85) {
        out = 1;
        late = 1;
      }
      yield seconds(0);
    }
    rg.visible = false;
    const e = mine ? Math.abs(z + 6.55) : 0.12;
    const k = late ? 0.25 : clamp(1 - e * 0.55, 0.25, 1);
    const spd2 = lerp(0.9, 1.15, clamp(other.root.scale.x, 0.5, 1.3) - 0.4);
    const d = (1.6 + 3 * k) * spd2;
    const z1 = z - d;
    const T = 0.55 + 0.35 * k;
    if (!late) {
      other.open(0.3);
      sound.voice(other);
      if (mine && e < 0.14) {
        emitParticles('star', other.headPos(), 5);
      }
    }
    for (let t = 0; t < T; t += clock.frameSeconds) {
      const u = t / T;
      other.activity = 'do';
      other.pose = 'stretch';
      other.pos.set(X, lerp(0.35, -0.1, u) + Math.sin(u * Math.PI) * (0.35 + 0.4 * k), lerp(z, z1, u));
      other.v = 0;
      other.flip.rotation.x = lerp(-0.25, 0.4, u);
      yield seconds(0);
    }
    sound.splash();
    sound.splash();
    emitParticles('drop', vec3(X, 0.2, z1), 14, {
      z: 0.13,
      g: 4,
      vy: 2.6,
      sp: 1.6,
    });
    other.mill = 1;
    const m = Math.round(d * 10) / 10;
    if (mine) {
      top = Math.max(top, m);
      say(
        late
          ? 'Belly flop! ' + m + ' meters, all of it splash.'
          : e < 0.14
            ? 'Perfect take-off! ' + m + ' meters!'
            : m + ' meters. ' + (z > -6.55 ? 'A little early.' : 'A little late.'),
      );
    }
    const x2 = X + 1.35;
    for (let t = 0; t < 2.6; t += clock.frameSeconds) {
      const u = t / 2.6;
      const x = lerp(X, x2, smoothstep(0, 0.4, u));
      const zz = lerp(z1, -2.3, smoothstep(0.08, 1, u));
      const dx = x - other.pos.x;
      const dz = zz - other.pos.z;
      other.activity = 'do';
      other.pose = 'stand';
      other.wantYaw = Math.atan2(dx, dz);
      other.pos.set(x, -0.27 * other.root.scale.x * (1 - smoothstep(0.78, 0.98, u)), zz);
      other.v = 1;
      if (chancePerFrame(0.2)) {
        emitParticles('drop', vec3(x, 0.12, zz), 1, {
          z: 0.07,
          g: 3,
          vy: 0.8,
        });
      }
      yield seconds(0);
    }
    other.mill = 0;
    other.v = 0;
    other.pos.y = 0;
    other.free = false;
    other.isSolid = 0;
    const s = freeCell(mine ? x2 : x2 + 1.7, mine ? -1.5 : -1);
    walkTo(other, s[0], s[1]);
    yield untilStill(other);
    wetShake(other);
    sound.splash();
    yield seconds(0.9);
  };
  try {
    C.forEach((c) => {
      walkTo(c.q, -4.6, -0.6);
    });
    frameActivity(pet, () => [
      -7.5,
      0.35,
      clamp(
        session.selectedPet.script && session.selectedPet.free ? session.selectedPet.pos.z : -4.6,
        -8.8,
        -4.6,
      ),
      4.6,
      5,
      0.36,
      1.35,
    ]);
    say('Run down the dock and tap Jump! on the gold plank. Three dives.');
    for (let r = 0; r < 3; r++) {
      showGameButtons([
        [
          'Jump!',
          () => {
            tap = 1;
          },
        ],
      ]);
      yield* dive(pet, true);
      hideGameButtons();
      if (C[0] && r === 0) {
        holdPose(pet, 'sit', -1.4, vec3(X, 0.6, -5));
        say(C[0].q.data.name + '’s turn!');
        yield* dive(C[0].q, false);
      }
    }
    const pay = top > 4.6 ? 5 : top > 3.6 ? 3 : 2;
    earnCoins(pay, 'dockd', REWARDS.diveOffDockConsolation.cooldownSeconds);
    if (top > best) {
      savedGame.dk = top;
      sound.yay();
    }
    holdPose(pet, 'sit', angleTowardCamera(pet), camera3d.position);
    pet.delight = 0.9;
    changeNeed(pet, 'joy', 12);
    changeNeed(pet, 'clean', 8);
    changeNeed(pet, 'energy', -9);
    say(
      'Longest dive: ' +
        top +
        ' meters' +
        (top > best ? ', a new record!' : '. Record: ' + best + '.') +
        ' ' +
        coinText(pay) +
        ' earned.',
    );
    saveGame();
    yield seconds(2.4);
  } finally {
    hideGameButtons();
    scene.remove(rg);
    for (const other of [pet, ...C.map((c) => c.q)]) {
      other.free = false;
      other.isSolid = 0;
      other.mill = 0;
      if (!other.leapArc) {
        other.pos.y = 0;
      }
    }
    releaseCrew(C);
  }
}
