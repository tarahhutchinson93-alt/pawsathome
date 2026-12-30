/**
 * Birthdays
 */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { extensible } from '../../core/extensible.js';
import { byId, clamp, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { TAU, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, scene } from '../../engine/renderer.js';
import { cylinder, roundedBox, sphere } from '../../engine/shapes.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, pets, say } from '../../game/session.js';
import { currentPlaceKey, enterPlace, isTrip, ownPets } from '../../house/travel.js';
import { toysOut } from '../behavior/furniture-use.js';
import { rebuildPet } from './aging.js';
import { ageText, monthsPerHour, stageForAge, stageOf } from './life-stages.js';
import { writeDiary } from '../personality/nature.js';
import { isPetFree } from '../social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  stopPetScript,
  untilStill,
  walkTo,
} from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { session } from '../../state/session.js';
import { drawPetTabs, selectPet } from '../../ui/hud.js';
import { drawTray, setMenu } from '../../ui/toolbar.js';
import { ITEMS_BY_ID, WARDROBE_ITEMS, bowModel } from '../../wardrobe/base-items.js';

export const ordinal = (n) =>
  n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const nextBirthdayAge = (a) => (a < 6 ? 6 : (Math.floor(a / 12 + 1e-6) + 1) * 12);
export const birthdayName = (d) => (d.nb === 6 ? 'growing-up day' : ordinal(d.nb / 12) + ' birthday');

export const nextText = (d) => {
  if (savedGame.grow === 'off') {
    return 'Birthdays are paused';
  }
  const h = (d.nb - d.age) / Math.max(0.001, monthsPerHour(d));
  const t =
    h < 1 ? 'less than an hour' : 'about ' + Math.round(h) + (Math.round(h) === 1 ? ' hour' : ' hours');
  return (d.nb === 6 ? 'Growing-up day' : 'Turns ' + d.nb / 12) + ' in ' + t + ' of play';
};

export function growOffline() {}

export function showBirthdayButton() {
  const p = ownPets().find((q) => q.data.due);
  const b = byId('bday');
  b.hidden = !p || session.isPartyOn || session.mode !== 'play';
  if (p) {
    b.textContent =
      p.data.nb === 6
        ? 'Celebrate ' + p.data.name + ' growing up'
        : 'Throw ' + p.data.name + '’s birthday party';
    b.onclick = () => throwParty(p);
  }
}

export function updateDueBirthdays(dt) {
  for (const p of ownPets()) {
    if (
      p.data.due &&
      !session.isPartyOn &&
      session.mode === 'play' &&
      (p.dueT = (p.dueT || 0) + dt) > 900 &&
      isPetFree(p)
    ) {
      const n = celebrateGrowth(p);
      say(n.data.name + ' turned ' + ageText(n.data) + ' today, very quietly.');
      showBirthdayButton();
      break;
    }
  }
}

export function celebrateGrowth(pet) {
  const d = pet.data;
  const s0 = stageOf(d);
  writeDiary(
    d.name +
      ' celebrated ' +
      (d.nb === 6 ? 'growing up' : 'turning ' + d.nb / 12) +
      (stageForAge(d.nb) !== s0
        ? ' and is now ' + ['a baby', 'a youngster', 'all grown up', 'a wise old senior'][stageForAge(d.nb)]
        : '') +
      '.',
  );
  d.age = d.nb;
  d.stg = stageForAge(d.age);
  d.nb = nextBirthdayAge(d.age);
  d.due = 0;
  const k = pet.loc;
  stopPetScript(pet);
  pet.leapArc = null;
  const n = rebuildPet(pet);
  n.loc = k;
  saveGame();
  drawPetTabs();
  return n;
}

