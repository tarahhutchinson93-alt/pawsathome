/**
 * Pets you aren't playing with find their own fun outside
 */
import { ACTIVITIES } from '../../activities/home/base-activities.js';
import { ZOO_X } from '../../config/zoo.js';
import { byId, pick } from '../../core/helpers.js';
import { updateCamera } from '../../engine/camera.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { petsHere } from '../../house/travel.js';
import { maxZoom } from '../../input/camera-controls.js';
import { currentShot } from '../../input/overview.js';
import { SPOTS_BY_PLACE, SPOT_ACTIONS, currentSpots } from '../../input/tap-targets.js';
import { isOffGround, stageNow, startIdle, startMeeting } from './decisions.js';
import { dropToy, setStatus } from './furniture-use.js';
import { seniorAmount } from '../growth/life-stages.js';
import { naturalChoices } from '../personality/persona-habits.js';
import { isPetFree } from '../social/together.js';
import { playScript, scripts } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';
import { view } from '../../state/view.js';
import { svgIcon } from '../../ui/icons.js';

export function* withoutMessages(g) {
  try {
    for (;;) {
      session.isMuted++;
      let r;
      try {
        r = g.next();
      } finally {
        session.isMuted--;
      }
      if (r.done) {
        return r.value;
      }
      yield r.value;
    }
  } finally {
    session.isMuted++;
    try {
      g.return();
    } finally {
      session.isMuted--;
    }
  }
}

export const spotClaims = {};

/** Pets left to themselves only take up things this close by. */
const WITHIN_STROLL = 8;
const ACTIVITY_PLACES = { zcapybara: ZOO_X.capybara };

const isWithinStroll = (pet, x) => Math.abs(pet.pos.x - x) < WITHIN_STROLL;

export const AUTONOMOUS_ACTIVITIES = {
  beach: ['waves', 'crab', 'castle', 'swim', 'gullz'],
  woods: ['squirrel', 'stream', 'log'],
  park: ['news'],
  hike: ['falls', 'marm'],
  farm: ['cowm'],
  yard: ['house'],
  zoo: ['zcapybara'],
  bistro: ['cballs', 'cnap'],
};

export function useNearbySpot(pet) {
  const c = pet.model.cat ? 1 : 0;
  const L = currentSpots().filter(
    (s) =>
      !(spotClaims[s.n] && spotClaims[s.n] !== pet && spotClaims[s.n].script) &&
      s.auto &&
      isWithinStroll(pet, s.x),
  );
  if (!L.length) {
    return false;
  }
  const s = pick(L);
  const fs = s.auto.filter((k) => k !== 'claw' || c).filter((k) => k !== 'digO' || !c);
  const f = pick(fs);
  if (!f) {
    return false;
  }
  spotClaims[s.n] = pet;
  const q = playScript([pet], withoutMessages(SPOT_ACTIONS[f](pet, s)), () => {
    pet.free = false;
    pet.forcedSpeed = 0;
    if (spotClaims[s.n] === pet) {
      delete spotClaims[s.n];
    }
  });
  q.key = 'solo';
  setStatus(pet, 'busy with the ' + s.n.toLowerCase());
  return true;
}

export function startAutonomousActivity(pet, k) {
  const s = playScript([pet], withoutMessages(ACTIVITIES[k](pet)), () => {
    dropToy(pet);
    pet.hid = false;
    pet.free = false;
    pet.forcedSpeed = 0;
  });
  s.key = 'solo';
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendNaturalChoices(base) {
  return function (pet, add) {
    base(pet, add);
    if (
      session.place !== 'yard' ||
      pet.isDozing ||
      pet.data.energy < 26 ||
      (stageNow() && pet === session.selectedPet)
    ) {
      return;
    }
    const me = pet === session.selectedPet ? 0.35 : 1;
    const pl = (0.55 + pet.data.per.play) * (1 - 0.6 * seniorAmount(pet.data));
    add(3.4 * me * pl, 'spotty', () => {
      if (!useNearbySpot(pet)) {
        startIdle(pet, 'sit', 2);
      }
    });
    for (const k of AUTONOMOUS_ACTIVITIES[session.outingKey] || []) {
      if (
        !petsHere().some((other) => other.ax === k && other.script) &&
        !(k === 'swim' && pet.model.cat) &&
        !(k === 'news' && pet.model.cat) &&
        !(k === 'log' && seniorAmount(pet.data) > 0.4) &&
        ACTIVITIES[k] &&
        isWithinStroll(pet, ACTIVITY_PLACES[k] ?? pet.pos.x)
      ) {
        add(0.7 * me * pl, k + 'A', () => {
          pet.ax = k;
          startAutonomousActivity(pet, k);
        });
      }
    }
    if (
      session.outingKey !== 'park' &&
      session.outingKey !== 'yard' &&
      !stageNow() &&
      pet.data.energy > 34 &&
      scripts.filter((s) => s.key === 'pal').length < 2
    ) {
      for (const o of petsHere()) {
        if (
          o !== pet &&
          isPetFree(o) &&
          !isOffGround(o) &&
          o.activity !== 'sleep' &&
          !o.model.cat &&
          !pet.model.cat
        ) {
          for (const [k, w] of [
            ['romp', 1.1 * pl],
            ['stickp', 0.7],
            ['sniffp', 0.6],
          ]) {
            add(w * 0.9, k, () => startMeeting(k, pet, o));
          }
        }
      }
    }
  };
}

export function setup() {
  say.extend((base) => (t) => {
    if (!session.isMuted) {
      base(t);
    }
  });
  earnCoins.extend(
    (base) =>
      function (n, k, cd = 0) {
        if (!session.isMuted) {
          return base(n, k, cd);
        }
      },
  );
  for (const k in SPOTS_BY_PLACE) {
    SPOTS_BY_PLACE[k] = (
      (f) => () =>
        f().map((s) => {
          if (!s.auto) {
            const n = s.n.toLowerCase();
            s.auto = s.top
              ? ['up', 'sniffO', 'up']
              : s.sea
                ? ['lookup']
                : /pond|stream|splash|falls|water/.test(n)
                  ? ['dip', 'sip', 'watchO']
                  : /tree|oak|palm|pole|post/.test(n)
                    ? ['claw', 'lookup', 'sniffO', 'digO', 'circle']
                    : /umbrella|bench/.test(n)
                      ? ['shade', 'sniffO']
                      : ['sniffO', 'boop', 'guardO', 'sniffO'];
          }
          return s;
        })
    )(SPOTS_BY_PLACE[k]);
  }
  naturalChoices.extend(extendNaturalChoices);
  /* one button: the whole place, or back to your pet */
  {
    const b = byId('camB');
    let was = null;
    const dr = (w) => {
      if (w === was) {
        return;
      }
      was = w;
      document.body.classList.toggle('wide', w);
      b.innerHTML =
        svgIcon(
          '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.300 15.300L20 20M7.500 10.500h6' +
            (w ? 'M10.500 7.500v6' : '') +
            '"/>',
        ) +
        '<span>' +
        (w ? 'Closer' : 'See all') +
        '</span>';
      b.setAttribute('aria-label', w ? 'Zoom back in to your pet' : 'Zoom out to see the whole place');
    };
    dr(false);
    updateCamera.extend(
      (f) =>
        function (dt, s) {
          f(dt, s);
          dr(view.zoom > maxZoom() * 0.7);
          document.body.classList.toggle('shot', !!currentShot());
          byId('tray').classList.toggle('gt', !!session.gameButtons);
        },
    );
  }
}
