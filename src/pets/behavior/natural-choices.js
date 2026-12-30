/**
 * What they choose, added to every decision
 */
import { startActivity } from '../../activities/home/base-activities.js';
import { extensible } from '../../core/extensible.js';
import { clamp, randomBetween } from '../../core/helpers.js';
import { IS_NIGHT } from '../../engine/renderer.js';
import { pets } from '../../game/session.js';
import { ITEM_ACTIONS } from '../../house/object-actions.js';
import { walkableBounds } from '../../house/pathfinding.js';
import { petsHere } from '../../house/travel.js';
import { isOffGround, stageNow, startIdle, startMeeting } from './decisions.js';
import { playSolo, setStatus, useItem } from './furniture-use.js';
import { seniorAmount, stageOf } from '../growth/life-stages.js';
import { roamTo } from '../movement/personal-space.js';
import { naturalChoices } from '../personality/persona-habits.js';
import { hasPersonality } from '../personality/personas.js';
import { noticeQuirk, quirk } from '../personality/quirks.js';
import { chemistry, pairChoices } from '../social/chemistry.js';
import { bondPoints } from '../social/meetings.js';
import { isPetFree } from '../social/together.js';
import { roomState } from '../../state/room-state.js';
import { session } from '../../state/session.js';

export let basicNaturalChoices;

export /* small things that show without a scene: droopy nods, cold noses, sleepy running */
const updateSelfDirected = extensible(function (dt) {
  for (const pet of pets) {
    if (pet.toy && !pet.toy.userData.z1) {
      pet.toy.userData.z1 = 1;
      pet.toy.userData.s *= clamp(pet.root.scale.x * 1.05, 0.55, 1.1);
    }
    if (pet.isDozing && quirk(pet, 'twitch') && pet.root.visible) {
      pet.pawTwitchTimer = Math.max(pet.pawTwitchTimer || 0, 0.4);
      if ((pet.twn = (pet.twn || 0) + dt) > 6) {
        pet.twn = 0;
        noticeQuirk(pet, 'twitch');
      }
    }
    if (pet.drowsyLid && !pet.script) {
      pet.drowsyLid = 0;
    }
    if (pet.activity === 'bath' && quirk(pet, 'bathno')) {
      pet.fear = Math.max(pet.fear || 0, 0.8);
      if ((pet.bhT = (pet.bhT || 0) + dt) > 5) {
        pet.bhT = 0;
        noticeQuirk(pet, 'bathno');
      }
    } else if (pet.activity === 'bath' && quirk(pet, 'water')) {
      pet.delight = Math.max(pet.delight, 0.5);
      if ((pet.bhT = (pet.bhT || 0) + dt) > 5) {
        pet.bhT = 0;
        noticeQuirk(pet, 'water');
      }
    }
  }
});