export function cakeModel(n) {
  const g = new THREE.Group();
  const f = matte('#f9c3d0');
  const w = matte('#fffaf0');
  g.add(
    cylinder(0.42, 0.44, 0.025, matte('#e8edf2'), 0, 0.015, 0, 36),
    cylinder(0.31, 0.32, 0.16, matte('#fff1dc'), 0, 0.11, 0, 36),
    cylinder(0.32, 0.32, 0.045, f, 0, 0.2, 0, 36),
    cylinder(0.2, 0.2, 0.13, matte('#fff1dc'), 0, 0.28, 0, 32),
    cylinder(0.21, 0.21, 0.04, f, 0, 0.355, 0, 32),
  );
  for (let i = 0; i < 14; i++) {
    const a = i * 0.449;
    g.add(sphere(0.03, w, Math.cos(a) * 0.315, 0.215, Math.sin(a) * 0.315, 1, 1, 1, 10));
    if (i < 9) {
      g.add(sphere(0.024, w, Math.cos(a * 1.55) * 0.2, 0.375, Math.sin(a * 1.55) * 0.2, 1, 1, 1, 8));
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    g.add(
      sphere(
        0.011,
        matte(pick(['#e0564c', '#5fa9d8', '#f6c544', '#7fbf5a'])),
        Math.cos(a) * 0.327,
        0.05 + (i % 5) * 0.026,
        Math.sin(a) * 0.327,
        1,
        1,
        1,
        6,
      ),
    );
  }
  const b = sphere(0.045, matte('#a9714b'), 0, 0.4, 0, 1.2, 0.7, 1, 12);
  if (n > 1) {
    b.visible = false;
  }
  g.add(b);
  const fl = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = n > 1 ? 0.13 : 0;
    const c = cylinder(
      0.012,
      0.012,
      0.1,
      matte(['#5fa9d8', '#f6c544', '#e0564c', '#7fbf5a'][i % 4]),
      Math.cos(a) * r,
      0.425 + (n > 1 ? 0 : 0.03),
      Math.sin(a) * r,
      8,
    );
    const q = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 8),
      new THREE.MeshBasicMaterial({
        color: '#ffc24a',
      }),
    );
    q.scale.y = 1.8;
    q.position.set(c.position.x, c.position.y + 0.075, c.position.z);
    g.add(c, q);
    fl.push(q);
  }
  g.traverse((m) => {
    m.castShadow = true;
  });
  g.userData.fl = fl;
  return g;
}

export const confetti = (p, n = 16) => {
  for (let i = 0; i < n; i++) {
    emitParticles('conf' + (i % 5), p, 1, {
      z: 0.09,
      g: 1.6,
      vy: randomBetween(2.2, 1),
      sp: 5,
    });
  }
};

