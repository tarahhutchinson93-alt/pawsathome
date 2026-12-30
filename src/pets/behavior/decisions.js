/**
 * A mind of their own
 */
import { sound } from '../../audio/sound-effects.js';
import { clamp, pick, randomBetween, vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d } from '../../engine/renderer.js';
import { changeNeed } from '../../game/session.js';
import { fillBowl } from '../../game/spawning.js';
import { actionsFor, performItemAction } from '../../house/object-actions.js';
import { blocked, navGrid, walkableBounds } from '../../house/pathfinding.js';
import { currentPlaceKey, isTrip, leavePlace, ownedRooms, petsHere } from '../../house/travel.js';
import { dropToy, playSolo, setStatus, slumber, useItem } from './furniture-use.js';
import { eatFromBowl } from '../care/daily-care.js';
import { seniorAmount, stageOf } from '../growth/life-stages.js';
import { freeSpot, roamTo } from '../movement/personal-space.js';
import { affinityFor, favoriteActionFor } from '../personality/affinities.js';
import { breedWalkSpeed } from '../personality/breed-drives.js';
import { naturalChoices } from '../personality/persona-habits.js';
import { quirk } from '../personality/quirks.js';
import { bondPoints } from '../social/meetings.js';
import { isPetFree, noseReach, playPairScene, watchOthers } from '../social/together.js';
import { savedGame } from '../../save/game-save.js';
import { playScript, scripts, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';
import { props } from '../../state/props.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export const stageNow = () => scripts.find((s) => s.stage);
export const inMiddle = (x, z) => (x / 2.05) ** 2 + ((z - 0.8) / 1.15) ** 2 < 1;

export const ACTION_LABELS = {
  groom: 'washing',
  stretch: 'stretching',
  knead: 'making biscuits',
  loaf: 'being a loaf',
  sit: '',
  scratch: 'scratching an itch',
  bow: 'asking to play',
  sniff: 'sniffing around',
  lie: 'resting',
  sleep: 'napping',
  chin: 'resting',
  sploot: 'sprawled out',
};

export function startIdle(p, pose, t, o = {}) {
  p.set('idle', {
    pose,
    t,
    ...o,
  });
  p.lab = ACTION_LABELS[pose] || '';
}

export function decideNext(pet) {
  const c = pet.model.cat;
  const P = pet.data.per;
  const d = pet.data;
  const st = stageOf(d);
  const me = pet === session.selectedPet;
  const yard1 = session.place === 'yard';
  const O = [];
  const add = (w, k, f) => {
    if (w > 0) {
      O.push([w * breedWalkSpeed(pet, k) * (pet.did === k ? 0.25 : pet.did2 === k ? 0.6 : 1), k, f]);
    }
  };
  const b = walkableBounds();
  const busy = !!stageNow();
  const rx = () => randomBetween(b.x1, b.x0);
  const rz = () => randomBetween(b.z1, b.z0);
  const near1 = me ? 1.6 : 1;
  const ok = seniorAmount(d);
  const pl0 = (st === 0 ? 1.5 : st === 1 ? 1.35 : st === 2 ? 1 : 0.5 - 0.28 * ok) * (0.5 + P.play);
  const lz = (st === 3 ? 1.6 + 0.9 * ok : st === 0 ? 1.25 : 1) * (0.55 + P.lazy); // needs come first
  if (d.food < 46 && !yard1 && savedGame.bf > 8 && !isBowlBusy('F')) {
    add((60 - d.food) * 0.5, 'eat', () => selfServe(pet, 'F'));
  }
  const ft = roomState.items.find((i) => i.k === 'fountain' && !i.busy);
  if (d.water < 50 && !yard1) {
    if (ft) {
      add((62 - d.water) * 0.5, 'drink', () => useItem(pet, ft, true));
    } else if (savedGame.bw > 8 && !isBowlBusy('W')) {
      add((62 - d.water) * 0.5, 'drink', () => selfServe(pet, 'W'));
    }
  }
  if (d.food < 34 && savedGame.bf <= 8) {
    add(5, 'beg', () => {
      roamTo(pet, randomBetween(0.8, -0.8), 1.5, !c, (other) => {
        startIdle(other, 'sit', 4);
        other.lookAt = camera3d.position;
        other.glanceTimer = 4;
        other.wantYaw = 0;
        other.open();
        sound.voice(other);
        emitParticles('q', other.headPos());
        other.lab = 'hungry';
      });
    });
  }
  const tired = d.energy < 38 ? 9 : d.energy < 60 ? 2.5 : 0.4;
  if (!yard1) {
    for (const it of roomState.items) {
      const F = it.F;
      if (!F.use || F.use === 'fount' || (it.busy && !(F.sp && F.sp.length > 1 && !it.busy2))) {
        continue;
      }
      let w = F.like[c ? 1 : 0] * 0.13;
      if (['rest', 'fire', 'boxy', 'tower', 'perch'].includes(F.use)) {
        w *= (0.5 + lz * 0.7) * (tired > 1 ? tired * 0.75 : 1);
      } else {
        w *= pl0 * (tired > 2 ? 0.25 : 1);
      }
      w *= affinityFor(pet, it.k);
      if (d.fav.spot === it.k) {
        w *= 1.7;
      }
      if (pet.novel > clock.now) {
        w *= 1.6;
      }
      if (busy && ['basket', 'music', 'wheel', 'pit', 'slide'].includes(F.use)) {
        w *= 0.4;
      }
      if (F.use === 'vase' && it.vb > clock.now) {
        w = 0;
      }
      add(w, it.k, () => {
        const L = actionsFor(it, pet);
        if (L.length && chance(0.6)) {
          performItemAction(pet, it, favoriteActionFor(pet, L), true);
        } else {
          useItem(pet, it, true);
        }
      });
    }
  }
  if (tired > 2) {
    add(tired * 0.35, 'floor', () => {
      const s = playScript(
        [pet],
        (function* () {
          const q = freeSpot(pet, pet.pos.x, pet.pos.z);
          walkTo(pet, q[0], q[1]);
          yield untilStill(pet);
          yield* slumber(pet, randomBetween(26, 14), clearYaw(pet, pet.yaw));
        })(),
        () => dropToy(pet),
      );
      s.key = 'solo';
    });
  }
  if (!busy && tired < 9) {
    add((c ? 0.55 : 0.9) * pl0, 'solo', () =>
      playSolo(pet, c ? pick(['batty', 'plush']) : pick(['chew', 'chew', 'plush', 'batty'])),
    );
    for (const other of petsHere()) {
      if (other !== pet && isPetFree(other) && !(other.activity === 'sleep') && !isOffGround(other)) {
        const f = bondPoints(pet, other);
        const qc = other.model.cat;
        const s = 0.42 * (0.45 + P.social) * (1 + Math.min(f, 9) * 0.05);
        add(s, 'hello', () => startMeeting('hello', pet, other));
        add(s * pl0 * 0.8, 'tussle', () => startMeeting('tussle', pet, other));
        if (c || qc) {
          add(s * pl0 * 0.6, 'ambush', () => startMeeting('ambush', pet, other));
        }
        if (f > 1 || (c && qc)) {
          add(s * 0.7, 'groom', () => startMeeting('groom', pet, other));
        }
        if (d.energy < 75 && f > 1) {
          add(s * lz, 'nap', () => startMeeting('nap', pet, other));
        }
        if (!c) {
          add(s * 0.45, 'share', () => startMeeting('share', pet, other));
        }
        if (!scripts.length && session.place !== 'yard') {
          add(s * pl0 * 0.55, 'chase', () => startMeeting('chase', pet, other));
          if (!c && !qc) {
            add(s * pl0 * 0.5, 'tug', () => startMeeting('tug', pet, other));
          }
          add(s * 0.25, 'follow', () => startMeeting('follow', pet, other));
        }
      }
    }
  }
  if (!me && !pet.isVisitor && !isTrip(currentPlaceKey()) && d.energy > 30) {
    add(0.5 * (0.5 + P.bold), 'away', () =>
      leavePlace(
        pet,
        yard1
          ? pick(ownedRooms())
          : chance(0.55)
            ? 'yard'
            : pick([...ownedRooms(), 'yard'].filter((k) => k !== currentPlaceKey())),
      ),
    );
  }
  const say0 = () => {
    startIdle(pet, 'sit', randomBetween(6, 3.5));
    pet.lookAt = camera3d.position;
    pet.glanceTimer = 3;
    pet.wantYaw = clamp(
      Math.atan2(camera3d.position.x - pet.pos.x, camera3d.position.z - pet.pos.z),
      -1.2,
      1.2,
    );
  };
  if (c) {
    add(1.1, 'groom', () => startIdle(pet, 'groom', randomBetween(7, 4)));
    add(0.6, 'stretch', () => {
      startIdle(pet, 'stretch', 2.4);
      if (chance(0.5)) {
        pet.yawn();
      }
    });
    add(0.45, 'knead', () => {
      startIdle(pet, 'knead', randomBetween(6, 3.5));
      sound.purr();
    });
    add(0.9 * lz, 'sun', () =>
      roamTo(pet, randomBetween(1.4, 0.2), randomBetween(-0.1, -0.5), false, (other) => {
        startIdle(other, pick(['loaf', 'lie', 'loaf']), randomBetween(12, 6));
        other.lab = 'sunbathing';
        other.slowBlinkTimer = 2;
        if (other.pose === 'lie') {
          other.sideRollAngle = 1.4;
        }
      }),
    );
    add(0.55, 'loaf', () => startIdle(pet, 'loaf', randomBetween(9, 5)));
    add(0.5 * near1, 'blink', () => {
      say0();
      pet.slowBlink();
    });
    add(0.5 * near1 * P.social * 1.6, 'come', () =>
      roamTo(pet, randomBetween(0.8, -0.8), randomBetween(1.9, 1.3), false, (other) => {
        say0();
        sound.trill();
        other.slowBlinkTimer = 2;
      }),
    );
    add(0.28 * pl0, 'zoom', () => {
      pet.lab = 'having the zoomies';
      roamTo(pet, rx(), rz(), true, (q) => roamTo(q, rx(), rz(), true, (z) => roamTo(z, rx(), rz(), true)));
    });
    add(1.1, 'patrol', () => {
      pet.lab = 'on patrol';
      roamTo(pet, rx(), rz(), false, (q) => {
        startIdle(q, pick(['sit', 'sniff', 'stand']), randomBetween(4, 2));
      });
    });
  } else {
    add(1.3, 'sniff', () => {
      pet.lab = 'following a smell';
      roamTo(
        pet,
        rx(),
        rz(),
        false,
        (q) => {
          startIdle(q, 'sniff', 1.6);
          if (chance(0.5)) {
            q.then2 = 1;
          }
        },
        'sniff',
      );
    });
    add(1 * near1, 'come', () =>
      roamTo(pet, randomBetween(0.9, -0.9), randomBetween(1.95, 1.4), chance(0.5), (other) => {
        say0();
        other.delight = 0.35;
        if (me && chance(0.4)) {
          other.open();
          sound.voice(other);
        }
      }),
    );
    add(0.45, 'scratch', () => startIdle(pet, 'scratch', randomBetween(3, 2)));
    add(0.4 * near1 * pl0, 'ask', () => {
      startIdle(pet, 'bow', 1.8);
      pet.delight = 0.3;
      pet.open();
      sound.voice(pet);
      pet.glanceTimer = 2;
      pet.lookAt = camera3d.position;
    });
    add(0.45 * near1, 'tilt', () => {
      say0();
      pet.headTiltTimer = 2.2;
      pet.headTiltAngle = chance(0.5) ? 0.36 : -0.36;
    });
    add(0.2 * pl0, 'tail', () => {
      startIdle(pet, 'stand', 2.4);
      pet.spinT = 1;
      pet.delight = 0.3;
      pet.lab = 'chasing their tail';
    });
    add(0.35 * lz, 'lie', () => {
      startIdle(pet, pick(['lie', 'chin', 'sploot']), randomBetween(9, 5));
      if (chance(0.35)) {
        pet.yawn();
      }
    });
    add(0.25 * lz * (quirk(pet, 'upside') ? 3 : 1), 'belly', () => {
      startIdle(pet, 'lie', randomBetween(7, 4));
      pet.sideRollAngle = chance(0.5) ? 2.7 : 1.4;
    });
    add(0.6, 'patrol', () =>
      roamTo(pet, rx(), rz(), chance(0.2), (q) =>
        startIdle(q, pick(['stand', 'sit', 'sniff']), randomBetween(3.5, 2)),
      ),
    );
    add(0.25 * pl0, 'zoom', () => {
      pet.lab = 'having the zoomies';
      roamTo(pet, rx(), rz(), true, (q) =>
        roamTo(q, rx(), rz(), true, (z) => {
          z.hop(0.15);
          startIdle(z, 'bow', 1.2);
        }),
      );
    });
  }
  naturalChoices(pet, add);
  let s = 0;
  for (const o of O) {
    s += o[0];
  }
  let r = Math.random() * s;
  for (const [w, k, f] of O) {
    r -= w;
    if (r <= 0) {
      pet.did2 = pet.did;
      pet.did = k;
      pet.lab = '';
      f();
      if (pet.activity === 'idle' && pet.t <= 0) {
        pet.t = 1;
      }
      return;
    }
  }
  startIdle(pet, 'sit', 2);
}
/* noses need room too: turn away from walls, bowls and chair legs */

export /* noses need room too: turn away from walls, bowls and chair legs */
const headRoom = (p, y) => {
  const r = noseReach(p);
  const f = (k) => [p.pos.x + Math.sin(y) * r * k, p.pos.z + Math.cos(y) * r * k];
  const b = navGrid.b;
  return [0.65, 1].every((k) => {
    const [x, z] = f(k);
    return x > b.x0 - 0.45 && x < b.x1 + 0.4 && z > b.z0 - 0.5 && !(blocked(x, z) && z <= b.z1);
  });
};

export const clearYaw = (p, y) => {
  if (!navGrid || headRoom(p, y)) {
    return y;
  }
  for (let i = 1; i < 9; i++) {
    for (const s of [1, -1]) {
      if (headRoom(p, y + s * i * 0.39)) {
        return y + s * i * 0.39;
      }
    }
  }
  return y;
};

export const faceClear = (pet) => {
  if (blocked(pet.pos.x, pet.pos.z)) {
    return;
  }
  const w = pet.wantYaw ?? pet.yaw;
  const y = clearYaw(pet, w);
  if (y !== w) {
    pet.wantYaw = y;
  }
};

export const isOffGround = (q) => q.free || q.pos.y > 0.05;
export const isBowlBusy = (k) => props.bowls['by' + k] && props.bowls['by' + k].busy > clock.now;

export function startMeeting(k, a, b) {
  a.did = b.did = k;
  playPairScene(k, a, b, true);
}

export function selfServe(p, k) {
  props.bowls['by' + k] = p;
  p.busy = clock.now + 11;
  setStatus(p, k === 'F' ? 'eating' : 'drinking');
  const f0 = k === 'F';
  eatFromBowl(
    p,
    f0 ? props.bowls.F : props.bowls.W,
    () => {
      changeNeed(p, f0 ? 'food' : 'water', f0 ? 38 : 46);
      if (f0) {
        savedGame.bf = Math.max(0, savedGame.bf - 22);
      } else {
        savedGame.bw = Math.max(0, savedGame.bw - 14);
      }
      showBowls();
      p.lab = '';
    },
    () => {},
    () => (f0 ? sound.crunch() : sound.splash()),
    true,
  );
}

export const showBowls = () => {
  fillBowl('food', savedGame.bf / 100);
  fillBowl('water', savedGame.bw / 100);
};

export /* natural glances: eyes move every second or two, not a fixed stare */
function updateGlance(pet, dt) {
  pet.glanceTimer = (pet.glanceTimer || 0) - dt;
  if (pet.glanceTimer > 0) {
    return;
  }
  const c = pet.model.cat;
  const me = pet === session.selectedPet;
  const h = watchOthers(pet);
  pet.glanceTimer = randomBetween(c ? 4 : 3, 1);
  const r = Math.random();
  if (h && r < 0.6) {
    pet.lookAt = h.headPos();
  } else if (r < (me ? (c ? 0.5 : 0.75) : c ? 0.22 : 0.42)) {
    pet.lookAt = camera3d.position;
  } else if (r < 0.85) {
    const o = petsHere().filter((q) => q !== pet);
    pet.lookAt =
      o.length && chance(0.55)
        ? pick(o).headPos()
        : vec3(
            pet.pos.x + Math.sin(pet.yaw + randomBetween(1, -1)) * 3,
            randomBetween(1.4, 0.1),
            pet.pos.z + Math.cos(pet.yaw + randomBetween(1, -1)) * 3,
          );
  } else {
    pet.lookAt = null;
  }
}
