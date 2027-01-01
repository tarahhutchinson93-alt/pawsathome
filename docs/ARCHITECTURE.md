# How the code is organised

The game is plain JavaScript modules with one library, [three.js](https://threejs.org), kept in `vendor/`. The browser loads `index.html`, which loads `src/main.js`.

## Folders

| Folder             | What lives there                                                                    |
| ------------------ | ----------------------------------------------------------------------------------- |
| `src/app`          | Start-up: `features.js` lists every feature in order, `bootstrap.js` opens the game |
| `src/config`       | Settings you can safely change: rewards, prices, needs, ages, camera, screen sizes  |
| `src/core`         | Small helpers with no game knowledge, plus the extension mechanism                  |
| `src/state`        | Shared, changing values, grouped by topic (`session`, `view`, `closet` and so on)   |
| `src/engine`       | Renderer, camera, materials, particles and the frame loop                           |
| `src/pets`         | Bodies, breeds, animation, behavior, personality, care, growth, social scenes       |
| `src/activities`   | One file per activity, in a folder per place, plus `menus.js`                       |
| `src/outings`      | The places themselves: scenery and what lives there                                 |
| `src/house`        | Rooms, furniture, decorating, pathfinding                                           |
| `src/crafts`       | Paw and nose print designs, and the things they go on                               |
| `src/wardrobe`     | Clothes, hats, shoes and the design studio                                          |
| `src/games`        | Puzzles and mini games, one file each                                               |
| `src/creatures`    | Wildlife and farm animals                                                           |
| `src/audio`        | Voices, music, ambience                                                             |
| `src/save`         | Saving, slots, backups, save codes                                                  |
| `src/ui`, `styles` | Panels, buttons and their looks                                                     |

## The four ideas to know

**1. Features set themselves up.** A module exports what it offers. If it has to register something, it also exports `setup()`, and `src/app/features.js` calls those in order. A new feature is a new file plus one line in that list.

**2. Features extend each other, never overwrite.** A function that others may build on is made with `extensible()`:

```js
updateCritters.extend(
  (base) =>
    function (dt) {
      base(dt);
      moveMyNewAnimal(dt);
    },
);
```

**3. Shared values live in `src/state`.** Read and write them as `session.selectedPet` or `view.zoom`. Anything only one file needs stays private to that file.

**4. Scenes are scripts.** An activity is a generator function. `yield seconds(1.5)` waits, and `yield untilStill(pet)` waits for a walk to finish. Always put things back in `finally`, because the player can interrupt at any moment.

## How to add things

### An activity

1. Create `src/activities/<place>/my-activity.js`:

   ```js
   export function* chaseBubbles(pet) {
     setStatus(pet, 'chasing bubbles');
     walkTo(pet, 1, 0.5, true);
     yield untilStill(pet);
     holdPose(pet, pet.model.cat ? 'crouch' : 'bow');
     yield seconds(1.2);
     changeNeed(pet, 'joy', 10);
     earnCoins(REWARDS.chaseBubbles.coins, 'chaseBubbles', REWARDS.chaseBubbles.cooldownSeconds);
   }
   ```

2. Add the reward to `src/config/rewards.js`.
3. Register it from a `setup()`: `Object.assign(ACTIVITIES, { chaseBubbles })`.
4. Put it on the menu in `src/activities/menus.js`: `['chaseBubbles', 'Chase bubbles']`.

`npm run test:browser` fails if a menu entry has no matching activity.

### A hat, shoes or clothes

Call `addHat`, `addShoes` or `addItem` in the matching file in `src/wardrobe`: a unique id, the name, the price, the color choices, and a function that builds the model.

### Furniture

Add an entry to the file for its room in `src/house/furniture/`. One entry holds everything: the name, price and colors, which rooms suggest it, `build` for how it looks, and `use` for what a pet does with it. `define-furniture.js` lists every field, and `furniture-kit.js` has the common steps, such as walking up to it or tapping it with a paw.

### A garden patio, a craft or a neighbor

A patio is a floor plus pieces of furniture: add an entry to `PATIOS` in `src/house/garden-patio.js`. A picture made from paw or nose prints is an entry in `DESIGNS` in `src/crafts/designs.js`, and what it goes on is in `craft-models.js` and `src/config/crafts.js`. How often friends knock, how long they stay and who lives nearby is in `src/config/play-dates.js`.

### Something that helps a pet with special needs

Add an entry to `CARE_GEAR` in `src/config/care-gear.js` and say which needs it is for. How it looks goes in
`src/pets/care/care-gear.js`, what it changes in `src/pets/care/living-with-it.js`.

### A treat

Add a line to `src/config/treats.js`.

### A breed

Add an entry to `src/pets/breeds/more-breeds.js`. Its height goes in `real-heights.js`, its weight in `src/pets/growth/life-stages.js`, and its habits in `src/pets/personality/breed-drives.js`.

### A wallpaper, floor, window view, picture, garland or hanging decoration

Add an entry to the matching list in `src/house/more-room-styles.js`. It shows up in the decorating panel by itself.

### Something on the café menu, or a café regular

Add a line to `CAFE_MENU` or `CAFE_REGULARS` in `src/config/cafe.js`.

### A book at the café

Add an entry to `CAFE_STORIES` in `src/config/cafe-stories.js`. A new picture goes in `SCENES` in `src/outings/cafe/cozy-models.js`.

### Scenery with many small parts

Put everything that never moves in one group and pass it to `mergeScenery` (`src/engine/merge-scenery.js`). It becomes a few big meshes, which is much lighter for phones.

### A zoo exhibit

Create a file in `src/outings/zoo/exhibits/` with where it stands, `build` for how it looks and `update` for how it moves, and list it in `ZOO_EXHIBITS` in `src/outings/zoo/index.js`. The line the train follows is in `railway.js`: add a bend or a hump to `BENDS`. Its animal goes in `src/creatures/zoo/`, its activity in `src/activities/zoo/`, and its passport stamp in `src/config/zoo.js`.

### Furniture that shows crafts

Give a piece `craftSpots: [[x, y, z]]` and add its key to `CRAFT_DISPLAY.surfaces` in `src/config/crafts.js`. Without
`craftSpots`, flat places on its top are found by themselves. Where each craft is lives in `src/crafts/display.js`.

### A stop at the end of an outing

Add an entry to `STOPS` in `src/outings/stops/index.js`: where it stands, what is solid, what to tap. The place grows to
fit. How it looks goes in `stop-models.js`, what a pet does there in `src/activities/stops/`, its timing in
`src/config/outing-stops.js`, and its button in `src/activities/menus.js`. The key is the same everywhere.

### A game

Write a function that starts a level, in `src/games/`. `game-canvas.js` has the canvas, the frame loop and little
pictures. Difficulty per level goes in `src/config/game-levels.js`. List it in `src/games/more-games.js`, and give it a
place there if it is a challenge on a trip. Every fifth level pays double by itself.

### A place

Add an entry to `OUTINGS` (see `src/outings/cafe/index.js` for one that is easy to follow), then its menu in `src/activities/menus.js` and its tappable things in `SPOTS_BY_PLACE`.

### Something to do at the salon or the vet clinic

The two rooms are outings with `indoors: true`, so no weather falls in them. Their layout, helpers and wording are in
`src/config/care-visits.js`, the scenery in `src/outings/care/`, and what a pet does in `src/activities/care/`. Add the
button in `src/activities/menus.js`. A haircut is `data.trim`, the share of the coat that is left.

## Words used in the code

`pet.data` is what gets saved. Its short field names, like those in `savedGame`, are part of everyone's existing saves. **Do not rename them**, or people lose their pets.

| Name              | Meaning                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `pet.data.pn`     | Personality                                                                                       |
| `pet.data.per`    | Traits, each from 0 to 1                                                                          |
| `pet.data.stg`    | Life stage: 0 baby, 1 young, 2 adult, 3 senior                                                    |
| `pet.data.tru`    | Trust, for shy pets                                                                               |
| `pet.data.tr`     | Tricks learned                                                                                    |
| `pet.data.nb`     | Age in months at the next birthday                                                                |
| `savedGame.bf/bw` | How full the food and water bowls are                                                             |
| `savedGame.sea`   | Season                                                                                            |
| `savedGame.gm`    | Puzzle levels                                                                                     |
| `pet.model`       | The built body: `H` leg height, `L` length, `Rb` body radius, `hs` head size, `cat` true for cats |
| Catalog entries   | `n` name, `d` description, `p` price, `k` kind                                                    |

## Numbers

Anything you would tune has a name, in `src/config` or next to the code that uses it. Waits, chances and angles say what they are: `seconds(1.2)`, `chance(0.3)`, `HALF_PI`.

Model and scenery files still hold many plain coordinates, because that is what a drawing is. Some behavior and animation code also has plain numbers left over from before the split. `npm run lint` counts those per folder (`tools/magic-number-budget.json`) and fails if a folder gains any, so the count only goes down. After naming some, run `node tools/check-magic-numbers.mjs --update`.

### Care needs

`pets/care/care-needs.js` decides when a pet is due a groom or picks up a small trouble, shows it on
the pet (knots, bandage, bow) and acts out the symptoms. `ui/care-notice.js` shows the notice.
Everything tunable (how often, the ailments and their treatment steps, the quiz) is in
`config/care-needs.js`; a new ailment needs an entry there and a line in `SYMPTOMS`. Time only counts
while the game is being played, one pet is ill at a time, and nothing ever gets worse.

### A pet’s own ways

`config/own-ways.js` lists the signature habits, manners with animals and favorite spots, and how
often pets start things by themselves. `pets/personality/own-ways.js` settles which belong to each pet
(from its identity, so nothing new is saved) and `pets/personality/own-ideas.js` offers them when a
pet decides what to do. Animals are whatever an outing lists in `crit` plus the garden visitor, so a
new creature only needs a name in `ANIMAL_NAMES`.
