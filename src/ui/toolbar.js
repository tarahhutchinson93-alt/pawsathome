/**
 * Interface
 */
import { groomLabel } from '../pets/care/coat-type.js';
import { activityProps, startActivity } from '../activities/home/base-activities.js';
import { blowBubbles, bubbles, popBubble } from '../activities/home/bubbles.js';
import { activityMenuFor } from '../activities/menus.js';
import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { byId, vec3 } from '../core/helpers.js';
import { say } from '../game/session.js';
import { ballModels } from '../game/spawning.js';
import { closeGame } from '../games/arcade.js';
import { challengeAt, goToChallenge } from '../games/brain-teasers.js';
import { drawItemMenu, openItemMenu } from '../house/object-actions.js';
import { currentPlaceKey, isTrip, ownPets } from '../house/travel.js';
import { toggleOverview } from '../input/camera-controls.js';
import { isSeeingWholePlace } from '../input/overview.js';
import { restingToyPoint } from '../input/pointer-input.js';
import { drawSpotMenu } from '../input/tap-targets.js';
import { OUTINGS } from '../outings/destinations.js';
import { endBath, startBath } from '../pets/care/bath.js';
import { cueTray } from '../pets/care/cues.js';
import { FOODS, drinkWater, feedPet } from '../pets/care/daily-care.js';
import { tricksFor } from '../pets/care/petting.js';
import { messes, mopUp, pottyBreak, scoopLitter } from '../pets/care/potty.js';
import { giveTreat, treatEveryone, treatsFor } from '../pets/care/treats.js';
import { ballJoiners } from '../pets/movement/ball-play.js';
import { playTheirWay } from '../pets/social/chemistry.js';
import { PAIR_MENU, bondLevel, friendOf, playPairScene } from '../pets/social/together.js';
import { askForTrick } from '../pets/training/tricks.js';
import { savedGame } from '../save/game-save.js';
import { finishScript, scripts, stopPetScript } from '../scripting/script-runner.js';
import { SEASONAL_ACTIVITIES } from '../seasons/seasons.js';
import { adoption } from '../state/adoption.js';
import { closet } from '../state/closet.js';
import { props } from '../state/props.js';
import { roomState } from '../state/room-state.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';
import { social } from '../state/social.js';
import { taps } from '../state/taps.js';
import { leaveColorEditor, openAdopt } from './adoption.js';
import { openCloset } from './closet.js';
import { closeEarn } from './earn-panel.js';
import { openFriendBook } from './friend-book.js';
import { createElement } from './hud.js';
import { ICONS, svgIcon } from './icons.js';
import { callAll } from './map-screen.js';

export const TOOL_HINTS = {
  pet: () =>
    'Stroke ' +
    (session.selectedPet ? session.selectedPet.data.name : 'your pet') +
    ' with your finger or mouse',
  food: () => 'What’s on the menu?',
  wash: () => 'Rub the soap all over ' + session.selectedPet.data.name,
  play: () => (session.tool === 'wand' ? 'Wave the feather around' : 'Tap the floor to throw'),
  trick: () => 'Pick a trick, then pat ' + session.selectedPet.data.name + ' when it goes well',
  bub: () => 'Tap to blow bubbles for them to pop',
  mouse: () => 'Wound up and off it goes. Watch them chase it',
  disc: () => 'Tap the floor to send the frisbee flying',
  dot: () => 'Move the light around the floor for them to chase',
  fly: () => 'Watch them go after the butterfly',
  snow: () => 'Tap to throw a snowball',
  pals: () =>
    friendOf(session.selectedPet)
      ? 'What shall ' +
        session.selectedPet.data.name +
        ' and ' +
        friendOf(session.selectedPet).data.name +
        ' do together?'
      : ownPets().length > 1
        ? 'Nobody else is in here with ' + session.selectedPet.data.name + ' right now'
        : 'Adopt a second pet so ' + session.selectedPet.data.name + ' has a friend',
  explore: () =>
    session.place === 'room'
      ? 'Send ' + session.selectedPet.data.name + ' somewhere, or tap the furniture'
      : OUTINGS[session.outingKey].hi,
  brush: () => 'Brush in long, gentle strokes',
  rinse: () => 'Rinse off every bubble',
};

