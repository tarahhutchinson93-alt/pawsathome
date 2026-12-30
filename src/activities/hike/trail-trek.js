/**
 * What lies across the path
 */
import * as THREE from 'three';
import { creekModel, fallenTree, leaningTree, mudPatch, rockPile, stileModel } from './stepping-obstacles.js';
import { ACTIVITIES } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, ease, lerp, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { animalSpeak, faceVisitor, strollTo } from '../../creatures/animal-behavior.js';
import { deerModel } from '../../creatures/deer.js';
import { marmotModel, rabbitModel } from '../../creatures/farm-animals.js';
import { animateCritter, birdModel, butterflyModel, squirrelModel } from '../../creatures/small-wildlife.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, canvas, placeAt, scene, treePalette } from '../../engine/renderer.js';
import { group, roundedBox } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { fadeScreen } from '../../game/scenes.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { ROCK_COLORS } from '../../outings/countryside.js';
import { OUTINGS, leafTree, pineTree } from '../../outings/destinations.js';
import { birchTree, fernModel, mushroomModel, trailBlaze } from '../../outings/hike-trail.js';
import { setStatus } from '../../pets/behavior/furniture-use.js';
import { seniorAmount, stageOf } from '../../pets/growth/life-stages.js';
import { drive } from '../../pets/personality/breed-drives.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose, stopPetScript, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { outing } from '../../state/outing.js';
import { props } from '../../state/props.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';
import { drawTray } from '../../ui/toolbar.js';