export const throwParty = extensible(function (p) {
  if (session.isPartyOn || !p.data.due) {
    return;
  }
  session.isPartyOn = true;
  sound.init();
  byId('map').hidden = byId('card').hidden = true;
  if (session.menu !== 'pet') {
    setMenu('pet');
  }
  for (const s of [...scripts]) {
    finishScript(s);
  }
  if (!isTrip(currentPlaceKey())) {
    for (const q of ownPets()) {
      if (q.loc !== currentPlaceKey() && !isTrip(q.loc)) {
        enterPlace(q);
      }
    }
  }
  if (p !== session.selectedPet) {
    selectPet(p);
  }
  const all = [
    p,
    ...pets.filter((other) => other !== p && other.loc === currentPlaceKey() && other.activity !== 'bath'),
  ].slice(0, 7);
  for (const other of all) {
    other.leapArc = null;
    other.free = false;
    other.pos.y = 0;
    other.leaving = null;
    other.petted = 0;
    other.onEat = null;
    other.busy = 0;
  }
  const cake = cakeModel(clamp((p.data.nb / 12) | 0 || 1, 1, 8));
  const hats = [];
  const G0 = [
    [0, 0.22],
    [-1.2, 0.35],
    [1.2, 0.35],
    [-2.2, 1],
    [2.2, 1],
    [-0.75, -0.75],
    [0.85, -0.75],
  ];
  cake.position.set(0, 0.02, 1.28);
  cake.scale.setScalar(0.01);
  scene.add(cake);
  props.bowls.visible = false;
  showBirthdayButton();
  let done = false;
  const s = playScript(
    all,
    (function* () {
      say('Everyone gather round! It’s ' + p.data.name + '’s ' + birthdayName(p.data) + '.');
      for (let i = 0; i < all.length; i++) {
        walkTo(all[i], ...G0[i], !all[i].model.cat);
      }
      for (let t = 0; t < 1; t += clock.frameSeconds * 2.1429) {
        cake.scale.setScalar(smoothstep(0, 1, t) * 0.98);
        yield seconds(0);
      }
      yield untilStill(...all);
      for (const [i, other] of all.entries()) {
        other.nudge(...G0[i], 0.4);
        holdPose(other, 'sit', i ? Math.atan2(-G0[i][0] * 0.5, 1.6 - G0[i][1]) : 0, vec3(0, 0.45, 1.28));
        for (const o of other.worn) {
          if (o.userData.slot === 'hat') {
            o.visible = false;
          }
        }
        for (const [b, o] of ITEMS_BY_ID.party.make(
          other.model,
          [
            ['#4fb3c9', '#ffd34d'],
            ['#f07ba0', '#fff4e2'],
            ['#8e6fc9', '#8fe0c0'],
            ['#f0803c', '#fff4e2'],
          ][i % 4],
        )) {
          other.at(b, o);
          hats.push([other, o]);
        }
        emitParticles('star', other.headPos(), 2);
        sound.pop();
        yield seconds(0.22);
      }
      const N = [523, 523, 659, 587, 523, 784, 698, 659, 587, 698, 880, 784, 659, 698, 587, 523];
      for (let i = 0; i < N.length; i++) {
        sound.tone(N[i], N[i], 0.3, 'triangle', 0.17);
        sound.tone(N[i] / 2, N[i] / 2, 0.32, 'sine', 0.09);
        if (i % 4 === 0) {
          sound.tone(N[i] / 4, N[i] / 4, 0.6, 'sine', 0.09);
        }
        for (const [j, other] of all.entries()) {
          if ((i + j) % 3 === 0) {
            other.open(0.2);
          }
          if (!other.model.cat && i % 4 === j % 4) {
            other.wag = 1;
          }
          other.headTiltTimer = 0.3;
          other.headTiltAngle = i % 2 ? 0.14 : -0.14;
        }
        cake.userData.fl.forEach((f, j) => (f.scale.y = 1.6 + Math.sin(clock.now * 13 + j) * 0.4));
        if (i % 4 === 3) {
          emitParticles('note', pick(all).headPos(), 1);
          if (chance(0.6)) {
            sound.voice(pick(all));
          }
        }
        yield seconds(0.3);
      }
      let blow = false;
      session.gameButtons = [
        [
          'Blow out the candles',
          () => {
            blow = true;
          },
        ],
      ];
      drawTray();
      say('Make a wish, ' + p.data.name + '!');
      p.look = vec3(0, 0.5, 1.28);
      holdPose(p, 'snoop');
      yield () => blow;
      session.gameButtons = null;
      drawTray();
      p.open(0.7);
      sound.tone(900, 300, 0.5, 'sine', 0.06);
      for (const f of cake.userData.fl) {
        f.visible = false;
        emitParticles('smoke', vec3(f.position.x, 0.55, 1.28 + f.position.z), 1, {
          z: 0.08,
          vy: 0.5,
        });
        yield seconds(0.1);
      }
      sound.yay();
      for (let i = 0; i < 5; i++) {
        confetti(vec3(randomBetween(1.6, -1.6), 1.1, 0.8), 11);
      }
      for (const other of all) {
        other.delight = 1;
        changeNeed(other, 'joy', 12);
        if (!other.model.cat) {
          other.hop(0.22);
          other.wag = 1;
        } else {
          other.slowBlinkTimer = 1.5;
        }
      }
      yield seconds(1.6);
      done = true;
      yield seconds(0.1);
    })(),
    () => {
      session.gameButtons = null;
      drawTray();
      for (const [, o] of hats) {
        if (o.parent) {
          o.parent.remove(o);
        }
      }
      for (const q of all) {
        if (!q.bare) {
          for (const o of q.worn) {
            o.visible = true;
          }
        }
      }
      const c = cake;
      c.userData.bye = 1;
      c.userData.drop = 0;
      c.userData.lie = 0;
      c.userData.g = 1;
      c.userData.s = 0.98;
      toysOut.push(c);
      props.bowls.visible = true;
      setTimeout(() => revealGrowth(p, done), 0);
    },
  );
  s.stage = true;
  s.key = 'party';
});

