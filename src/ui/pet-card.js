/**
 * The pet card: age, nature, friends and diary
 */
import { coatOf } from '../pets/care/coat-type.js';
import { describeOwnWays } from '../pets/personality/own-ways.js';
import { sound } from '../audio/sound-effects.js';
import { CAFE_REGULARS } from '../config/cafe.js';
import { byId, clamp } from '../core/helpers.js';
import { FURNITURE } from '../house/furniture-catalog.js';
import { currentPlaceKey, ownPets, placeName } from '../house/travel.js';
import { REGULARS } from '../outings/destinations.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { FOODS } from '../pets/care/daily-care.js';
import { SPECIAL_NEEDS } from '../pets/care/special-needs.js';
import { favoriteTreatOf } from '../pets/care/treats.js';
import { nextText } from '../pets/growth/birthdays.js';
import { GROWTH_SPEEDS, ageText, stageName, stageOf } from '../pets/growth/life-stages.js';
import { DRIVE_NOTES, strongestDrive } from '../pets/personality/breed-drives.js';
import { TOY_NAMES } from '../pets/personality/nature.js';
import { PERSONALITIES } from '../pets/personality/personas.js';
import { QUIRKS } from '../pets/personality/quirks.js';
import { feelingText } from '../pets/social/chemistry.js';
import { bondLevel } from '../pets/social/together.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { session } from '../state/session.js';
import { drawCareOptions } from './adoption-special-care.js';
import { drawCareGear } from './care-gear-list.js';
import { createElement } from './hud.js';

export function tabState() {
  const T = byId('tabs').children;
  ownPets().forEach((pet, i) => {
    const s = T[i] && T[i].querySelector('small');
    if (!s) {
      return;
    }
    const t =
      pet.loc !== currentPlaceKey()
        ? placeName(pet.loc)
        : pet.lab ||
          (pet.activity === 'walk'
            ? 'wandering'
            : pet.activity === 'sleep'
              ? 'napping'
              : pet === session.selectedPet
                ? 'with you'
                : 'hanging out');
    if (s.textContent !== t) {
      s.textContent = t;
    }
  });
}

