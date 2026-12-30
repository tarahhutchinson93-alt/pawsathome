/**
 * See the whole place, with a name on everything
 */
import { sound } from '../audio/sound-effects.js';
import { CAMERA } from '../config/camera.js';
import { isNarrowScreen } from '../config/layout.js';
import { byId, clamp, vec3 } from '../core/helpers.js';
import { HALF_DEGREE } from '../core/units.js';
import { updateCamera } from '../engine/camera.js';
import { camera3d } from '../engine/renderer.js';
import { say } from '../game/session.js';
import { ACTIONS_BY_ITEM, openItemMenu } from '../house/object-actions.js';
import { walkableBounds } from '../house/pathfinding.js';
import { petsHere } from '../house/travel.js';
import { cameraShift, lookBy } from './camera-controls.js';
import { currentSpots, tapPet } from './tap-targets.js';
import { scripts } from '../scripting/script-runner.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { view } from '../state/view.js';
import { createElement } from '../ui/hud.js';
import { drawTray } from '../ui/toolbar.js';

export const currentShot = () => {
  if (!view.activityShot || session.mode !== 'play' || session.openGame) {
    return null;
  }
  if (!scripts.includes(view.activityShot.s)) {
    view.activityShot = null;
    return null;
  }
  if (!session.selectedPet || session.selectedPet.script !== view.activityShot.s) {
    return null;
  }
  return view.activityShot.f();
};

export const frameActivity = (pet, f) => {
  if (pet === session.selectedPet && !session.isMuted) {
    view.activityShot = {
      s: pet.script,
      f,
    };
  }
};

export let nameTimer = 0;
export let nameKey = '';

export function zoomMax() {
  if (!camera3d || !view.width) {
    return 3.1;
  }
  if (session.mode === 'decor') {
    return CAMERA.decorate.zoom.wholeRoom;
  }
  const B = session.mode === 'play' ? walkableBounds() : null;
  if (!B) {
    return 3.1;
  }
  const nar = isNarrowScreen(view.width, view.height);
  const half = (B.x1 - B.x0) / 2 + 1;
  const D = half / (Math.tan(camera3d.fov * HALF_DEGREE) * Math.max(0.3, camera3d.aspect));
  return clamp(D / (4.9 * (nar ? 1.12 : 1)), 3.1, nar ? 5.4 : 4.6);
}

export function nameList() {
  const L = [];
  if (session.place === 'yard') {
    for (const s of currentSpots()) {
      const h = s.sea ? [s.x, 0.3, -5] : s.h && s.h.reduce((a, b) => (b[1] + b[3] > a[1] + a[3] ? b : a));
      if (h) {
        L.push({
          n: s.n,
          p: vec3(s.sea ? 0 : s.h[0][0], Math.min(h[1] + h[3] * 0.6, 1.9), h[2]),
          f() {
            taps.openSpot = s;
            taps.openItem = null;
            sound.pop();
            drawTray();
            say(s.n + ': what should ' + session.selectedPet.data.name + ' do?');
          },
        });
      }
    }
  } else {
    for (const it of roomState.items) {
      if (it.F.flat || !(it.k === 'wardrobe' || it.F.use || ACTIONS_BY_ITEM[it.k])) {
        continue;
      }
      const o = it.o.position;
      L.push({
        n: it.F.n,
        p: vec3(o.x, o.y + Math.min((it.F.h || 0.6) + 0.35, 1.8), o.z),
        f() {
          taps.openSpot = null;
          openItemMenu(it);
        },
      });
    }
  }
  for (const p of petsHere()) {
    L.unshift({
      n: p.data.name,
      c: p === session.selectedPet ? 'me' : 'pt',
      w: p,
      p: vec3(0, 0, 0),
      f() {
        if (p === session.selectedPet) {
          sound.pop();
          say(p.data.name + ' is ' + (p.lab || 'with you') + '.');
        } else {
          tapPet(p);
        }
      },
    });
  }
  return L;
}

export let nameLabels = [];

