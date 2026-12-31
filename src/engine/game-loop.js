/**
 * Frame
 */
import { activityProps } from '../activities/home/base-activities.js';
import { updateBubbles } from '../activities/home/bubbles.js';
import { updateMusic } from '../audio/music.js';
import { LOWEST_NEED, NEED_DECAY_PER_MINUTE, RUNNING_SPEED } from '../config/needs.js';
import { AUTOSAVE_SECONDS } from '../config/saving.js';
import { extensible } from '../core/extensible.js';
import { clamp, ease, lerp, pick, randomBetween, smoothstep, vec3 } from '../core/helpers.js';
import { TAU, chance } from '../core/units.js';
import { animateCritter } from '../creatures/small-wildlife.js';
import { updateVisitor, visitor } from '../creatures/visitors.js';
import { updateCamera } from './camera.js';
import { emitParticles, particles } from './particles.js';
import { PREFERS_REDUCED_MOTION, camera3d, canvas, scene, snowMaterials } from './renderer.js';
import { watchGL } from './webgl-recovery.js';
import { isNear, pets, pointerNdc, raycaster } from '../game/session.js';
import { updateSign } from '../games/brain-teasers.js';
import { drawSelectionRing, furnThumb, updateDecorPanel } from '../house/decorating.js';
import { blocked, navGrid, walkableBounds } from '../house/pathfinding.js';
import { updateHome } from '../house/room-builder.js';
import { currentPlaceKey } from '../house/travel.js';
import { updateCameraDrift } from '../input/camera-controls.js';
import { pickPet, wandTarget } from '../input/pointer-input.js';
import { updateTapMarks } from '../input/tap-targets.js';
import { OUTINGS, updateCritters } from '../outings/destinations.js';
import { updateBasicNeeds } from '../pets/behavior/basic-needs.js';
import { updateGlance } from '../pets/behavior/decisions.js';
import { toyStep } from '../pets/behavior/furniture-use.js';
import { updateSelfDirected } from '../pets/behavior/natural-choices.js';
import { updateAwayPet } from '../pets/behavior/other-rooms.js';
import { dyedBodies, geometryCache } from '../pets/body/body-builder.js';
import { scrub } from '../pets/care/bath.js';
import { stroke } from '../pets/care/petting.js';
import { pottyStep } from '../pets/care/potty.js';
import { updateAging } from '../pets/growth/aging.js';
import { updateDueBirthdays } from '../pets/growth/birthdays.js';
import { paintPet } from '../pets/lookalike/paintbrush.js';
import { updateBall } from '../pets/movement/ball-play.js';
import { liveWithIt } from '../pets/care/living-with-it.js';
import { isSqueezing, keepDistance } from '../pets/movement/personal-space.js';
import { needDrain, updateMoods } from '../pets/personality/personas.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { pushToCloud } from '../save/save-sync.js';
import { runScripts } from '../scripting/script-runner.js';
import { updateSeason } from '../seasons/seasons.js';
import { adoption } from '../state/adoption.js';
import { clock } from '../state/clock.js';
import { decorator } from '../state/decorator.js';
import { graphics } from '../state/graphics.js';
import { lookalike } from '../state/lookalike.js';
import { pointer } from '../state/pointer.js';
import { props } from '../state/props.js';
import { puzzle } from '../state/puzzle.js';
import { roomState } from '../state/room-state.js';
import { saveState } from '../state/save-state.js';
import { scenery } from '../state/scenery.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { renderNextThumbnail } from '../ui/closet.js';
import { updateHud } from '../ui/hud.js';
import { tabState } from '../ui/pet-card.js';

export function resizeView() {
  view.width = innerWidth;
  view.height = innerHeight;
  view.width = Math.max(2, view.width);
  view.height = Math.max(2, view.height);
  graphics.renderer.setPixelRatio(
    Math.min(
      devicePixelRatio || 1,
      graphics.qualityReduction ? 1.3 - graphics.qualityReduction * 0.2 : view.width < 700 ? 2 : 1.6,
      Math.max(0.6, Math.sqrt((graphics.qualityReduction ? 1.8e6 : 3.2e6) / (view.width * view.height))),
    ),
  );
  graphics.renderer.setSize(view.width, view.height, false);
  camera3d.aspect = view.width / view.height;
}

export let tsT = 0;

export function stepGame(dt) {
  clock.now += dt;
  clock.frameSeconds = dt;
  updateWorld(dt);
  growNewFurniture(dt);
  updatePets(dt);
  updatePreviewPets(dt);
  updatePointerActions(dt);
  updateHeldProps(dt);
  updateParticles(dt);
  autosave(dt);
  updateDecorPanel();
  if (decorator.selected && session.mode === 'decor') {
    drawSelectionRing();
  }
  updateMusic(dt);
}
/* slower devices get a lighter coat and a softer picture */

