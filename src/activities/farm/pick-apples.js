import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { lerp, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { cylinder, group, sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount } from '../../pets/growth/life-stages.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export /* apples: read the shadow, get underneath */
function* pickApples(pet) {
  const X = [6.8, 7.9, 9];
  const z = -1.35;
  const N = 7;
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshBasicMaterial({
      color: '#2a3a18',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.renderOrder = 3;
  scene.add(sh);
  let a = null;
  let ok = 0;
  let go = null;
  setStatus(pet, 'catching apples');
  session.gameButtons = ['Left', 'Middle', 'Right'].map((n, i) => [
    n,
    () => {
      go = i;
    },
  ]);
  try {
    walkTo(pet, X[1], z, true);
    yield untilStill(pet);
    holdPose(pet, 'sit', 0, vec3(X[1], 2.4, z));
    say('Watch for the shadow, then send ' + pet.data.name + ' under it!');
    drawTray();
    yield seconds(1.6);
    for (let r = 0; r < N; r++) {
      const i = (Math.random() * 3) | 0;
      const gold = r === N - 1 || chance(0.15);
      const T =
        lerp(2.1, 1.2, r / (N - 1)) *
        (pet.model.cat ? 0.95 : 1) *
        (1 + 0.25 * seniorAmount(pet.data)) *
        (1 + Math.max(0, 0.5 - pet.root.scale.x) * 0.6);
      a = group(
        sphere(0.09, matte(gold ? '#f0c14e' : '#e0453a'), 0, 0, 0, 1, 0.95, 1, 14),
        cylinder(0.008, 0.008, 0.06, matte('#6a4630'), 0, 0.1, 0, 5),
      );
      a.position.set(X[i], 2.5, z);
      scene.add(a);
      sh.position.set(X[i], 0.02, z);
      sound.tone(500, 420, 0.1, 'triangle', 0.07);
      go = null;
      for (let t = 0; t < T; t += clock.frameSeconds) {
        const u = t / T;
        sh.material.opacity = 0.12 + 0.4 * u;
        sh.scale.setScalar(0.5 + 0.7 * u);
        a.position.y = u < 0.35 ? 2.5 + Math.sin(t * 30) * 0.015 : lerp(2.5, 0.12, ((u - 0.35) / 0.65) ** 2);
        if (go != null) {
          const x = X[go];
          go = null;
          walkTo(pet, x, z, true);
        }
        yield seconds(0);
      }
      const hit = Math.abs(pet.pos.x - X[i]) < 0.42;
      if (hit) {
        ok += gold ? 2 : 1;
        pet.hop(0.16);
        pet.open(0.3);
        sound.coin();
        emitParticles('star', vec3(X[i], 0.5, z), gold ? 7 : 3);
        scene.remove(a);
        a = null;
        if (gold) {
          say('The golden one! That counts double.');
        }
      } else {
        sound.tone(200, 120, 0.12, 'triangle', 0.12);
        emitParticles('dirt', vec3(X[i], 0.05, z), 3, {
          z: 0.06,
        });
        pet.headTiltTimer = 0.8;
        pet.headTiltAngle = 0.3;
        for (let t = 0; t < 0.5; t += clock.frameSeconds) {
          a.position.x += clock.frameSeconds * 0.9;
          a.rotation.z -= clock.frameSeconds * 9;
          a.position.y = 0.09;
          yield seconds(0);
        }
        scene.remove(a);
        a = null;
      }
      sh.material.opacity = 0;
      yield seconds(0.35);
    }
    session.gameButtons = null;
    drawTray();
    walkTo(pet, 6, -1.05, true);
    yield untilStill(pet);
    holdPose(
      pet,
      'sniff',
      angleTo(pet, {
        x: 5.75,
        z: -1.55,
      }),
    );
    yield seconds(0.8);
    earnCoins(Math.max(1, ok), 'apples', REWARDS.pickApples.cooldownSeconds);
    holdPose(pet, 'sit', 0, camera3d.position);
    changeNeed(pet, 'joy', 8 + ok);
    pet.delight = 0.8;
    say(ok >= N ? 'A full basket! Not one bruise.' : ok + ' apples for the basket. Pie for everybody.');
    yield seconds(2);
  } finally {
    session.gameButtons = null;
    drawTray();
    if (a) {
      scene.remove(a);
    }
    scene.remove(sh);
  }
}