export let trailButton = null;

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  canvas.addEventListener('pointerdown', () => {
    if (outing.trailObstacles && trailButton) {
      trailButton('tap');
    }
  });
  ACTIVITIES.trek = function* (pet) {
    const O = OUTINGS.hike;
    const lv = (savedGame.hk = savedGame.hk || 0);
    const D = drive(pet.data);
    const fit = (D.run + D.herd * 0.6 + D.pull * 0.7 + 1) * (1 - 0.5 * seniorAmount(pet.data));
    const N = 7 + Math.min(10, lv);
    const sp =
      lerp(1.95, 2.75, clamp(lv / 9, 0, 1)) *
      (pet.model.cat ? 0.88 : 1) *
      (stageOf(pet.data) === 0 ? 0.82 : 1) *
      (1 - 0.12 * seniorAmount(pet.data));
    const w = (outing.trailObstacles = new THREE.Group());
    const near = O.near;
    const PX = -1.4;
    const PZ = 0.85;
    const sz = pet.root.scale.x * pet.model.H;
    const os = clamp(sz / 0.5, 0.62, 1.12);
    const T = lerp(0.5, 0.66, clamp((sz - 0.2) / 0.4, 0, 1)) * (1 + 0.08 * seniorAmount(pet.data));
    scene.add(w);
    w.userData.wet = 0.06;
    let off = 0;
    let ok = 0;
    let req = null;
    /* lay out the walk */
    const obs = [];
    const bag = [];
    let gx = 10.4;
    const kinds = ['log', 'creek', 'rock', 'stile', 'duck', 'mud'];
    for (let i = 0; i < N; i++) {
      if (!bag.length) {
        bag.push(...kinds.filter((k) => lv > 0 || i > 2 || k !== 'duck').sort(() => Math.random() - 0.5));
      }
      let k = bag.pop();
      if (obs.length && obs[obs.length - 1].k === k) {
        k = kinds[(kinds.indexOf(k) + 1) % 4];
      }
      const H = sz * 1.32 + 0.06;
      const o =
        k === 'log'
          ? fallenTree(os)
          : k === 'creek'
            ? creekModel(os)
            : k === 'rock'
              ? rockPile(os)
              : k === 'stile'
                ? stileModel(os)
                : k === 'mud'
                  ? mudPatch(os)
                  : leaningTree(os, H);
      placeAt(w, o.g, gx, 0, PZ);
      obs.push({
        ...o,
        k,
        x: gx,
        hit: 0,
        done: 0,
      });
      gx += randomBetween(5.4, 4) * lerp(1, 0.84, clamp(lv / 9, 0, 1));
    }
    const end = gx + 1.6;
    const clr = (x, m) => obs.every((o) => Math.abs(o.x - x) > m);
    /* forest on both sides, grass, trail markers */
    for (let i = 0; i < 46; i++) {
      const x = 6 + (i * (end + 16)) / 46 + randomBetween(0.5, -0.5);
      const z = randomBetween(-1.9, -6.4);
      const k = i % 6;
      const o =
        k === 0 || k === 3
          ? pineTree(randomBetween(1.75, 1.05), pick(['#4f8468', '#477a5e', '#5a8f6c']))
          : k === 1
            ? birchTree(randomBetween(1.25, 0.85))
            : k === 2
              ? ROCK_COLORS(randomBetween(0.5, 0.22))
              : k === 4
                ? leafTree(randomBetween(1.05, 0.75), treePalette())
                : fernModel(randomBetween(1.2, 0.8));
      placeAt(
        w,
        o,
        x,
        k === 2 ? 0.05 : 0,
        k === 5 || k === 2 ? randomBetween(-0.55, -1.7) : Math.min(z, -2.2),
        i,
      );
    }
    for (let i = 0; i < 20; i++) {
      const x = 6 + (i * (end + 12)) / 20;
      if (!clr(x, 0.9)) {
        continue;
      }
      const o =
        i % 3 === 0
          ? fernModel(randomBetween(1, 0.7))
          : i % 3 === 1
            ? ROCK_COLORS(randomBetween(0.18, 0.1))
            : season.isWinter
              ? ROCK_COLORS(0.1)
              : mushroomModel(randomBetween(1.6, 1), pick(['#e0503f', '#d99a5a']));
      placeAt(w, o, x, 0, i % 2 ? randomBetween(2.35, 1.95) : randomBetween(-0.05, -0.3), i);
    }
    for (let x = 9, i = 1; x < end; x += 9, i++) {
      placeAt(w, trailBlaze(), x + 1.6, 0, -0.12, 0.2);
    }
    const gr = near.children.find((o) => o.isInstancedMesh);
    if (gr) {
      for (let x = 19; x < end + 18; x += 19) {
        const c = gr.clone();
        const M0 = new THREE.Matrix4();
        const Z = new THREE.Matrix4().makeScale(0, 0, 0);
        const e = new THREE.Vector3();
        c.position.x = x;
        for (let i = 0; i < c.count; i++) {
          c.getMatrixAt(i, M0);
          e.setFromMatrixPosition(M0);
          if (
            obs.some(
              (o) =>
                (o.wet || o.mud) &&
                Math.abs(e.x + x - o.x) < (o.wet ? 0.78 : 0.6) * Math.max(0.8, os) &&
                (o.wet || Math.abs(e.z - PZ) < 0.95),
            )
          ) {
            c.setMatrixAt(i, Z);
          }
        }
        c.instanceMatrix.needsUpdate = true;
        c.receiveShadow = true;
        c.frustumCulled = false;
        w.add(c);
      }
    }
    /* a stone cairn and a bench at the end */
    const ca = new THREE.Group();
    [
      [0.26, 0.12],
      [0.2, 0.32],
      [0.15, 0.48],
      [0.1, 0.6],
    ].forEach(([r, y], i) => {
      const q = ROCK_COLORS(r, '#a79f93', 0.55);
      q.position.set((i % 2) * 0.03, y, 0);
      ca.add(q);
    });
    placeAt(w, ca, end + 1.9, 0, -0.25);
    {
      const b = group(
        roundedBox(1, 0.06, 0.3, 0.02, wood('#a87f55'), 0, 0.34, 0),
        roundedBox(1, 0.2, 0.045, 0.02, wood('#a87f55'), 0, 0.56, -0.14),
      );
      for (const s of [-0.38, 0.38]) {
        b.add(roundedBox(0.07, 0.34, 0.26, 0.02, wood('#8a6242'), s, 0.17, 0));
      }
      placeAt(w, b, end + 0.4, 0, -0.65);
    }
    const LV = [];
    const add = (o, x, z, ry, f) => {
      placeAt(w, o, x, 0, z, ry);
      const c = {
        o,
        x,
        z,
        t: randomBetween(3),
        p: randomBetween(6),
        f,
        s: 0,
      };
      LV.push(c);
      return c;
    };
    const dT = () => PX + off;
    const go2 = (c, dt, sp2, x, z) => strollTo(c, dt, sp2, x, z);
    const graze = (c, dt, up) => {
      const h = c.o.userData.head;
      h.rotation.x = lerp(h.rotation.x, up ? 0 : 1.95 + Math.sin(clock.now * 2 + c.p) * 0.06, ease(4, dt));
      c.o.userData.tail2.rotation.z = Math.sin(clock.now * (up ? 14 : 3) + c.p) * 0.35;
    };
    const boing = (c, dt, sp2, x, z) => {
      go2(c, dt, sp2, x, z);
      c.bp = (c.bp || 0) + dt * 6.4;
      c.o.position.y = Math.max(0, Math.sin(c.bp)) * 0.3;
      const h = c.o.userData.head;
      if (h) {
        h.rotation.x = lerp(h.rotation.x, -0.1, ease(6, dt));
      }
    };
    const spot = (u) => {
      let x = 5 + (end - 8) * u;
      for (let i = 0; i < 8 && !clr(x, 1.5); i++) {
        x += 0.5;
      }
      return x;
    };
    {
      const x = spot(0.12);
      add(deerModel(false, false), x, -2.2, 0.7, (c, dt) => {
        const d = c.o.position.x - dT();
        graze(c, dt, d < 3.4 && d > -2.5);
        if (d < 3.4) {
          faceVisitor(c.o, Math.atan2(dT() - c.o.position.x, PZ - c.o.position.z), dt, 2);
        }
      });
      add(deerModel(true), x + 0.75, -1.75, -0.4, (c, dt) => {
        const d = c.o.position.x - dT();
        graze(c, dt, d < 3);
        if (d < 2.2 && d > -3 && !c.s) {
          c.s = 1;
        }
        if (c.s) {
          boing(c, dt, 1.5, x - 0.55, -2.9);
        }
      });
    }
    {
      const x = spot(0.42);
      add(deerModel(false, true), x, -1.7, -1.2, (c, dt) => {
        const d = c.o.position.x - dT();
        if (d < 3.6) {
          c.s += dt;
        }
        if (c.s > 0.35) {
          boing(c, dt, 3.1, x + 7, -7.4);
        } else {
          graze(c, dt, c.s > 0);
        }
      });
    }
    {
      const x = spot(0.72);
      for (let i = 0; i < 2; i++) {
        add(deerModel(false, false), x - i * 1.1, -2.6 - i * 0.4, 1.5, (c, dt) => {
          const d = x - dT();
          if (d < 2.4) {
            c.s = 1;
          }
          if (c.s && c.o.position.x < x + 9) {
            boing(c, dt, sp + 0.75 - i * 0.12, x + 10, -2.5 - i * 0.45);
          } else {
            c.o.position.y = 0;
            graze(c, dt, c.s);
          }
        });
      }
    }
    for (const u of [0.06, 0.3, 0.55, 0.82]) {
      const x = spot(u);
      const z0 = randomBetween(1.1, 0.5);
      const sd = chance(0.5) ? -1 : 1;
      add(rabbitModel(), x, z0, -1.4, (c, dt) => {
        const d = c.o.position.x - dT();
        if (d < 3.1) {
          c.s = 1;
        }
        if (c.s) {
          go2(c, dt, 2.7, x + 1.4, sd < 0 ? -2.4 : 3.4);
          const m = Math.hypot(c.o.position.x - x - 1.4, c.o.position.z - (sd < 0 ? -2.4 : 3.4)) > 0.1;
          c.bp = (c.bp || 0) + dt * 11;
          c.o.position.y = m ? Math.abs(Math.sin(c.bp)) * 0.17 : 0;
        } else {
          c.o.userData.bob.rotation.x = -0.12 + Math.sin(clock.now * 5 + c.p) * 0.03;
        }
      });
    }
    for (const u of [0.22, 0.64]) {
      const x = spot(u);
      add(squirrelModel(), x, 1.6, 2.6, (c, dt) => {
        const d = c.o.position.x - dT();
        if (d < 3.6) {
          c.s = 1;
        }
        if (c.s) {
          const m = !go2(c, dt, 2.4, x + 0.5, -2);
          c.bp = (c.bp || 0) + dt * 13;
          c.o.position.y = m ? Math.abs(Math.sin(c.bp)) * 0.08 : 0;
        }
      });
    }
    {
      const x = spot(0.5);
      const r = ROCK_COLORS(0.36, '#a79f93', 0.8);
      placeAt(w, r, x, 0.1, -1.25);
      const c = add(marmotModel(), x, -1.25, 0.2, (c, dt) => {
        const d = c.o.position.x - dT();
        c.o.position.y = 0.36 - (d < 0.9 && d > -3 ? 0.6 * smoothstep(0.9, 0.2, d) : 0);
        faceVisitor(c.o, Math.atan2(dT() - c.o.position.x, PZ - c.o.position.z), dt, 4);
        if (d < 3.2 && !c.s) {
          c.s = 1;
          animalSpeak('marm', null, 1, 0.5);
        }
      });
      c.o.position.y = 0.36;
    }
    for (const u of [0.17, 0.6]) {
      const x = spot(u);
      for (let i = 0; i < 3; i++) {
        add(birdModel(), x + i * 0.28, 0.35 + (i % 2) * 0.4, i * 2, (c, dt) => {
          const d = x - dT();
          const W = c.o.userData.w;
          if (d < 2.7 + i * 0.12) {
            c.s += dt;
          }
          if (c.s > 0) {
            c.o.position.x += dt * (1.2 + i * 0.4);
            c.o.position.y += dt * (1.5 + c.s * 1.4);
            c.o.position.z -= dt * 1.6;
            c.o.rotation.y = 2.5;
            for (const q of W) {
              q.rotation.z = q.userData.s * (0.35 + Math.sin(clock.now * 34 + i) * 0.95);
            }
          } else {
            c.o.rotation.x = Math.max(0, Math.sin(clock.now * 5 + c.p)) * 0.35;
            for (const q of W) {
              q.rotation.z = 0;
            }
          }
        });
      }
    }
    if (!season.isWinter) {
      for (const u of [0.1, 0.36, 0.7, 0.9]) {
        const x = spot(u);
        add(butterflyModel(), x, -0.3, 0, (c, dt) => {
          c.o.position.set(
            x + Math.sin(clock.now * 0.8 + c.p) * 0.7,
            0.65 + Math.sin(clock.now * 2.1 + c.p) * 0.22,
            -0.2 + Math.cos(clock.now * 0.6 + c.p) * 0.5,
          );
          for (const q of c.o.userData.w) {
            q.rotation.y = q.userData.s * Math.sin(clock.now * 17 + c.p) * 1.05;
          }
        });
      }
    }
    /* friends come too, in a line behind, instead of standing on a moving hill */
    const pals = petsHere().filter((other) => other !== pet && other.root.visible && !other.free);
    const lenOf = (other) => other.root.scale.x * (other.model.L + other.model.hs * 1.7);
    pals.sort((a, b) => lenOf(a) - lenOf(b));
    let bx = -(lenOf(pet) * 0.5 + 0.12);
    pals.forEach((other, i) => {
      stopPetScript(other);
      if (pet.script) {
        pet.script.ps.push(other);
        other.script = pet.script;
      }
      other.activity = 'do';
      other.t = 99;
      {
        const L = lenOf(other);
        bx -= L * 0.5;
        other.sl = [bx, i % 2 ? -0.62 : -0.3];
        bx -= L * 0.5 - 0.1;
      }
      other.ob = {};
      other.lab = 'hiking along';
    });
    /* the ones already standing about stay where they are on the hill */
    const home0 = O.crit.map((c) => [c, c.own, c.o.position.x, c.o.position.z]);
    for (const c of O.crit) {
      if (c.k !== 'eagle') {
        c.own = 1;
      }
    }
    const cr0 = O.crit.slice();
    const mp = O.land.material.map;
    const pm = O.path.material.map;
    const sc = (dx) => {
      off += dx;
      w.position.x = -off;
      near.position.x = -off;
      if (O.hillG) {
        O.hillG.position.x = -off * 0.3;
      }
      O.far1.position.x = -off * 0.03;
      mp.offset.x = (off / 68) * 11;
      pm.offset.x = (off / 40) * pm.repeat.x;
      for (const c of cr0) {
        if (c.k !== 'eagle') {
          c.o.position.x -= dx;
          const L = c.o.userData.lp;
          if (L) {
            L[0] -= dx;
          }
        }
      }
    };
    walkTo(pet, PX, PZ, true);
    for (const q of pals) {
      walkTo(q, ...freeCell(clamp(PX + q.sl[0], -5.2, 5), PZ + q.sl[1]), true);
    }
    yield untilStill(pet);
    holdPose(pet, 'stand', Math.PI / 2, null);
    setStatus(pet, 'hiking the long trail');
    props.bowls.visible = false;
    const press = (k) => {
      const nx = obs.find((q) => !q.hit);
      if (!nx || req) {
        return;
      }
      const d = nx.x - off - PX;
      if (k === 'tap') {
        k = nx.duck ? 'duck' : 'hop';
      }
      if ((k === 'hop' && nx.duck) || (k === 'duck' && !nx.duck)) {
        if (d < 2.4) {
          say(nx.duck ? 'That one’s too high to jump. Duck!' : 'Better to hop over that one!');
        }
        return;
      }
      if (d > 2.3) {
        if (k === 'hop' && !(pet.jumpTime < 1)) {
          pet.hop(0.13);
        }
        return;
      }
      req = nx;
    };
    trailButton = press;
    session.gameButtons = [
      ['Hop!', () => press('hop')],
      ['Duck!', () => press('duck')],
    ];
    drawTray();
    say('Trail ' + (lv + 1) + '. Hop over what’s on the ground, duck under what hangs low.');
    pet.free = true;
    pet.mill = 1;
    for (const q of pals) {
      q.free = true;
      q.mill = 1;
    }
    try {
      yield seconds(0.7);
      let v = 0;
      while (off < end) {
        v = lerp(v, off > end - 2.2 ? 0.95 : sp, ease(2, clock.frameSeconds));
        const dx = v * clock.frameSeconds;
        sc(dx);
        pet.activity = 'do';
        pet.v = v;
        pet.fast = true;
        pet.wantYaw = Math.PI / 2;
        pet.look = null;
        pet.pos.x = PX;
        pet.pos.z = PZ;
        let wet = 0.05;
        const lead = v * T * 0.5;
        for (const c of LV) {
          if (Math.abs(c.o.position.x - off) < 15) {
            c.t -= clock.frameSeconds;
            c.f(c, clock.frameSeconds);
            animateCritter(c.o, clock.frameSeconds);
          }
        }
        for (const o of obs) {
          const d = o.x - off - PX;
          if (o.wet) {
            wet = Math.max(wet, clamp(1 - Math.abs(d) / 5, 0, 1) * 0.7);
            for (const f of o.g.userData.fo) {
              f.position.z += clock.frameSeconds * 0.9;
              if (f.position.z > 4) {
                f.position.z = -3.8;
              }
            }
          }
        }
        w.userData.wet = wet;
        const nx = obs.find((q) => !q.hit);
        let duck = false;
        if (req && !req.done) {
          const d = req.x - off - PX;
          if (req.duck) {
            duck = d < 1.5;
            if (d < -0.55) {
              req.done = 1;
              req.hit = 2;
              ok++;
              sound.coin();
              emitParticles('star', pet.headPos(), 2, {
                z: 0.1,
              });
              req = null;
            }
          } else if (d <= lead) {
            pet.bound(Math.max(0.22, req.h + 0.1 + sz * 0.16), T);
            sound.tone(260, 420, 0.12, 'sine', 0.05);
            req.hit = 2;
            req.done = 1;
            ok++;
            req = null;
            setTimeout(() => {
              if (outing.trailObstacles === w) {
                sound.coin();
              }
            }, T * 620);
          }
        } else if (nx) {
          const d = nx.x - off - PX;
          if (d < (nx.duck ? 0.34 : 0.2 + sz * 0.35)) {
            nx.hit = 1;
            v *= 0.4;
            if (nx.duck) {
              sound.tone(170, 110, 0.12, 'triangle', 0.14);
              emitParticles('leaf', vec3(PX + 0.3, sz * 1.4, PZ), 5, {
                z: 0.1,
              });
              pet.shake = 0.5;
              say(pick(['Bonk! A face full of leaves.', 'Oof. Low branch.']));
            } else if (nx.wet) {
              sound.splash();
              emitParticles('drop', vec3(PX + 0.2, 0.15, PZ), 12, {
                z: 0.11,
                g: 4,
                sp: 2,
                vy: 1.6,
              });
              pet.bound(0.16, 0.42);
              say('Splash! Straight through the middle.');
            } else if (nx.mud) {
              sound.splash();
              emitParticles('dirtB', vec3(PX + 0.2, 0.1, PZ), 9, {
                z: 0.1,
                g: 4,
                vy: 1.3,
              });
              changeNeed(pet, 'clean', -7);
              say('Squelch. Muddy paws!');
            } else {
              sound.tone(180, 110, 0.12, 'triangle', 0.14);
              emitParticles('dirt', vec3(PX + 0.25, 0.12, PZ), 5, {
                z: 0.09,
                g: 3,
              });
              pet.bound(nx.h + 0.06, 0.5);
              say(pick(['Oops, a scramble over the top.', 'Wobble… and over.', 'Paws up next time!']));
            }
          }
        }
        pet.pose = duck ? 'duck' : 'stand';
        if (pet.jumpTime < 1) {
          pet.ljp = 1;
        } else if (pet.ljp) {
          pet.ljp = 0;
          emitParticles('dirt', vec3(PX + 0.15, 0.04, PZ), 3, {
            z: 0.06,
          });
          sound.tone(130, 80, 0.07, 'sine', 0.09);
        }
        for (const other of pals) {
          const tx = PX + other.sl[0];
          const tz = PZ + other.sl[1];
          const k = ease(2.2, clock.frameSeconds);
          const ex = tx - other.pos.x;
          other.pos.x += clamp(ex * k * 2, -1.4 * clock.frameSeconds, 1.4 * clock.frameSeconds);
          other.pos.z = lerp(other.pos.z, tz, k);
          other.activity = 'do';
          other.t = 99;
          other.v = clamp(v + clamp(ex * 2, -0.6, 1.2), 0.3, 4);
          other.fast = true;
          other.wantYaw = Math.PI / 2;
          other.look = null;
          const Q = other.root.scale.x * other.model.H;
          const TT = lerp(0.48, 0.66, clamp((Q - 0.2) / 0.4, 0, 1));
          let dk = false;
          for (const [i, o] of obs.entries()) {
            const d = o.x - off - other.pos.x;
            if (o.duck) {
              if (d < 1.1 && d > -0.5 && Q * 1.75 > o.h) {
                dk = true;
              }
            } else if (!other.ob[i] && d <= v * TT * 0.5) {
              other.ob[i] = 1;
              if (d > -1) {
                other.bound(Math.max(0.2, o.h + 0.08 + Q * 0.14), TT);
              }
            }
          }
          other.pose = dk ? 'duck' : 'stand';
        }
        yield seconds(0);
      }
      session.gameButtons = null;
      drawTray();
      trailButton = null;
      pet.v = 0;
      pet.mill = 0;
      pet.free = false;
      pet.pose = 'stand';
      for (const q of pals) {
        q.v = 0;
        q.mill = 0;
        q.free = false;
        holdPose(q, 'sit', 0, camera3d.position);
      }
      const mi = (end * 0.055 * (1 + fit * 0.12)).toFixed(1);
      const need = Math.ceil(N * 0.7);
      earnCoins(Math.max(2, ok), 'trek', REWARDS.walkTheTrail.cooldownSeconds);
      changeNeed(pet, 'joy', 10 + fit * 3);
      for (const other of pals) {
        if (!other.isVisitor) {
          changeNeed(other, 'joy', 8);
          changeNeed(other, 'energy', -5);
        }
      }
      changeNeed(pet, 'energy', -9 / Math.max(0.7, fit * 0.6));
      if (ok >= need) {
        savedGame.hk = lv + 1;
        sound.yay();
        emitParticles('star', pet.headPos(), 8);
      }
      holdPose(pet, 'sit', 0, camera3d.position);
      pet.wag = 1;
      pet.delight = 0.8;
      say(
        ok +
          ' of ' +
          N +
          ' clean over ' +
          mi +
          ' miles' +
          (pals.length ? ', all together' : '') +
          '. ' +
          (ok >= need
            ? 'Next time: trail ' + (lv + 2) + ', a little longer.'
            : 'Get ' + need + ' to unlock the next trail.') +
          (D.run + D.pull + D.herd > 1.4
            ? ' ' + pet.data.name + ' could do that all day.'
            : D.lap > 0.6
              ? ' ' + pet.data.name + ' would now like to be carried.'
              : ''),
      );
      for (let t = 0; t < 4.2; t += clock.frameSeconds) {
        for (const c of LV) {
          if (Math.abs(c.o.position.x - off) < 15) {
            c.f(c, clock.frameSeconds);
            animateCritter(c.o, clock.frameSeconds);
          }
        }
        yield seconds(0);
      }
      fadeScreen();
    } finally {
      session.gameButtons = null;
      drawTray();
      trailButton = null;
      props.bowls.visible = true;
      for (const other of [pet, ...pals]) {
        other.mill = 0;
        other.v = 0;
        other.free = false;
        other.bd = 0;
        other.jumpTime = 9;
        other.ground();
      }
      const keep = gr && gr.geometry;
      scene.remove(w);
      w.traverse((o) => {
        if (o.geometry && !o.geometry.fz && o.geometry !== keep && !o.geometry.attributes.fz) {
          o.geometry.dispose();
        }
      });
      if (outing.trailObstacles === w) {
        outing.trailObstacles = null;
      }
      near.position.x = 0;
      if (O.hillG) {
        O.hillG.position.x = 0;
      }
      O.far1.position.x = 0;
      mp.offset.x = 0;
      pm.offset.x = 0;
      for (const [c, own, x, z] of home0) {
        c.own = own;
        c.tx = null;
        if (c.k !== 'eagle') {
          c.o.position.x = x;
          c.o.position.z = z;
          const L = c.o.userData.lp;
          if (L) {
            L[0] = x;
            L[1] = z;
            L[2] = 0;
          }
        }
      }
    }
    yield seconds(0.4);
  };
}