export /* slower devices get a lighter coat and a softer picture */
let slowFrameAverage = 0;

export const reduceQuality = extensible(function (n) {
  graphics.qualityReduction = Math.max(graphics.qualityReduction, n);
  const c = graphics.qualityReduction === 1 ? 7 : 5;
  for (const M of [...Object.values(geometryCache), ...Object.values(dyedBodies)]) {
    if (M.sg.instanceCount > c) {
      M.sg.instanceCount = c;
    }
  }
  resizeView();
});

export function watchFrameRate(dt) {
  slowFrameAverage = lerp(slowFrameAverage, dt > 0.03 ? 1 : 0, 0.02);
  if (slowFrameAverage > 0.7 && graphics.qualityReduction < 2) {
    slowFrameAverage = 0;
    reduceQuality(graphics.qualityReduction + 1);
  }
}
/* the graphics chip can drop the picture at any time. Keep the game going, and bring the picture back */

export let lastFrameTime = 0;

export function frameLoop(t) {
  requestAnimationFrame(frameLoop);
  const dt = clamp((t - lastFrameTime) / 1000 || 0.016, 0.001, 0.05);
  lastFrameTime = t;
  if (document.hidden) {
    return;
  }
  watchFrameRate(dt);
  stepGame(dt);
  updateCamera(dt);
  if (graphics.isContextLost) {
    return;
  }
  if (session.mode === 'closet') {
    renderNextThumbnail();
  }
  if (session.mode === 'decor') {
    furnThumb();
  }
  graphics.renderer.render(scene, camera3d);
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  watchGL(canvas);
}
/** Everything that ticks on its own: scripts, weather, wildlife, moods, birthdays. */
export function updateWorld(dt) {
  if (session.mode === 'play') {
    runScripts(dt);
  }
  updateBubbles(dt);
  toyStep(dt);
  updateCritters(dt);
  updateSeason(dt);
  updateMoods(dt);
  pottyStep(dt);
  updateTapMarks(dt);
  updateCameraDrift(dt);
  updateSelfDirected(dt);
  updateVisitor(dt);
  if (session.place === 'yard') {
    for (const c of OUTINGS[session.outingKey].crit || []) {
      animateCritter(c.o, dt);
    }
    if (visitor.on) {
      animateCritter(visitor.o, dt);
    }
    if (puzzle.state && puzzle.state.D) {
      for (const d of puzzle.state.D) {
        animateCritter(d.o, dt);
      }
    }
  }
  updateSign(dt);
  updateDueBirthdays(dt);
  updateHome(dt);
  updateAging(dt);
  if ((tsT -= dt) < 0) {
    tsT = 0.5;
    tabState();
  }
}

export function growNewFurniture(dt) {
  for (const it of roomState.items) {
    if (it.grow) {
      it.grow -= dt * 3.5;
      const k = clamp(1 - it.grow, 0, 1);
      it.o.scale.setScalar(k < 1 ? k * (1 + 0.5 * (1 - k)) : 1);
      if (k >= 1) {
        it.grow = 0;
      }
    }
  }
}

/** Needs fall slowly, faster for some personalities, and never below a safe floor. */
function drainNeeds(pet, dt) {
  const minutes = dt / 60;
  for (const [need, rate] of Object.entries(NEED_DECAY_PER_MINUTE)) {
    const perMinute = need === 'energy' ? (pet.v > RUNNING_SPEED ? rate.running : rate.resting) : rate;
    pet.data[need] = Math.max(LOWEST_NEED, pet.data[need] - perMinute * minutes * needDrain(pet, need));
  }
}