export function openCard(p = session.selectedPet) {
  if (!p) {
    return;
  }
  const d = p.data;
  const b = byId('card');
  const I2 = (a, t) => {
    const li = createElement('li');
    li.append(createElement('strong', a), createElement('span', t));
    return li;
  };
  b.hidden = false;
  byId('cN').textContent = d.name;
  byId('cB').textContent = BREEDS[d.breed].n + ' · ' + stageName(d) + ' · ' + ageText(d);
  const fr = [
    ...ownPets()
      .filter((q) => q !== p)
      .map((q) => [bondLevel(p, q), q.data.name]),
    ...[...REGULARS, ...CAFE_REGULARS]
      .filter((g) => savedGame.bond[[d.id, g.id].sort().join('+')] >= 1)
      .map((g) => [Math.min(5, (savedGame.bond[[d.id, g.id].sort().join('+')] / 3) | 0), g.name]),
  ].sort((a, b) => b[0] - a[0]);
  const bond = fr.length
    ? fr
        .map(
          ([l, n]) =>
            n +
            ' (' +
            ['just met', 'getting to know', 'friends', 'good friends', 'best friends', 'inseparable'][l] +
            ')',
        )
        .join(', ')
    : 'No other pets yet';
  byId('cL').replaceChildren(
    I2('Birthday', d.due ? 'Today! Throw a party to celebrate' : nextText(d)),
    I2('Personality', PERSONALITIES[d.pn].n + '. ' + d.name + ' ' + PERSONALITIES[d.pn].d + '.'),
    I2('Coat', `${coatOf(d).name}. ${coatOf(d).care}`),
    ...describeOwnWays(d).map(([title, text]) => I2(title, text)),
    ...(strongestDrive(d).length
      ? [
          I2(
            'Bred for',
            strongestDrive(d)
              .map((k, i) =>
                i
                  ? DRIVE_NOTES[k][0].toLowerCase() + ' (' + DRIVE_NOTES[k][1] + ')'
                  : DRIVE_NOTES[k][0] + ' (' + DRIVE_NOTES[k][1] + ')',
              )
              .join(', and '),
          ),
        ]
      : []),
    I2(
      'Needs',
      PERSONALITIES[d.pn].need +
        (stageOf(d) === 3
          ? ' At this age: soft beds, shorter games and more naps.'
          : stageOf(d) === 0
            ? ' At this age: small meals, short games and lots of potty breaks.'
            : ''),
    ),
    ...(d.cr ? [I2('Special care', SPECIAL_NEEDS[d.cr].li.replace(/\{n\}/g, d.name))] : []),
    I2(
      'Trust',
      d.tru > 92
        ? 'Trusts you completely'
        : d.tru > 65
          ? 'Feels at home with you'
          : d.tru > 35
            ? 'Getting to know you'
            : 'Still a little unsure',
    ),
    I2('Favorite toy', d.found.toy ? TOY_NAMES[d.fav.toy] : 'Not found yet. Try different toys'),
    I2('Favorite food', d.found.food ? FOODS[d.fav.food][0] : 'Not found yet. Try each one'),
    I2('Favorite treat', d.found.treat ? favoriteTreatOf(p).name : 'Not found yet. Try different treats'),
    I2('Favorite spot', d.found.spot ? FURNITURE[d.fav.spot].n : 'Not found yet. Watch where they settle'),
    I2(
      'Quirks',
      ((k) =>
        k.length
          ? k.map((q) => QUIRKS[q][0] + ': ' + QUIRKS[q][1]).join('. ') +
            '.' +
            (k.length < 2 ? ' One more to find.' : '')
          : 'Two to find out. Just spend time together.')(d.qk.filter((k) => d.qf[k])),
    ),
    I2(
      'With the others',
      ownPets()
        .filter((q) => q !== p)
        .slice(0, 6)
        .map((q) => d.name + ' ' + feelingText(p, q))
        .join('. ') + (ownPets().length > 1 ? '.' : 'Nobody else lives here yet.'),
    ),
    I2('Friends', bond),
  );
  {
    const s = stageOf(d);
    const B = [6, 12, 96, 180];
    const lo = [0, 6, 12, 96][s];
    const f = clamp((d.age - lo) / (B[s] - lo), 0, 1);
    byId('cS').innerHTML = ['Baby', 'Young', 'Adult', 'Senior']
      .map(
        (n, i) =>
          `<div><i style="width:${i < s ? 100 : i === s ? Math.max(6, f * 100) : 0}%"></i><span>${n}</span></div>`,
      )
      .join('');
  }
  byId('cG').replaceChildren(
    ...Object.entries(GROWTH_SPEEDS).map(([k, [n]]) => {
      const q = createElement(
        'button',
        n,
        () => {
          savedGame.grow = k;
          sound.pop();
          saveGame();
          openCard(p);
        },
        (savedGame.grow || 'normal') === k,
      );
      q.id = 'g-' + k;
      return q;
    }),
  );
  byId('cGn').textContent =
    {
      off: 'Everyone stays the age they are now, with no birthdays.',
      slow: 'A birthday about every 20 hours of play.',
      normal: 'A birthday about every 10 hours of play.',
      fast: 'A birthday about every 3 hours of play.',
    }[savedGame.grow || 'normal'] +
    (savedGame.grow === 'off' ? '' : ' Pets only grow while you play, never while you are away.');
  drawCareOptions(p);
  drawCareGear(p);
  byId('cD').replaceChildren(
    ...(savedGame.log.length
      ? savedGame.log.slice(0, 14).map(([t, x]) =>
          I2(
            new Date(t).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            }),
            x,
          ),
        )
      : [I2('Today', 'The diary fills up as things happen.')]),
  );
  byId('cX').focus();
}