export function revealGrowth(p, done) {
  if (!pets.includes(p)) {
    session.isPartyOn = false;
    showBirthdayButton();
    return;
  }
  const s0 = stageOf(p.data);
  const n = celebrateGrowth(p);
  const grew = stageOf(n.data) !== s0;
  n.nudge(0, 0.45, 0.3);
  for (let i = 0; i < 3; i++) {
    emitParticles('star', n.headPos().add(vec3(0, -0.2, 0)), 6, {
      sp: 3,
    });
  }
  const who = n.data.name;
  const s = playScript(
    [n],
    (function* () {
      holdPose(n, 'stand', 0, camera3d.position);
      n.spinT = 1;
      sound.yay();
      say(
        grew
          ? who +
              ' has grown up! ' +
              who +
              ' is ' +
              ['a baby', 'a youngster', 'an adult', 'a senior'][stageOf(n.data)] +
              ' now.'
          : 'Happy birthday! ' + who + ' is ' + ageText(n.data) + ' old.',
      );
      confetti(n.headPos(), 18);
      yield seconds(2.4);
      const b = new THREE.Group();
      const l = new THREE.Group();
      const c = pick(['#5fa9d8', '#f27a9b', '#f6c544', '#8e6fc9']);
      b.add(
        roundedBox(0.42, 0.32, 0.42, 0.02, matte(c), 0, 0.17, 0),
        roundedBox(0.07, 0.325, 0.43, 0.01, matte('#fffaf0'), 0, 0.17, 0),
      );
      l.add(
        roundedBox(0.46, 0.08, 0.46, 0.02, matte(c)),
        roundedBox(0.075, 0.085, 0.47, 0.01, matte('#fffaf0')),
        (() => {
          const w = bowModel(matte('#fffaf0'), 0.13);
          w.position.y = 0.09;
          return w;
        })(),
      );
      l.position.y = 0.36;
      b.add(l);
      b.position.set(0.85, 0.02, 1.35);
      b.userData.s = 1;
      b.userData.g = 0.01;
      toysOut.push(b);
      scene.add(b);
      n.gift = b;
      holdPose(n, 'snoop', Math.atan2(0.85 - n.pos.x, 1.35 - n.pos.z), b.position);
      yield seconds(1.2);
      for (let i = 0; i < 3; i++) {
        b.rotation.z = (i % 2 ? 1 : -1) * 0.07;
        sound.tone(300, 260, 0.05, 'triangle', 0.12);
        yield seconds(0.28);
      }
      b.rotation.z = 0;
      n.hop(0.16);
      for (let t = 0; t < 1; t += clock.frameSeconds * 1.875) {
        l.position.y = 0.36 + t * 1.1 - t * t * 0.5;
        l.position.x = t * 0.6;
        l.rotation.z = -t * 2.2;
        yield seconds(0);
      }
      l.visible = false;
      confetti(vec3(0.85, 0.6, 1.35), 16);
      const left = WARDROBE_ITEMS.filter((i) => i.price && !savedGame.owned.includes(i.id));
      if (left.length) {
        const i = pick(left);
        savedGame.owned.push(i.id);
        sound.yay();
        say('A present: ' + i.n + '! You’ll find it in the closet.');
        writeDiary(who + ' got a present: ' + i.n + '.');
      } else {
        earnCoins(REWARDS.birthdayGift.coins, 'gift');
        say('A present: 30 coins!');
      }
      n.delight = 1;
      saveGame();
      yield seconds(3);
    })(),
    () => {
      if (n.gift) {
        n.gift.userData.bye = 1;
        n.gift.userData.drop = 0;
        n.gift.userData.lie = 0;
        n.gift = null;
      }
      session.isPartyOn = false;
      showBirthdayButton();
    },
  );
  s.stage = true;
  s.key = 'party';
}