export const setTool = extensible(function (t) {
  session.tool = t;
  ballJoiners();
  if (t !== 'bub') {
    [...bubbles].forEach(popBubble);
  }
  activityProps.fly.visible = t === 'fly';
  props.laserDot.visible = t === 'dot';
  props.toyMouse.visible = t === 'mouse';
  if (t === 'mouse') {
    props.toyMouse.position.set(0.5, 0.02, 1);
    props.toyMouse.nap = 0;
  }
  if (t === 'dot') {
    restingToyPoint.set(0.6, 0.03, 1);
  }
  if (['bub', 'fly', 'dot', 'mouse'].includes(t)) {
    props.ball.o.visible = props.ball.on = false;
    if (props.ball.by) {
      props.ball.by.set('idle');
      props.ball.by = null;
    }
  }
  if (t === 'bub') {
    blowBubbles(vec3(0, 0.9, 1.1));
  }
  if (ballModels[t]) {
    props.ball.o.rotation.set(0, 0, 0);
    if (!props.ball.by) {
      props.ball.o.visible = false;
      props.ball.o = ballModels[t];
      props.ball.on = false;
      props.ball.o.visible = true;
      props.ball.o.position.set(0.2, 0.12, 2.15);
      props.ball.v.set(0, 0, 0);
    }
  }
  if (t === 'wand') {
    props.ball.o.visible = props.ball.on = false;
    if (props.ball.by) {
      props.ball.by.set('idle');
      props.ball.by = null;
    }
  }
  props.wand.visible = t === 'wand';
  if (t === 'wand') {
    props.wand.position.set(0.3, 0.7, 1.4);
  }
  drawTray();
  say(
    (
      (t === 'pet' ? TOOL_HINTS[session.menu] : TOOL_HINTS[t] || TOOL_HINTS[session.menu]) || TOOL_HINTS.pet
    )(),
  );
});

function openTreatShelf(isOpen) {
  session.isTreatShelfOpen = isOpen;
  sound.pop();
  drawTray();
}

const priced = (name, price) => (price ? `${name} · ${price}` : name);

function mealButtons() {
  const meals = FOODS.filter((food) => !food.isTreat).map((food) =>
    createElement('button', priced(food[0], food[1]), () => feedPet(FOODS.indexOf(food))),
  );
  return [
    ...meals,
    createElement('button', 'Fresh water', drinkWater),
    createElement('button', 'Treats', () => openTreatShelf(true)),
    createElement('button', 'Move the bowls', showHowToMoveBowls),
  ];
}

function treatButtons() {
  return [
    ...treatsFor(session.selectedPet).map((treat) =>
      createElement('button', priced(treat.name, treat.price), () => giveTreat(treat)),
    ),
    createElement('button', 'One for everybody', treatEveryone),
    createElement('button', 'Back to meals', () => openTreatShelf(false)),
  ];
}

/** Zooms out so there is somewhere to drag them to. */
function showHowToMoveBowls() {
  if (!isSeeingWholePlace()) toggleOverview();
  session.isMovingBowls = true;
  say('Drag a bowl anywhere you like. Tap Closer when you’re done.');
}

function pottyButtons() {
  const buttons = [createElement('button', 'Potty break', pottyBreak)];
  if (savedGame.lit && session.place !== 'yard') {
    buttons.push(createElement('button', 'Scoop litter', scoopLitter));
  }
  if (messes.some((mess) => mess.o.visible)) {
    const cleanUp = () => {
      for (const mess of messes.filter((m) => m.o.visible)) mopUp(mess);
      drawTray();
    };
    buttons.push(createElement('button', 'Clean up', cleanUp));
  }
  return buttons;
}

