/**
 * Things have weight: cushions give, tables wobble, and new furniture gets a proper inspection
 */
import { sound } from '../audio/sound-effects.js';
import { clamp, ease, lerp, vec3 } from '../core/helpers.js';
import { seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { completeGoal } from '../game/daily-goals.js';
import { say } from '../game/session.js';
import { updateHome } from './room-builder.js';
import { drawTelevision, isSoftSurface, pokeItem, renderMirror, worldPoint } from './smart-furniture.js';
import { currentPlaceKey, petsHere } from './travel.js';
import { FURNITURE_USES, angleTo, approach, climbOn, useItem } from '../pets/behavior/furniture-use.js';
import { weightOf } from '../pets/growth/life-stages.js';
import { hasPersonality } from '../pets/personality/personas.js';
import { holdPose, localPoint, untilStill, walkTo } from '../scripting/script-runner.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { roomState } from '../state/room-state.js';
import { session } from '../state/session.js';

export const inspectNewItem = {
  brave: 'marches straight up to the {t}. Nothing to fear here.',
  fearful: 'is not sure about the {t}. One careful sniff…',
  proud: 'inspects the {t}. It will do.',
  mischief: 'is already planning something with the {t}.',
  curious: 'has so many questions about the {t}.',
  foodie: 'checks if the {t} is food. It isn’t.',
  playful: 'thinks the {t} might be a toy!',
};

/** Runs once at start-up, in the order listed in app/features.js. */
function extendUpdateHome(base) {
  return function (dt) {
    base(dt);
    if (session.place === 'yard') {
      return;
    }
    for (const it of roomState.items) {
      const u = it.o.userData;
      if (it.sq) {
        it.sv = (it.sv || 0) + dt;
        const a = it.sq * Math.exp(-it.sv * 3.4);
        it.o.scale.y = 1 - Math.cos(it.sv * 15) * a * 0.07 - (it.sv < 0.05 ? 0 : 0.0);
        if (a < 0.015) {
          it.sq = 0;
          it.o.scale.y = 1;
        }
      }
      if (it.wob && !u.sway) {
        it.wt = (it.wt || 0) + dt;
        const a = it.wob * Math.exp(-it.wt * 3.2);
        it.o.rotation.z = Math.sin(it.wt * 17) * a * 0.035;
        if (a < 0.02) {
          it.wob = 0;
          it.o.rotation.z = 0;
        }
      }
      if (u.glass) {
        const who = it.busy && it.busy.script && it.busy.loc === currentPlaceKey();
        const U = u.glass.material.uniforms;
        U.on.value = lerp(U.on.value, who || it.lookT > clock.now ? 1 : 0, ease(5, dt));
        if (U.on.value > 0.02 && !graphics.isContextLost && session.mode === 'play') {
          it.odd = !it.odd;
          if (graphics.qualityReduction < 2 || it.odd) {
            if (!renderMirror(u.glass)) {
              U.on.value = 0;
            }
          }
        }
      }
      if (u.tv) {
        const on = u.tv.on > clock.now;
        if (on || u.tv.was) {
          u.tv.f = (u.tv.f || 0) + dt;
          if (u.tv.f > 0.05 || !on) {
            u.tv.f = 0;
            drawTelevision(u.tv, clock.now, on);
          }
        }
        u.tv.was = on;
      }
      if (u.fan && u.bub > clock.now) {
        u.fan.rotation.z += dt * 5;
      }
      if (u.sig) {
        u.sig.material.emissiveIntensity =
          u.sg > clock.now ? 0.25 + 1.1 * Math.max(0, Math.sin((u.sg - clock.now) * 7.8)) : 0.25;
      }
      if (u.hang) {
        const who = petsHere().find((pet) => pet.hangI === it && pet.free && !pet.leapArc);
        const a = (u.ha = lerp(u.ha || 0, who ? 1 : 0, ease(1.6, dt)));
        const s = Math.sin(clock.now * 1.7) * 0.11 * a + Math.sin(clock.now * 2.9) * 0.03 * a;
        u.hang.rotation.x = s;
        if (who) {
          const q = localPoint(it.o, 0, -s * 0.38);
          who.pos.x = q[0];
          who.pos.z = q[1];
          who.pos.y = 0.44 + (1 - Math.cos(s)) * 0.35;
          who.sway = 0;
        }
      }
    }
  };
}

export function setup() {
  {
    climbOn.extend(
      (base) =>
        function* (pet, it, sx, sz, h) {
          yield* base(pet, it, sx, sz, h);
          const w = clamp(weightOf(pet.data.breed) / 22, 0.35, 1.5) * pet.root.scale.x;
          if (isSoftSurface(it.k)) {
            it.sq = w;
            it.sv = 0;
            sound.tone(120, 70, 0.14, 'triangle', 0.12 * w);
          } else {
            pokeItem(it, 0.5 * w);
          }
          if (it.F.h && ['bed', 'bigbed', 'cushion', 'laundry'].includes(it.k) && h > 0.05) {
            emitParticles('star', vec3(pet.pos.x, h + 0.05, pet.pos.z), 1, {
              z: 0.05,
            });
          }
        },
    );
    useItem.extend(
      (base) =>
        function (pet, it, auto, seat, gen) {
          const kn = pet && (pet.data.kn = pet.data.kn || {});
          const nw = pet && !pet.isVisitor && it && it.F.use && !kn[it.k] && pet.data.kn && !it.F.one;
          const old = ['sofa', 'bed', 'chair', 'tower', 'perch', 'plant', 'cushion', 'litter'].includes(
            it && it.k,
          );
          if (!nw || old) {
            if (kn && it) {
              kn[it.k] = 1;
            }
            return base(pet, it, auto, seat, gen);
          }
          kn[it.k] = 1;
          const go = gen || ((a, b) => FURNITURE_USES[b.F.use](a, b, null, seat || 0));
          completeGoal('meet');
          base(pet, it, auto, seat, function* (a, b) {
            const q = approach(b);
            walkTo(a, q[0], q[1], false, 'sniff');
            yield untilStill(a);
            const y = angleTo(a, b.o.position);
            const fr = hasPersonality(a, 'fearful') || a.data.per.bold < 0.25;
            if (a === session.selectedPet && a.loc === currentPlaceKey()) {
              say(
                a.data.name +
                  ' ' +
                  (inspectNewItem[a.data.pn] || 'has never seen a {t} before. Sniffing first.').replace(
                    '{t}',
                    b.F.n.toLowerCase(),
                  ),
              );
            }
            if (fr) {
              holdPose(a, 'crouch', y, worldPoint(b, 0.3));
              a.fear = Math.max(a.fear || 0, 0.5);
              yield seconds(1.1);
            }
            holdPose(a, 'sniff', y);
            yield seconds(1.1);
            if (!b.F.sp) {
              holdPose(a, 'five', y);
              yield seconds(0.5);
              pokeItem(b, 0.5);
              if (fr) {
                a.hop(0.1);
                yield seconds(0.5);
              }
            } else {
              holdPose(a, 'snoop', y, worldPoint(b, 0.4));
              yield seconds(0.6);
            }
            a.headTiltTimer = 0.8;
            a.headTiltAngle = 0.3;
            yield seconds(0.6);
            yield* go(a, b);
          });
        },
    );
  }
  /* everything that moves by itself */
  updateHome.extend(extendUpdateHome);
}