export function namesStep(dt) {
  const box = byId('names');
  const on =
    view.overviewAmount > 0.6 &&
    session.selectedPet &&
    !session.gameButtons &&
    !session.isMovingBowls &&
    session.mode === 'play' &&
    !document.querySelector('.dlg:not([hidden])') &&
    byId('gdn').hidden;
  if (!on) {
    if (!box.hidden) {
      box.hidden = true;
      nameKey = '';
    }
    return;
  }
  if ((nameTimer -= dt) < 0) {
    nameTimer = 0.8;
    const L = nameList();
    const k = L.map((l) => l.n + (l.c || '')).join('|');
    if (k !== nameKey) {
      nameKey = k;
      nameLabels = L;
      box.replaceChildren(
        ...L.map((l) => {
          const b = createElement('button', l.n, () => l.f());
          if (l.c) {
            b.className = l.c;
          }
          l.b = b;
          return b;
        }),
      );
      for (const l of L) {
        l.W = l.b.offsetWidth;
        l.H = l.b.offsetHeight;
      }
      if (box.hidden) {
        box.hidden = false;
        for (const l of L) {
          l.W = l.b.offsetWidth;
          l.H = l.b.offsetHeight;
        }
      }
    } else {
      nameLabels.forEach((l, i) => {
        l.f = L[i].f;
        l.p = L[i].p;
        l.w = L[i].w;
        l.b.onclick = () => l.f();
      });
    }
    nameLabels.top = byId('top').getBoundingClientRect();
  }
  box.hidden = false;
  const R0 = [];
  const q = vec3(0, 0, 0);
  const bt = (byId('foot').getBoundingClientRect().top || view.height) - 4;
  const who = byId('who').getBoundingClientRect();
  const rt = byId('right').getBoundingClientRect();
  for (const l of nameLabels) {
    if (l.w) {
      if (!l.w.root.visible) {
        l.b.style.visibility = 'hidden';
        continue;
      }
      q.set(l.w.pos.x, l.w.pos.y + l.w.model.H * l.w.root.scale.x * 1.9 + 0.12, l.w.pos.z);
    } else {
      q.copy(l.p);
    }
    q.project(camera3d);
    const x = ((q.x + 1) / 2) * view.width - l.W / 2;
    let y = ((1 - q.y) / 2) * view.height - l.H / 2;
    let ok =
      q.z < 1 &&
      x > 2 &&
      x + l.W < view.width - 2 &&
      y > 4 &&
      y + l.H < bt &&
      !(x < who.right && y < who.bottom) &&
      !(x + l.W > rt.left && y < rt.bottom);
    if (ok) {
      for (let t = 0; t < 4; t++) {
        const c = R0.find(
          (r) => x < r[0] + r[2] + 2 && x + l.W + 2 > r[0] && y < r[1] + r[3] + 2 && y + l.H + 2 > r[1],
        );
        if (!c) {
          break;
        }
        if (t === 3) {
          ok = false;
          break;
        }
        y = l.w ? c[1] - l.H - 3 : c[1] + c[3] + 3;
      }
    }
    if (ok && y > 4 && y + l.H < bt) {
      R0.push([x, y, l.W, l.H]);
      l.b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      l.b.style.visibility = 'visible';
    } else {
      l.b.style.visibility = 'hidden';
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendLookBy(base) {
  return function (dx, dy) {
    if (view.overviewAmount > 0.5 && session.mode === 'play') {
      const B = walkableBounds();
      const k = (cameraShift.r * Math.tan(camera3d.fov * HALF_DEGREE) * 2) / view.height;
      const m = Math.max(
        0,
        (B.x1 - B.x0) / 2 + 0.6 - cameraShift.r * Math.tan(camera3d.fov * HALF_DEGREE) * camera3d.aspect,
      );
      view.panX = clamp(view.panX - dx * k, -m, m);
      view.orbitVelocity = 0;
      base(0, dy);
      view.orbit *= 0.9;
    } else {
      base(dx, dy);
    }
  };
}

export function setup() {
  lookBy.extend(extendLookBy);
  updateCamera.extend(
    (base) =>
      function (dt, snap) {
        base(dt, snap);
        camera3d.updateMatrixWorld();
        namesStep(dt);
      },
  );
}

const MOSTLY_ZOOMED_OUT = 0.5;

/** True once the player is zoomed out far enough to see the whole room or place. */
export const isSeeingWholePlace = () => view.overviewAmount > MOSTLY_ZOOMED_OUT;
