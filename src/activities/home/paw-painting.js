/**
 * Paw painting and pile diving
 */
import * as THREE from 'three';
import { ACTIVITIES, activityProps } from './base-activities.js';
import { divePile } from './dive-pile.js';
import { makePawPainting } from './make-paw-painting.js';
import { randomBetween } from '../../core/helpers.js';
import { TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { scene } from '../../engine/renderer.js';
import { group, roundedBox, sphere } from '../../engine/shapes.js';
import { savedGame } from '../../save/game-save.js';
import { props } from '../../state/props.js';
import { season } from '../../state/season.js';
import { session } from '../../state/session.js';

export const isSnowPile = () => season.isWinter && session.outingKey !== 'beach';
export let snowPile;
export let leafPileModel;
export let artCanvas;
export let artTexture;

export function drawArt(L) {
  const c = artCanvas.getContext('2d');
  c.fillStyle = '#fffaf0';
  c.fillRect(0, 0, 192, 234);
  for (const [x, y, r, k] of L) {
    c.save();
    c.translate(x * 192, y * 234);
    c.rotate(r);
    c.fillStyle = /^#[0-9a-f]{6}$/i.test(k) ? k : '#d9534f';
    c.beginPath();
    c.ellipse(0, 5, 10, 8, 0, 0, 7);
    c.fill();
    for (const [a, b] of [
      [-11, -4],
      [-4.5, -10],
      [4.5, -10],
      [11, -4],
    ]) {
      c.beginPath();
      c.ellipse(a, b, 3.8, 4.8, 0, 0, 7);
      c.fill();
    }
    c.restore();
  }
  artTexture.needsUpdate = true;
}

export function createArtProps() {
  artCanvas = document.createElement('canvas');
  artCanvas.width = 192;
  artCanvas.height = 234;
  artTexture = new THREE.CanvasTexture(artCanvas);
  artTexture.colorSpace = THREE.SRGBColorSpace;
  props.easel = group(
    roundedBox(1.75, 0.02, 2.05, 0.008, matte('#c98d58')),
    new THREE.Mesh(
      new THREE.PlaneGeometry(1.64, 1.94),
      matte('#fff', {
        map: artTexture,
      }),
    ),
  );
  props.easel.children[1].rotation.x = -Math.PI / 2;
  props.easel.children[1].position.y = 0.014;
  props.easel.children[1].receiveShadow = true;
  props.easel.position.set(0, 0.026, 0.75);
  props.easel.scale.z = 0.82;
  props.easel.visible = false;
  scene.add(props.easel);
  const mkP = (WINTER) => {
    const pile = new THREE.Group();
    const cs = WINTER ? ['#ffffff', '#eef5fc', '#e0ebf7'] : ['#e58b3c', '#f2b134', '#c9552f', '#8fae4a'];
    for (let i = 0; i < 46; i++) {
      const a = randomBetween(TAU);
      const r = Math.sqrt(Math.random()) * 0.62;
      const o = sphere(
        WINTER ? randomBetween(0.2, 0.12) : randomBetween(0.13, 0.08),
        matte(cs[i % cs.length]),
        Math.cos(a) * r,
        (0.62 - r) * randomBetween(0.62, 0.35),
        Math.sin(a) * r * 0.8,
        1,
        WINTER ? 0.85 : 0.3,
        1,
        9,
      );
      o.rotation.set(randomBetween(1), randomBetween(6), randomBetween(1));
      o.castShadow = true;
      pile.add(o);
    }
    pile.position.set(1.3, 0, 0.6);
    pile.visible = false;
    scene.add(pile);
    return pile;
  };
  snowPile = mkP(true);
  leafPileModel = mkP(false);
  props.leafPile = leafPileModel;
  props.laserDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.075, 20),
    new THREE.MeshBasicMaterial({
      color: '#ff4a3d',
    }),
  );
  props.laserDot.add(
    new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 24),
      new THREE.MeshBasicMaterial({
        color: '#ff7a5c',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    ),
  );
  props.laserDot.rotation.x = -Math.PI / 2;
  props.laserDot.visible = false;
  scene.add(props.laserDot);
  if (savedGame.art.length) {
    hangPainting();
  }
}

export function hangPainting() {
  drawArt(savedGame.art);
  activityProps.pic.material.map = artTexture;
  activityProps.pic.material.needsUpdate = true;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  Object.assign(ACTIVITIES, {
    paint: makePawPainting,
    pile: divePile,
  });
}