export function updatePets(dt) {
  for (const pet of pets) {
    drainNeeds(pet, dt);
    if (pet.ovr) {
      pet.ovr = Math.max(pet.ovr < 0 ? pet.ovr + dt * 0.3 : 0, pet.ovr - dt * 0.35);
    }
    const vis =
      session.mode === 'closet'
        ? pet === session.selectedPet
        : session.mode === 'play' && pet.loc === currentPlaceKey() && !pet.hid;
    pet.root.visible = vis;
    if (pet.leaving && clock.now > pet.lvT) {
      pet.loc = pet.leaving;
      pet.leaving = null;
      pet.free = false;
      pet.set('idle');
      pet.lab = '';
      pet.aw = randomBetween(20, 8);
      tabState();
      continue;
    }
    if (!vis && !pet.hid) {
      if (session.mode === 'play') {
        updateAwayPet(pet, dt);
      }
      continue;
    }
    if (session.mode === 'play') {
      updateGlance(pet, dt);
      if (!pet.script) {
        pet.forcedSpeed = 0;
      }
      updateBasicNeeds(pet);
      liveWithIt(pet, dt);
    }
    const ox0 = pet.pos.x;
    const oz0 = pet.pos.z;
    if (pet.onEat) {
      pet.onEat(dt);
    }
    if (pet.activity === 'trick' && pet.t <= 0) {
      pet.set('idle', {
        pose: 'sit',
        t: 4,
      });
      pet.petted = clock.now + 3;
    }
    if (pet.activity === 'sleep') {
      if (pet.t <= 0) {
        pet.set('idle', {
          t: 2,
        });
      } else if (chance(dt * 0.8)) {
        emitParticles('z', pet.headPos().add(vec3(0.1, 0.15, 0)), 1, {
          z: 0.2,
        });
      }
    }
    if (!(pet.petted > clock.now) && pet.activity !== 'trick') {
      pet.headTiltTimer = (pet.headTiltTimer || 0) - dt;
      pet.tilt = lerp(pet.tilt || 0, pet.headTiltTimer > 0 ? pet.headTiltAngle : 0, ease(5, dt));
    }
    if (pet.spinT > 0) {
      pet.spinT -= dt / 1.1;
      pet.spin = smoothstep(0, 1, 1 - Math.max(0, pet.spinT)) * TAU;
      pet.ph += dt * 12;
      pet.shuf = 1;
      if (pet.spinT <= 0) {
        pet.spin = 0;
      }
    }
    if (pet.shake > 0) {
      pet.shake -= dt;
      pet.shiverTarget = 0.16;
      if (chance(0.5)) {
        emitParticles(
          'drop',
          pet.headPos().add(vec3(randomBetween(0.3, -0.3), -0.2, randomBetween(0, -0.4))),
          1,
          {
            z: 0.09,
            g: 4,
            sp: 2,
          },
        );
      }
    } else if (pet.shake2 > 0) {
      pet.shake2 -= dt;
      pet.shiverTarget = pet.fear > 0.3 ? 0.03 : 0.12;
    } else {
      pet.shiverTarget = 0;
    }
    pet.shiverAmount = lerp(pet.shiverAmount || 0, pet.shiverTarget, ease(pet.shiverTarget ? 16 : 9, dt));
    pet.sway = pet.shiverAmount > 0.002 ? Math.sin(clock.now * 44) * pet.shiverAmount : 0;
    pet.update(dt, clock.now);
    if (
      pet.free &&
      !pet.leapArc &&
      pet.activity !== 'bath' &&
      pet.pos.y < 0.02 &&
      pet.v > 0.15 &&
      !props.tub.visible
    ) {
      keepDistance(pet, dt);
    }
    if (pet.activity !== 'bath' && pet.activity !== 'show' && !pet.free && !pet.leapArc) {
      keepDistance(pet, dt);
      const b = walkableBounds();
      const cs = dt * 2.6;
      pet.pos.x += clamp(clamp(pet.pos.x, b.x0, b.x1) - pet.pos.x, -cs, cs);
      pet.pos.z += clamp(clamp(pet.pos.z, b.z0, b.z1) - pet.pos.z, -cs, cs);
      if (
        session.mode === 'play' &&
        navGrid &&
        !(pet.nudgeTime > 0) &&
        !isSqueezing(pet) &&
        blocked(pet.pos.x, pet.pos.z) &&
        !blocked(ox0, oz0)
      ) {
        if (!blocked(pet.pos.x, oz0)) {
          pet.pos.z = oz0;
        } else if (!blocked(ox0, pet.pos.z)) {
          pet.pos.x = ox0;
        } else {
          pet.pos.x = ox0;
          pet.pos.z = oz0;
        }
      }
      if (
        activityProps.box.visible &&
        isNear(pet, activityProps.box.position.x, activityProps.box.position.z, 0.95) &&
        !pet.script
      ) {
        const o = activityProps.box.position;
        const d = Math.hypot(pet.pos.x - o.x, pet.pos.z - o.z) || 0.1;
        pet.pos.x += ((pet.pos.x - o.x) / d) * dt * 2;
        pet.pos.z += ((pet.pos.z - o.z) / d) * dt * 2;
      }
      if (props.tub.visible && isNear(pet, 0, 0.9, 1.15)) {
        const d = Math.hypot(pet.pos.x, pet.pos.z - 0.9) || 0.1;
        pet.pos.x += (pet.pos.x / d) * dt * 2;
        pet.pos.z += ((pet.pos.z - 0.9) / d) * dt * 2;
      }
    }
    /* if something slid them sideways, they turn to walk that way instead of skating */
    if (
      session.mode === 'play' &&
      !pet.free &&
      !pet.leapArc &&
      pet.v > 0.2 &&
      (pet.activity === 'walk' || pet.forcedSpeed) &&
      dt > 0
    ) {
      const mx = (pet.pos.x - ox0) / dt;
      const mz = (pet.pos.z - oz0) / dt;
      const sp1 = Math.hypot(mx, mz);
      if (sp1 > 0.15 && sp1 < 4) {
        const e = Math.atan2(mx, mz) - pet.yaw;
        const d = Math.atan2(Math.sin(e), Math.cos(e));
        if (Math.abs(d) > 0.3 && Math.abs(d) < 2) {
          pet.yaw += clamp(d, -3.4 * dt, 3.4 * dt);
        }
      }
      if (sp1 < pet.v * 0.6) {
        pet.v = lerp(pet.v, sp1 + 0.1, ease(8, dt));
      }
    }
  }
}
/** The pet on the adoption desk or in the closet mirror. */
export function updatePreviewPets(dt) {
  if (lookalike.brush) {
    const pet = paintPet();
    if (pet) {
      pet.pose = 'stand';
      pet.t = 9;
      pet.wantYaw = lookalike.brushYaw;
      pet.look = null;
      pet.delight = 0;
      pet.blink = 2;
    }
  }
  if (adoption.previewPet && lookalike.brush) {
    adoption.previewPet.update(dt, clock.now);
  } else if (adoption.previewPet) {
    adoption.previewPet.t -= 0;
    if (!PREFERS_REDUCED_MOTION) {
      adoption.previewPet.wantYaw =
        0.35 + Math.sin(clock.now * 0.5) * 0.55 + clamp(view.orbit, -0.75, 0.75) * 2;
    }
    adoption.previewPet.look = camera3d.position;
    if (adoption.previewPet.t <= 0) {
      adoption.previewPet.pose = pick(['stand', 'sit', 'stand', 'sit', 'shake']);
      adoption.previewPet.t = 3;
      adoption.previewPet.delight = chance(0.4) ? 0.9 : 0;
    }
    adoption.previewPet.update(dt, clock.now);
  }
  if (session.closetPet && session.closetPet.t <= 0 && !lookalike.brush) {
    session.closetPet.t = randomBetween(6, 3);
    session.closetPet.pose = chance(0.3) ? 'sit' : 'stand';
  }
}
/** Stroking and scrubbing while the pointer is held down. */
export function updatePointerActions(dt) {
  if (pointer.isDown && session.mode === 'play') {
    raycaster.setFromCamera(pointerNdc, camera3d);
    const h = pickPet();
    if (h && !pointer.draggedPet) {
      if (session.tool === 'pet') {
        stroke(h.pet, h, dt, pointer.strokeSpeed);
      } else if (pointer.strokeSpeed > 0.05 || session.tool === 'rinse') {
        scrub(h.pet, h, dt);
      }
    }
    pointer.strokeSpeed *= Math.exp(-dt * 7);
  } else {
    pointer.strokeSpeed = 0;
  }
}