export function setMenu(m) {
  if (m === 'closet') {
    endBath();
    return openCloset();
  }
  const was = session.menu;
  session.menu = m;
  session.isTreatShelfOpen = false;
  taps.openItem = null;
  taps.openSpot = null;
  if (m === 'play' || m === 'wash') {
    for (const s of [...scripts]) {
      if (s.stage) {
        finishScript(s);
      }
    }
    if (session.selectedPet) {
      stopPetScript(session.selectedPet);
    }
  } else {
    for (const s of [...scripts]) {
      if (s.key === 'course' || s.key === 'cups') {
        finishScript(s);
      }
    }
  }
  if (was === 'wash' && m !== 'wash') {
    endBath();
  }
  if (m !== 'play') {
    props.ball.o.visible = false;
    props.ball.on = false;
    if (props.ball.by) {
      props.ball.by.set('idle');
      props.ball.by = null;
    }
  }
  document.querySelectorAll('#dock button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m));
  if (m === 'wash') {
    startBath();
  } else {
    setTool(m === 'play' ? 'ball' : 'pet');
  }
}

export const drawTray = extensible(function () {
  const T = byId('tray');
  const A = [];
  if (taps.openSpot && !session.gameButtons && session.selectedPet) {
    T.hidden = false;
    T.replaceChildren(...drawSpotMenu());
    return;
  }
  if (taps.openItem && !session.gameButtons) {
    T.hidden = false;
    T.replaceChildren(...drawItemMenu());
    return;
  }
  if (session.gameButtons) {
    T.hidden = false;
    T.replaceChildren(
      ...session.gameButtons.map(([n, f]) => {
        const b = createElement('button', n, f);
        b.className = 'go';
        if (session.gameButtons.length > 1) {
          b.style.padding = '8px 20px';
        }
        return b;
      }),
    );
    return;
  }
  if (session.menu === 'pals' && friendOf(session.selectedPet)) {
    const b = friendOf(session.selectedPet);
    const l = bondLevel(session.selectedPet, b);
    const w = createElement(
      'button',
      'With ' + b.data.name,
      () => {
        social.palIndex++;
        sound.pop();
        drawTray();
        say(TOOL_HINTS.pals());
      },
      true,
    );
    const m = createElement('small', '●'.repeat(l) + '○'.repeat(5 - l));
    m.style.color = '#fff';
    m.setAttribute('aria-label', 'friendship ' + l + ' of 5');
    w.append(m);
    A.push(w);
    {
      const t = createElement('button', 'Their way', () =>
        playTheirWay(session.selectedPet, friendOf(session.selectedPet)),
      );
      t.className = 'chal';
      A.push(t);
    }
    for (const [k, n] of PAIR_MENU) {
      A.push(createElement('button', n, () => playPairScene(k)));
    }
  } else if (session.menu === 'pals') {
    if (ownPets().length > 1 && !isTrip(currentPlaceKey())) {
      A.push(
        createElement('button', 'Call everyone here', () => {
          callAll();
          setTimeout(() => {
            if (session.menu === 'pals') {
              drawTray();
            }
          }, 300);
        }),
      );
    }
    A.push(createElement('button', 'Adopt a friend', openAdopt));
  }
  if (session.menu === 'pals') {
    const book = createElement('button', 'Friends and play dates', openFriendBook);
    // right after the name of whoever they are with
    A.splice(friendOf(session.selectedPet) ? 1 : 0, 0, book);
  }
  if (session.menu === 'explore') {
    if (session.place === 'yard' && session.selectedPet) {
      const g = challengeAt(session.outingKey);
      if (g) {
        const b = createElement('button', g[2].replace('?', '') + ' challenge', () =>
          goToChallenge(session.outingKey),
        );
        b.className = 'chal';
        A.push(b);
      }
    }
    if (session.place !== 'yard') {
      const sn = new Set();
      for (const it of roomState.items) {
        if (it.F.use && !sn.has(it.k)) {
          sn.add(it.k);
          A.push(
            createElement('button', it.F.n, () => {
              const o = roomState.items.find((i) => i.k === it.k && !i.busy) || it;
              openItemMenu(o);
            }),
          );
        }
      }
    }
    {
      const L = activityMenuFor(session.place === 'yard' ? session.outingKey : 'room');
      const sk =
        session.place === 'yard' && session.outingKey === 'yard'
          ? SEASONAL_ACTIVITIES[season.index].map((q) => q[0])
          : [];
      for (const [k, label] of [...L].sort((a, b) => sk.includes(b[0]) - sk.includes(a[0]))) {
        const n = groomLabel(k, session.selectedPet, label);
        A.push(createElement('button', n, () => startActivity(k)));
      }
    }
  }
  if (session.menu === 'food') {
    A.push(...(session.isTreatShelfOpen ? treatButtons() : mealButtons()));
  }
  if (session.menu === 'wash') {
    for (const [k, n] of [
      ['soap', 'Soap'],
      ['rinse', 'Rinse'],
      ['brush', 'Brush'],
    ]) {
      A.push(createElement('button', n, () => setTool(k), session.tool === k));
    }
  }
  if (session.menu === 'potty') {
    A.push(...pottyButtons());
  }
  if (session.menu === 'play') {
    for (const [k, n] of [
      ['ball', 'Ball'],
      ['yarn', 'Yarn'],
      ['disc', 'Frisbee'],
      ['duck', 'Squeaky duck'],
      ['jingle', 'Jingle ball'],
      ['wand', 'Feather'],
      ['mouse', 'Wind-up mouse'],
      ['bub', 'Bubbles'],
      ['dot', 'Light dot'],
      ...(session.place === 'yard' ? [season.isWinter ? ['snow', 'Snowballs'] : ['fly', 'Butterfly']] : []),
    ]) {
      A.push(createElement('button', n, () => setTool(k), session.tool === k));
    }
  }
  if (session.menu === 'trick') {
    A.push(...cueTray(session.selectedPet));
  }
  if (session.menu === 'trick') {
    for (const [k, n] of tricksFor(session.selectedPet)) {
      const s = Math.floor((session.selectedPet && session.selectedPet.data.tr[k]) || 0);
      const b = createElement('button', n, () => askForTrick(k));
      const m = createElement('small', '●'.repeat(s) + '○'.repeat(5 - s));
      m.setAttribute('aria-label', 'level ' + s + ' of 5');
      b.append(m);
      A.push(b);
    }
  }
  T.hidden = !A.length;
  T.replaceChildren(...A);
});

export function closeAll() {
  leaveColorEditor();
  if (session.openGame) {
    closeGame();
  }
  byId('tint').replaceChildren();
  byId('pic').replaceChildren();
  if (adoption.previewPet) {
    adoption.previewPet.remove();
    adoption.previewPet = null;
  }
  props.bowls.visible = true;
  if (session.closetPet) {
    session.closetPet = null;
  }
  closet.thumbnailQueue = [];
  if (closet.thumbnailPet) {
    closet.thumbnailPet.remove();
    closet.thumbnailPet = null;
  }
}
/* coin guide: amounts match the earn() calls above */

/** Runs once at start-up, in the order listed in app/features.js. */

/* coin guide: amounts match the earn() calls above */

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('eX').onclick = closeEarn;
  byId('eX').innerHTML = svgIcon(ICONS.x);
  byId('earn').onclick = (e) => {
    if (e.target === byId('earn')) {
      closeEarn();
    }
  };
  addEventListener('keydown', (e) => {
    if (byId('earn').hidden) {
      return;
    }
    if (e.key === 'Escape') {
      closeEarn();
    } else if (e.key === 'Tab') {
      const f = [...byId('earn').querySelectorAll('button')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  /* closet */
}