/** Runs once at start-up, in the order listed in app/features.js. */
function extendNaturalChoices() {
  return function (pet, add) {
    basicNaturalChoices(pet, add);
    const d = pet.data;
    const c = pet.model.cat;
    const y = session.place === 'yard';
    const ok = seniorAmount(d);
    const go = (k) => () => playSolo(pet, k);
    const st = stageOf(d);
    const hot = d.energy > 40 && !stageNow();
    const q = (k) => quirk(pet, k);
    if (d.energy < 20) {
      return;
    }
    add(1.1 * (0.5 + d.per.lazy) * (1 + 1.4 * ok), 'rest', go('rest'));
    add((c ? 0.18 : 0.42) * (0.4 + d.per.play) * (1 - 0.7 * ok) * (y ? 2 : 1), 'wriggle', go('wriggle'));
    if (st === 0 && hot) {
      add(1.3, 'tumble', go('tumble'));
      add(1.2, 'conk', go('conk'));
      add(0.9, 'selfplay', go('selfplay'));
    }
    if (ok) {
      add(1 + 2.2 * ok, 'ease', go('ease'));
    }
    if (hot) {
      if (hasPersonality(pet, 'brave')) {
        add(1.2, 'strut', go('strut'));
      }
      if (hasPersonality(pet, 'playful', 'mischief') && ok < 0.4) {
        add(1.3, 'selfplay', go('selfplay'));
      }
      if (hasPersonality(pet, 'chatty') || q('singer')) {
        add(q('singer') ? 1.2 : 0.5, 'sing', go('sing'));
      }
    }
    if (hasPersonality(pet, 'sleepy')) {
      add(2, 'nod', go('nod'));
    }
    if (hasPersonality(pet, 'proud')) {
      add(1.2, 'snub', go('snub'));
    }
    if (hasPersonality(pet, 'foodie') && !y) {
      add(1.3, 'bowlcheck', go('bowlcheck'));
    }
    if (q('starer') || c) {
      add(q('starer') ? 1.3 : 0.2, 'stareW', go('stare'));
    }
    if (q('hoard') && !y && hot) {
      add(1.2, 'hoard', go('hoard'));
    }
    if (q('greeter') && !y) {
      add(1, 'door', go('door'));
    }
    if (!IS_NIGHT && !y) {
      add(q('sun') ? 1.8 : c ? 0.4 : 0.15, 'sunny', go('sunny'));
    }
    if (q('sock') && !y && hot) {
      add(1.2, 'steal', () => {
        noticeQuirk(pet, 'sock');
        playSolo(pet, 'steal');
      });
    }
    if (q('zoomer') && hot && ok < 0.5) {
      add(1.1, 'zoom', () => {
        noticeQuirk(pet, 'zoomer');
        pet.lab = 'having the zoomies';
        const b = walkableBounds();
        const g = (n) =>
          roamTo(pet, randomBetween(b.x1, b.x0), randomBetween(b.z1, b.z0), true, () =>
            n ? g(n - 1) : startIdle(pet, 'bow', 1.2),
          );
        g(4);
      });
    }
    if (q('digger')) {
      if (y) {
        add(1.8, 'digs', () => {
          noticeQuirk(pet, 'digger');
          playSolo(pet, 'digs');
        });
      } else {
        const it = roomState.items.find((i) => i.k === 'plant' && !i.busy);
        if (it) {
          add(1.1, 'pot', () => {
            noticeQuirk(pet, 'digger');
            useItem(pet, it, true, 0, ITEM_ACTIONS.pot);
          });
        }
      }
    }
    if (q('burrow') && !y) {
      const it = roomState.items.find((i) => ['tent', 'bed', 'box'].includes(i.k) && !i.busy);
      if (it) {
        add(1.1, 'burrow', () => {
          noticeQuirk(pet, 'burrow');
          useItem(pet, it, true, 0, it.k === 'box' ? ITEM_ACTIONS.popout : ITEM_ACTIONS.nest);
        });
      }
    }
    if (q('water') && y && session.outingKey === 'beach' && !c) {
      add(1.5, 'swim', () => {
        noticeQuirk(pet, 'water');
        startActivity('swim', pet, true);
      });
    }
    if (q('shadow')) {
      const f = petsHere()
        .filter((o) => o !== pet && isPetFree(o))
        .sort((a, b) => bondPoints(pet, b) - bondPoints(pet, a))[0];
      if (f) {
        add(1.4, 'follow2', () => {
          noticeQuirk(pet, 'shadow');
          setStatus(pet, 'being ' + f.data.name + '’s shadow');
          const g = (n) =>
            roamTo(pet, f.pos.x + randomBetween(0.9, -0.9), f.pos.z + randomBetween(0.6, -0.6), false, () => {
              if (n && f.loc === pet.loc) {
                setTimeout(() => {
                  if (isPetFree(pet)) {
                    g(n - 1);
                  }
                }, 900);
              } else {
                startIdle(pet, 'sit', 3);
              }
            });
          g(3);
        });
      }
    }
    for (const o of petsHere()) {
      if (o !== pet && isPetFree(o) && !isOffGround(o) && !stageNow()) {
        const s = (0.55 + d.per.social * 0.8) * (1 + 0.25 * chemistry(pet, o));
        for (const [w, k, a, b] of pairChoices(pet, o)) {
          add(w * s * 0.62, k, () => startMeeting(k, a, b));
        }
      }
    }
  };
}

export function setup() {
  basicNaturalChoices = naturalChoices.current();
  naturalChoices.extend(extendNaturalChoices);
  /* small things that show without a scene: droopy nods, cold noses, sleepy running */
}
