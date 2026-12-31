/**
 * Start
 */
import { createActivityProps } from '../activities/home/base-activities.js';
import { createArtProps } from '../activities/home/paw-painting.js';
import { drawSoundButton } from '../audio/ambience.js';
import { sound } from '../audio/sound-effects.js';
import { byId, pick } from '../core/helpers.js';
import { chance } from '../core/units.js';
import { updateCamera } from '../engine/camera.js';
import { frameLoop, resizeView, stepGame } from '../engine/game-loop.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, canvas, scene } from '../engine/renderer.js';
import { beginGame, showHome } from '../game/scenes.js';
import { pets, say } from '../game/session.js';
import { createProps, respawn } from '../game/spawning.js';
import { closeGame, openGames } from '../games/arcade.js';
import {
  canPlace,
  closeDecor,
  decorNote,
  drawSelectionRing,
  openDecor,
  storeItemPosition,
  stowItem,
  toggleWholeRoom,
  turnItem,
} from '../house/decorating.js';
import { buildRoom, createDressing, defaultHome, redrawView } from '../house/room-builder.js';
import { createPlayProps } from '../house/toy-props.js';
import { buildGarden } from '../house/yard.js';
import { toggleOverview } from '../input/camera-controls.js';
import { bodyFor } from '../pets/body/body-builder.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { breedList, fillBreedSelect } from '../pets/breeds/more-breeds.js';
import { SPECIAL_NEEDS } from '../pets/care/special-needs.js';
import { ensureNature } from '../pets/personality/nature.js';
import { PERSONALITIES } from '../pets/personality/personas.js';
import { SAVE_KEY, isValidSave, loadSave, saveGame, savedGame } from '../save/game-save.js';
import { connectCloud, pushToCloud } from '../save/save-sync.js';
import { createSeasonProps, ensureSeason, setSeason } from '../seasons/seasons.js';
import { adoption } from '../state/adoption.js';
import { closet } from '../state/closet.js';
import { decorator } from '../state/decorator.js';
import { graphics } from '../state/graphics.js';
import { lookalike } from '../state/lookalike.js';
import { session } from '../state/session.js';
import { adoptPet, openAdopt, resetColorEditor, setKind, showBreed } from '../ui/adoption.js';
import { drawCloset } from '../ui/closet.js';
import { putBack } from '../ui/fitting-room.js';
import { DOCK_BUTTONS, createElement } from '../ui/hud.js';
import { ICONS, svgIcon } from '../ui/icons.js';
import { callAll, openMap } from '../ui/map-screen.js';
import { openSeasonCalendar } from '../ui/season-calendar.js';
import { closeAll, setMenu } from '../ui/toolbar.js';
import { WARDROBE_ITEMS, WARDROBE_SLOTS } from '../wardrobe/base-items.js';
import { randomDesign } from '../wardrobe/design-studio.js';

export const loadingLine = () => new Promise((r) => setTimeout(r, 20));

export const loadingBar = (p, t) => {
  byId('lbar').style.width = p + '%';
  if (t) {
    byId('lmsg').textContent = t;
  }
  return loadingLine();
};