export function updateHeldProps(dt) {
  if (session.tool === 'wand' && session.mode === 'play') {
    props.wand.position.lerp(wandTarget, ease(9, dt));
    props.wand.rotation.z = Math.sin(clock.now * 5) * 0.12;
  }
  updateBall(dt);
  scenery.doorOpen = lerp(scenery.doorOpen, session.mode === 'closet' ? 1 : 0, ease(3.5, dt));
  scenery.doorLeft.rotation.y = -scenery.doorOpen * 1.95;
  scenery.doorRight.rotation.y = scenery.doorOpen * 1.95;
  for (const [f, t, v] of snowMaterials) {
    f.position.y -= v * dt;
    if (f.position.y < (t > 1 ? 0 : -0.82)) {
      f.position.y = t;
    }
  }
}

export function updateParticles(dt) {
  for (let i = particles.length; i--;) {
    const q = particles[i];
    q.t += dt;
    q.v.y -= q.g * dt;
    q.s.position.addScaledVector(q.v, dt);
    const k = q.t / q.l;
    q.s.scale.setScalar(q.z * Math.min(1, q.t * 8) * (1 - k * 0.3));
    q.s.material.opacity = clamp((1 - k) * 2.5, 0, 1);
    if (k >= 1) {
      scene.remove(q.s);
      q.s.material.dispose();
      particles.splice(i, 1);
    }
  }
}

export function autosave(dt) {
  saveState.saveTimer -= dt;
  if (saveState.saveTimer < 0) {
    saveState.saveTimer = AUTOSAVE_SECONDS;
    updateHud();
    if (savedGame.pets.length) {
      const t = saveState.isTouched;
      saveGame();
      saveState.isTouched = t;
      pushToCloud();
    }
  }
}
