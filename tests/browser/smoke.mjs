/**
 * Plays the real game in a headless browser: every activity in every place, then a save and reload.
 * Run with `npm run test:browser`. Install a browser once with `npx playwright install chromium`.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.mjs';

const PLACES = ['living', 'yard', 'park', 'beach', 'woods', 'hike', 'farm', 'zoo', 'bistro', 'salon', 'vet'];
const SECONDS_PER_ACTIVITY = 6;
const BOOT_TIMEOUT_MS = 120_000;

const pet = (id, breed, name) => ({
  id,
  breed,
  name,
  age: 14,
  loc: 'living',
  food: 70,
  water: 70,
  clean: 80,
  joy: 75,
  energy: 90,
  wear: {},
  tr: {},
});
const SAVE = {
  v: 1,
  t: Date.now(),
  coins: 500,
  snd: false,
  pets: [pet('a', 'dane', 'Blue'), pet('b', 'ginger', 'Oreo')],
};

const server = await startServer(0);
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('response', (response) => {
  if (response.status() >= 400 && response.url().includes('localhost'))
    errors.push(`${response.status()} ${response.url()}`);
});

const waitForGame = () => page.waitForSelector('#load', { state: 'detached', timeout: BOOT_TIMEOUT_MS });

try {
  // the game loop is driven by hand so the test does not depend on the speed of this machine
  await page.addInitScript((save) => {
    window.__still = true;
    if (!localStorage.getItem('paws-at-home-v1'))
      localStorage.setItem('paws-at-home-v1', JSON.stringify(save));
  }, SAVE);
  await page.goto(`http://localhost:${server.address().port}/`);
  await waitForGame();

  // different regulars visit each day, so check them all rather than only today's
  const strangers = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [{ BREEDS }, { CAFE_REGULARS }, { REGULARS }] = await Promise.all(
      ['pets/breeds/base-breeds', 'config/cafe', 'outings/destinations'].map(load),
    );
    return [...CAFE_REGULARS, ...REGULARS].filter((guest) => !BREEDS[guest.breed]).map((guest) => guest.name);
  });
  assert.deepEqual(strangers, [], 'every regular has a real breed');

  for (const place of PLACES) {
    const played = await page.evaluate(
      async ([placeKey, secondsEach]) => {
        const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
        const [
          { stepGame },
          { visitPlace },
          { activityMenuFor },
          { startActivity, ACTIVITIES },
          { stopAll },
          { session },
        ] = await Promise.all(
          [
            'engine/game-loop',
            'house/travel',
            'activities/menus',
            'activities/home/base-activities',
            'scripting/script-runner',
            'state/session',
          ].map(load),
        );
        const run = (duration) => {
          for (let elapsed = 0; elapsed < duration; elapsed += 1 / 30) stepGame(1 / 30);
        };
        if (placeKey !== 'living') {
          visitPlace(placeKey);
          await new Promise((resolve) => setTimeout(resolve, 2500));
        }
        run(1);
        const menu = activityMenuFor(placeKey === 'living' ? 'room' : placeKey);
        for (const [key, label] of menu) {
          if (!ACTIVITIES[key])
            throw new Error(`"${label}" is on the ${placeKey} menu but "${key}" is not registered`);
          stopAll();
          startActivity(key, session.selectedPet);
          run(secondsEach);
        }
        stopAll();
        return menu.length;
      },
      [place, SECONDS_PER_ACTIVITY],
    );
    console.log(`${place}: ${played} activities`);
  }

  const furniture = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [
      { ROOM_FURNITURE },
      { visitPlace },
      { createFurnitureItem },
      { roomState },
      { buildNavGrid },
      { useItem },
      { stepGame },
      { stopAll },
      { pets },
    ] = await Promise.all(
      [
        'house/furniture/index',
        'house/travel',
        'house/room-builder',
        'state/room-state',
        'house/pathfinding',
        'pets/behavior/furniture-use',
        'engine/game-loop',
        'scripting/script-runner',
        'game/session',
      ].map(load),
    );
    visitPlace('living');
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const { roomGroup } = await load('engine/renderer');
    for (const { key, isFlat } of ROOM_FURNITURE) {
      if (isFlat) continue; // rugs are only for lying around on
      for (const pet of pets.filter((candidate) => !candidate.isVisitor)) {
        stopAll();
        roomState.items.forEach((item) => roomGroup.remove(item.o));
        const item = createFurnitureItem([key, 2.6, -1.4, 0, 0]);
        roomState.items = [item];
        roomGroup.add(item.o);
        buildNavGrid();
        pet.loc = 'living';
        pet.pos.set(0, 0, 1);
        pet.set('idle');
        useItem(pet, item);
        for (let elapsed = 0; pet.script && elapsed < 90; elapsed += 1 / 30) stepGame(1 / 30);
        if (pet.script) throw new Error(`${pet.data.name} never finished with "${key}"`);
      }
    }
    return ROOM_FURNITURE.length;
  });
  console.log(`furniture: ${furniture} pieces`);

  const made = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [
      { startActivity },
      { stepGame },
      { stopAll },
      { savedGame },
      { askAboutPlayDate, sayGoodbye },
      { playDate },
      { NEIGHBORS },
      { friendList },
    ] = await Promise.all(
      [
        'activities/home/base-activities',
        'engine/game-loop',
        'scripting/script-runner',
        'save/game-save',
        'house/play-dates',
        'state/play-date',
        'config/play-dates',
        'house/friends',
      ].map(load),
    );
    const run = (duration, isDone = () => false) => {
      for (let elapsed = 0; elapsed < duration && !isDone(); elapsed += 1 / 30) stepGame(1 / 30);
    };
    stopAll();
    startActivity('craft');
    run(1);
    document.querySelector('#crG').click();
    run(90, () => savedGame.crafts.length > 0);
    stopAll();
    askAboutPlayDate({ ...NEIGHBORS[0], visits: 0 });
    document.querySelector('#knY').click();
    run(20);
    const hadGuest = Boolean(playDate.guest);
    sayGoodbye();
    run(30, () => !playDate.guest);
    return {
      crafts: savedGame.crafts.length,
      hadGuest,
      guestWentHome: !playDate.guest,
      friends: friendList().length,
    };
  });
  const fitting = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [{ openCloset }, { savedGame }, { session }, { tryOn }, { ITEMS_BY_ID }] = await Promise.all(
      ['ui/closet', 'save/game-save', 'state/session', 'ui/fitting-room', 'wardrobe/base-items'].map(load),
    );
    openCloset();
    savedGame.coins = 500;
    tryOn(ITEMS_BY_ID.party);
    const afterTrying = [savedGame.coins, Boolean(session.selectedPet.data.wear.hat)];
    document.querySelector('#fitBuy').click();
    const afterBuying = [savedGame.coins, session.selectedPet.data.wear.hat?.id];
    tryOn(ITEMS_BY_ID.hoodie);
    document.querySelector('#clX').click();
    const afterLeaving = [
      savedGame.owned.includes('hoodie'),
      Object.keys(session.selectedPet.tryingOn).length,
    ];
    return { afterTrying, afterBuying, afterLeaving };
  });
  assert.deepEqual(fitting, {
    afterTrying: [500, false],
    afterBuying: [500 - 20, 'party'],
    afterLeaving: [false, 0],
  });
  console.log('trying clothes on: fine');

  assert.deepEqual(made, { crafts: 1, hadGuest: true, guestWentHome: true, friends: 1 });
  console.log('crafts and play dates: fine');

  const gear = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [{ openCard }, { savedGame }, { session }, { canSlip }] = await Promise.all(
      ['ui/pet-card', 'save/game-save', 'state/session', 'pets/care/living-with-it'].map(load),
    );
    const pet = session.selectedPet;
    pet.data.cr = 'wobbly';
    savedGame.coins = 100;
    const slippedBefore = canSlip(pet);
    openCard(pet);
    document.querySelector('#gear-socks').click();
    const result = [savedGame.coins, pet.data.gear.socks, slippedBefore, canSlip(pet)];
    delete pet.data.cr;
    openCard(pet);
    document.querySelector('#cX').click();
    return result;
  });
  assert.deepEqual(gear, [100 - 20, 1, true, false]);
  console.log('helpful things for special needs: fine');

  const games = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [
      { ARCADE_GAMES, GAMES, closeGame, openGames, startGame },
      { BRAIN_TEASERS, TRIP_CHALLENGES },
      { session },
    ] = await Promise.all(['games/arcade', 'games/brain-teasers', 'state/session'].map(load));
    const keys = [...ARCADE_GAMES, ...BRAIN_TEASERS, ...TRIP_CHALLENGES].map(([key]) => key);
    const broken = keys.filter((key) => {
      if (!GAMES[key]) return true;
      openGames();
      startGame(key);
      return session.openGame !== key;
    });
    closeGame();
    return { count: keys.length, broken };
  });
  assert.deepEqual(games.broken, []);
  console.log(`games: ${games.count}`);

  const shown = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [
      { keepCraft, keptCrafts },
      display,
      { deliverFurniture, openDecor, closeDecor, stowItem },
      { decorator },
      { roomState },
    ] = await Promise.all(
      ['crafts/keepsakes', 'crafts/display', 'house/decorating', 'state/decorator', 'state/room-state'].map(
        load,
      ),
    );
    keepCraft({
      o: 'mug',
      d: 'print',
      k: 'paw',
      a: ['dog'],
      c: ['#e0564c'],
      n: ['Test'],
      b: '#fffaf0',
      u: 1,
      on: 0,
      at: null,
    });
    const [craft] = keptCrafts();
    const places = [display.whereIs(craft)];
    display.hangOnWall(craft);
    places.push(display.whereIs(craft));
    openDecor();
    deliverFurniture('craftshelf');
    display.standOnFurniture(craft);
    places.push(craft.at.k);
    decorator.selected = roomState.items.find((item) => item.k === craft.at.k);
    stowItem();
    places.push(display.whereIs(craft));
    closeDecor();
    return places;
  });
  assert.deepEqual(shown, ['In storage', 'On the wall · Living room', 'craftshelf', 'In storage']);
  console.log('showing crafts: fine');

  const wardrobe = await page.evaluate(async () => {
    const load = (path) => import(new URL(`src/${path}.js`, location.href).href);
    const [{ WARDROBE_ITEMS }, { session }] = await Promise.all(
      ['wardrobe/base-items', 'state/session'].map(load),
    );
    const ids = WARDROBE_ITEMS.map((item) => item.id);
    for (const item of WARDROBE_ITEMS)
      item.make(session.selectedPet.model, item.cols.at(-1), { id: item.id });
    return { count: ids.length, repeated: ids.filter((id, i) => ids.indexOf(id) !== i) };
  });
  assert.deepEqual(wardrobe.repeated, [], 'every item needs its own id');
  console.log(`clothes: ${wardrobe.count}`);

  await page.evaluate(async () => {
    const { saveGame, savedGame } = await import(new URL('src/save/game-save.js', location.href).href);
    savedGame.coins = 1234;
    saveGame();
  });
  await page.reload();
  await waitForGame();
  const coins = await page.evaluate(
    async () => (await import(new URL('src/save/game-save.js', location.href).href)).savedGame.coins,
  );
  assert.ok(coins >= 1234, 'progress survives a reload');
  assert.deepEqual(errors, []);
  console.log('All good.');
} finally {
  await browser.close();
  server.close();
}