export async function boot(snap) {
  let o = isValidSave(snap) ? snap : null;
  if (!o) {
    try {
      o = JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch (e) {}
  }
  if (isValidSave(o)) {
    loadSave(o);
  }
  await loadingBar(15, 'Fluffing the pillows');
  savedGame.homes.living = savedGame.homes.living || defaultHome('living');
  resizeView();
  await loadingBar(35);
  ensureSeason();
  setSeason();
  redrawView();
  buildGarden();
  createProps();
  createActivityProps();
  createArtProps();
  createPlayProps();
  createSeasonProps();
  createDressing();
  buildRoom();
  session.builtRoomKey = 'living';
  await loadingBar(55, 'Calling everyone in');
  for (const d of savedGame.pets) {
    ensureNature(d);
    bodyFor(d);
    await loadingBar(70);
  }
  respawn();
  drawSoundButton();
  if (pets.length) {
    beginGame();
  } else {
    openAdopt();
  }
  updateCamera(0, true);
  await loadingBar(100);
  stepGame(0.016);
  graphics.renderer.render(scene, camera3d);
  byId('load').style.opacity = 0;
  setTimeout(() => byId('load').remove(), 500);
  if (!window.__still) {
    requestAnimationFrame(frameLoop);
  }
  connectCloud();
}

export const startWhenReady = (d) =>
  boot(d).catch((e) => {
    console.error(e);
    byId('lmsg').textContent =
      'This game needs WebGL graphics. Try another browser, or turn on hardware acceleration.';
  });

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('dock').replaceChildren(
    ...DOCK_BUTTONS.map(([k, n]) => {
      const b = createElement(
        'button',
        null,
        () => {
          sound.init();
          sound.pop();
          setMenu(k);
        },
        false,
      );
      b.dataset.m = k;
      b.innerHTML = svgIcon(ICONS[k], '<span>' + n + '</span>');
      return b;
    }),
  );
  byId('place').innerHTML = svgIcon(ICONS.home);
  byId('place').onclick = () => {
    sound.init();
    sound.pop();
    openMap();
  };
  byId('deco').innerHTML = svgIcon('<path d="M4 5h13v5H4zM17 7.500h3v5h-8.500v2M9.500 14.500h4V21h-4z"/>');
  byId('deco').onclick = () => {
    sound.init();
    sound.pop();
    openDecor();
  };
  byId('dX').innerHTML = byId('mapX').innerHTML = byId('cX').innerHTML = svgIcon(ICONS.x);
  byId('dX').onclick = closeDecor;
  byId('dZoom').onclick = toggleWholeRoom;
  byId('dTurn').onclick = turnItem;
  byId('dStow').onclick = stowItem;
  byId('callB').onclick = callAll;
  byId('hB').onclick = () => {
    byId('hello').hidden = true;
    sound.init();
  };
  for (const [a, b] of [
    ['map', 'mapX'],
    ['card', 'cX'],
  ]) {
    byId(b).onclick = () => (byId(a).hidden = true);
    byId(a).onclick = (e) => {
      if (e.target === byId(a)) {
        byId(a).hidden = true;
      }
    };
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      for (const a of ['map', 'card', 'hello', 'seaD']) {
        byId(a).hidden = true;
        if (a === 'map' && session.openGame) {
          closeGame();
        }
      }
    }
    if (session.mode === 'decor' && decorator.selected && e.target === canvas) {
      const m = {
        ArrowLeft: [-0.1, 0],
        ArrowRight: [0.1, 0],
        ArrowUp: [0, -0.1],
        ArrowDown: [0, 0.1],
      }[e.key];
      if (m) {
        e.preventDefault();
        decorator.selected.o.position.x += m[0];
        decorator.selected.o.position.z += m[1];
        if (drawSelectionRing()) {
          decorNote(canPlace(decorator.selected));
        } else {
          storeItemPosition(decorator.selected);
        }
      }
    }
  });
  byId('ageS').onchange = showBreed;
  byId('careS').replaceChildren(
    ...[['', 'Special care: none'], ...Object.entries(SPECIAL_NEEDS).map(([k, v]) => [k, v.n])].map(
      ([v, t]) => {
        const o = createElement('option', t);
        o.value = v;
        return o;
      },
    ),
  );
  byId('careS').onchange = () => {
    adoption.careTouched = true;
    showBreed();
  };
  byId('kDog').onclick = () => setKind('dog');
  byId('kCat').onclick = () => setKind('cat');
  byId('kMix').onclick = () => setKind('mix');
  byId('camB').onclick = toggleOverview;
  byId('games').innerHTML = svgIcon(
    '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.010M15.500 8.500h.010M12 12h.010M8.500 15.500h.010M15.500 15.500h.010" stroke-width="2.800"/>',
  );
  byId('games').onclick = openGames;
  byId('gmX').innerHTML = svgIcon(ICONS.x);
  byId('gmX').onclick = () => (session.openGame && session.openGame !== 'list' ? openGames() : closeGame());
  byId('persS').replaceChildren(
    ...[['', 'Personality: a surprise'], ...Object.entries(PERSONALITIES).map(([k, v]) => [k, v.n])].map(
      ([v, t]) => {
        const o = createElement('option', t);
        o.value = v;
        return o;
      },
    ),
  );
  byId('kPic').onclick = () => {
    sound.init();
    sound.pop();
    setKind('pic');
  };
  byId('sea').onclick = () => {
    sound.init();
    sound.pop();
    openSeasonCalendar();
  };
  byId('seaX').innerHTML = svgIcon(ICONS.x);
  byId('seaX').onclick = () => (byId('seaD').hidden = true);
  byId('seaD').onclick = (e) => {
    if (e.target === byId('seaD')) {
      byId('seaD').hidden = true;
    }
  };
  {
    const fill = () => {
      const k = BREEDS[adoption.mixParentA].k;
      fillBreedSelect(byId('mA'), null);
      fillBreedSelect(byId('mB'), k);
      for (const o of [...byId('mB').querySelectorAll('option')]) {
        if (o.value === adoption.mixParentA) {
          o.remove();
        }
      }
      if (BREEDS[adoption.mixParentB].k !== k || adoption.mixParentB === adoption.mixParentA) {
        adoption.mixParentB = byId('mB').querySelector('option').value;
      }
      byId('mA').value = adoption.mixParentA;
      byId('mB').value = adoption.mixParentB;
    };
    fill();
    byId('mA').onchange = () => {
      adoption.mixParentA = byId('mA').value;
      fill();
      resetColorEditor();
      showBreed();
    };
    byId('mB').onchange = () => {
      adoption.mixParentB = byId('mB').value;
      resetColorEditor();
      showBreed();
    };
    for (const [i, f] of [
      [
        'mW',
        (v) => {
          adoption.mixCoat = v;
        },
      ],
      [
        'mC',
        (v) => {
          adoption.mixColor = v;
        },
      ],
    ]) {
      for (const b of byId(i).children) {
        b.onclick = () => {
          f(b.value);
          sound.init();
          sound.pop();
          resetColorEditor();
          showBreed();
        };
      }
    }
    byId('breedS').onchange = () => {
      adoption.index = breedList(adoption.kind).indexOf(byId('breedS').value);
      resetColorEditor();
      sound.init();
      sound.pop();
      showBreed();
    };
    byId('mS').onclick = () => {
      resetColorEditor();
      adoption.mixSeed = (1 + Math.random() * 900) | 0;
      sound.init();
      sound.pop();
      showBreed();
    };
  }
  for (const [i, k, d] of [
    ['prev', 'l', -1],
    ['next', 'r', 1],
  ]) {
    byId(i).innerHTML = svgIcon(ICONS[k]);
    byId(i).onclick = () => {
      adoption.index += d;
      resetColorEditor();
      sound.init();
      sound.pop();
      showBreed();
    };
  }
  byId('dyeB').onclick = () => {
    const t = byId('tint');
    t.hidden = !t.hidden;
    if (t.hidden) {
      lookalike.brush = null;
    }
    byId('adopt').classList.toggle('side', !t.hidden);
    byId('dyeB').setAttribute('aria-pressed', !t.hidden);
    sound.pop();
    showBreed();
  };
  byId('adX').innerHTML = byId('clX').innerHTML = svgIcon(ICONS.x);
  byId('adX').onclick = () => {
    closeAll();
    showHome();
  };
  byId('adoptB').onclick = adoptPet;
  byId('nameIn').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      adoptPet();
    }
  });
  byId('clX').onclick = () => {
    const pet = session.selectedPet;
    const hadTrials = Object.keys(pet.tryingOn).length > 0;
    putBack(pet);
    pet.dress();
    closeAll();
    showHome();
    pet.pos.set(...(pet.keep ? [pet.keep[0], 0, pet.keep[1]] : [1.2, 0, 0.6]));
    pet.ground();
    pet.set('idle', {
      t: 3,
      pose: 'sit',
    });
    if (hadTrials) say('What you did not buy is back on its hanger.');
    else say(Object.keys(pet.data.wear).length ? pet.data.name + ' feels fabulous.' : 'Closet closed.');
  };
  byId('strip').onclick = () => {
    putBack(session.selectedPet);
    session.selectedPet.data.wear = {};
    closet.draft = null;
    session.selectedPet.dress();
    sound.pop();
    if (closet.slot === 'design') {
      closet.slot = 'body';
    }
    drawCloset();
    saveGame();
  };
  byId('rand').onclick = () => {
    if (closet.slot === 'design') {
      return randomDesign();
    }
    const w = {};
    for (const [s] of WARDROBE_SLOTS) {
      const o = WARDROBE_ITEMS.filter((i) => i.slot === s && (!i.price || savedGame.owned.includes(i.id)));
      if (o.length && chance(0.72)) {
        const i = pick(o);
        w[s] = {
          id: i.id,
          c: (Math.random() * i.cols.length) | 0,
        };
      }
    }
    putBack(session.selectedPet);
    session.selectedPet.data.wear = w;
    session.selectedPet.dress();
    session.selectedPet.hop(0.2);
    session.selectedPet.delight = 0.8;
    sound.yay();
    emitParticles('star', session.selectedPet.headPos(), 6, {
      sp: 2,
    });
    drawCloset();
    saveGame();
  };
  addEventListener('resize', resizeView);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && savedGame.pets.length) {
      saveGame();
      pushToCloud();
    }
  });
  window.claude?.hot?.snapshot?.(() => JSON.parse(JSON.stringify(savedGame)));
  if (window.claude?.hot?.ready) {
    window.claude.hot.ready(startWhenReady);
  } else {
    startWhenReady(window.claude?.hot?.data);
  }
}
