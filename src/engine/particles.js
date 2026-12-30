/**
 * Particles
 */
import * as THREE from 'three';
import { randomBetween, vec3 } from '../core/helpers.js';
import { canvasTexture, scene } from './renderer.js';

export const particleMaterials = {};
export const particles = [];

export function emitParticles(k, p, n = 1, o = {}) {
  for (let i = 0; i < n; i++) {
    if (particles.length > 130) {
      const x = particles.shift();
      x.s.parent.remove(x.s);
    }
    const s = new THREE.Sprite(particleMaterials[k].clone());
    s.position
      .copy(p)
      .add(vec3(randomBetween(0.2, -0.2) * (o.sp || 1), randomBetween(0.15), randomBetween(0.2, -0.05)));
    const z = (o.z || 0.17) * randomBetween(1.2, 0.8);
    s.scale.setScalar(z);
    scene.add(s);
    particles.push({
      s,
      z,
      t: 0,
      l: randomBetween(1.4, 0.9),
      v: vec3(randomBetween(0.25, -0.25), o.vy ?? randomBetween(0.6, 0.35), randomBetween(0.1, -0.05)),
      g: o.g || 0,
    });
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  {
    const S = (k, f) =>
      (particleMaterials[k] = new THREE.SpriteMaterial({
        map: canvasTexture(64, 64, (c) => {
          c.translate(32, 32);
          f(c);
        }),
        depthWrite: false,
        transparent: true,
      }));
    const ht = (c, k) => {
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(0, 22);
      c.bezierCurveTo(-36, -4, -20, -30, 0, -11);
      c.bezierCurveTo(20, -30, 36, -4, 0, 22);
      c.fill();
    };
    S('heart', (c) => {
      ht(c, '#f2557d');
      c.fillStyle = '#ffffffb0';
      c.beginPath();
      c.ellipse(-10, -8, 4, 6, 0.6, 0, 7);
      c.fill();
    });
    S('star', (c) => {
      c.fillStyle = '#ffd34d';
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 8 : 27;
        const a = i * 0.785;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.fill();
    });
    for (const [k, q] of [
      ['snow', '#ffffff'],
      ['dirtW', '#dbe7f3'],
      ['dirtB', '#8a5a36'],
      ['leafG', '#8fc46a'],
      ['leafA', '#e08a3c'],
      ['petal', '#f9b3cb'],
    ]) {
      S(k, (c) => {
        c.fillStyle = q;
        c.beginPath();
        c.arc(0, 0, 20, 0, 7);
        c.fill();
      });
    }
    ['#e0564c', '#f6c544', '#5fa9d8', '#7fbf5a', '#f27a9b'].forEach((q, i) =>
      S('conf' + i, (c) => {
        c.fillStyle = q;
        c.rotate(0.5 + i);
        c.fillRect(-15, -9, 30, 18);
      }),
    );
    S('smoke', (c) => {
      c.fillStyle = '#d9d4cc99';
      c.beginPath();
      c.arc(0, 0, 20, 0, 7);
      c.fill();
    });
    S('drop', (c) => {
      c.fillStyle = '#8fd3f2';
      c.beginPath();
      c.moveTo(0, -24);
      c.quadraticCurveTo(20, 4, 0, 20);
      c.quadraticCurveTo(-20, 4, 0, -24);
      c.fill();
    });
    S('bub', (c) => {
      c.fillStyle = '#ffffff55';
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 22, 0, 7);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(-8, -8, 5, 0, 7);
      c.fill();
    });
    const T = (k, t, col) =>
      S(k, (c) => {
        c.font = '800 44px "M PLUS Rounded 1c",sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 8;
        c.strokeStyle = '#fff';
        c.strokeText(t, 0, 2);
        c.fillStyle = col;
        c.fillText(t, 0, 2);
      });
    T('z', 'z', '#5a7fc4');
    T('q', '?', '#e08a2c');
    T('note', '♪', '#4a9fb8');
  }
  particleMaterials.dirt = particleMaterials.dirtB;
  particleMaterials.leaf = particleMaterials.leafG;
}
