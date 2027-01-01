/** Everything in the vet clinic. */
import * as THREE from 'three';
import { VET, XRAY_PARTS } from '../../config/care-visits.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture, placeAt } from '../../engine/renderer.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { nameSign, petTable, pottedPlant, tiledFloor, walls, window3 } from './room-models.js';

const TEAL = '#5f9ea0';
const CREAM = '#fff6e6';
const SCREEN = { width: 1.7, height: 1.15, y: 1.35 };

function desk() {
  return group(
    roundedBox(2, 0.82, 0.6, 0.06, wood('#c98d58'), 0, 0.41, 0),
    roundedBox(2.15, 0.08, 0.75, 0.03, matte(CREAM), 0, 0.86, 0),
    roundedBox(0.5, 0.34, 0.04, 0.01, matte('#3d4654'), -0.5, 1.12, -0.1),
    cylinder(0.14, 0.14, 0.2, matte('#e8f4f8', { transparent: true, opacity: 0.6 }), 0.6, 1.0, 0.05),
    sphere(0.06, matte('#c98a4a'), 0.6, 0.98, 0.05),
    sphere(0.06, matte('#a8683b'), 0.65, 1.05, 0.06),
  );
}

function weighScale() {
  return group(
    roundedBox(1.5, 0.07, 1, 0.03, matte('#c9d2d9'), 0, VET.scale.top - 0.05, 0),
    roundedBox(1.36, 0.03, 0.86, 0.01, fabric('#6f8f9a'), 0, VET.scale.top - 0.015, 0),
    cylinder(0.03, 0.03, 0.9, matte('#8f9aa6'), 0, 0.45, -0.62, 8),
    roundedBox(0.44, 0.26, 0.08, 0.02, matte('#3d4654'), 0, 0.98, -0.62),
    roundedBox(0.34, 0.15, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: '#a6e88f' }), 0, 0.98, -0.57),
  );
}

/** The X-ray picture. `lit` is the name of the part that glows, if any. */
export function drawXray(context, lit) {
  context.fillStyle = '#0f2436';
  context.fillRect(0, 0, 340, 230);
  context.strokeStyle = context.fillStyle = '#cfeaf5';
  context.lineCap = 'round';
  context.lineWidth = 9;
  const line = (points) => {
    context.beginPath();
    points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.stroke();
  };
  const oval = (x, y, rx, ry) => {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, 7);
    context.fill();
  };
  line([
    [40, 62],
    [58, 92],
    [92, 106],
  ]);
  line([
    [92, 106],
    [200, 100],
    [252, 84],
  ]);
  for (let i = 0; i < 6; i++)
    line([
      [130 + i * 17, 106],
      [122 + i * 17, 152],
    ]);
  for (const x of [100, 118, 222, 244])
    line([
      [x, 110],
      [x + 6, 150],
      [x, 198],
    ]);
  for (const x of [106, 124, 228, 250]) oval(x, 201, 11, 7);
  oval(278, 72, 32, 26);
  oval(308, 84, 16, 11);
  line([
    [262, 52],
    [254, 22],
    [278, 46],
  ]);
  context.fillStyle = '#0f2436';
  oval(288, 66, 7, 7);
  const part = XRAY_PARTS.find(({ name }) => name === lit);
  if (!part) return;
  context.strokeStyle = '#ffd95a';
  context.lineWidth = 6;
  context.beginPath();
  context.arc(part.at[0] * 340, part.at[1] * 230, 38, 0, 7);
  context.stroke();
}

function xrayPicture(lit) {
  return canvasTexture(340, 230, (context) => drawXray(context, lit));
}

function xrayScreen() {
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN.width, SCREEN.height),
    new THREE.MeshBasicMaterial({ map: xrayPicture() }),
  );
  screen.position.set(0, SCREEN.y, 0.06);
  const stand = matte('#8f9aa6');
  const g = group(
    roundedBox(SCREEN.width + 0.14, SCREEN.height + 0.14, 0.09, 0.03, matte('#e8eef2'), 0, SCREEN.y, 0),
    screen,
    cylinder(0.05, 0.05, 0.8, stand, 0, 0.4, 0, 10),
    roundedBox(0.9, 0.06, 0.4, 0.02, stand, 0, 0.04, 0),
  );
  g.userData.screen = screen;
  return g;
}

/** Puts a ring round one part of the picture, or takes it away. */
export function lightUp(screen, name) {
  screen.material.map.dispose();
  screen.material.map = xrayPicture(name);
}

function fishTank() {
  const g = group(
    roundedBox(1.2, 0.5, 0.6, 0.03, wood('#a8683b'), 0, 0.25, 0),
    roundedBox(1.1, 0.06, 0.5, 0.02, fabric('#d9c49a'), 0, 0.53, 0),
    roundedBox(1.12, 0.6, 0.5, 0.03, matte('#8fd0ea', { transparent: true, opacity: 0.35 }), 0, 0.82, 0),
  );
  const fish = ['#f08a3c', '#f6c544', '#e8735f'].map((c, i) => {
    const one = group(
      sphere(0.07, matte(c), 0, 0, 0, 1.4, 0.9, 0.6, 10),
      sphere(0.04, matte(c), -0.11, 0, 0, 0.6, 1.4, 0.3, 8),
    );
    one.position.set(0, 0.68 + i * 0.14, 0);
    g.add(one);
    return one;
  });
  g.userData.fish = fish;
  return g;
}

function bench() {
  return group(
    roundedBox(0.55, 0.12, 1.9, 0.05, fabric(TEAL), 0, 0.4, 0),
    roundedBox(0.14, 0.6, 1.9, 0.05, fabric(TEAL), -0.28, 0.72, 0),
    roundedBox(0.45, 0.34, 1.8, 0.02, wood('#c98d58'), 0, 0.17, 0),
  );
}

function poster(x, y) {
  const map = canvasTexture(128, 160, (context) => {
    context.fillStyle = CREAM;
    context.fillRect(0, 0, 128, 160);
    context.fillStyle = '#e8735f';
    context.beginPath();
    context.ellipse(64, 92, 28, 24, 0, 0, 7);
    context.fill();
    for (const [px, py] of [
      [30, 60],
      [52, 44],
      [78, 44],
      [100, 60],
    ]) {
      context.beginPath();
      context.ellipse(px, py, 11, 14, 0, 0, 7);
      context.fill();
    }
    context.fillStyle = '#5f9ea0';
    context.font = 'bold 20px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('BE KIND', 64, 145);
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), new THREE.MeshBasicMaterial({ map }));
  sheet.position.set(x, y, -4.29);
  return sheet;
}

export function buildClinic(g) {
  g.add(tiledFloor('#eef6f4', '#d5e9e4'), walls('#fbe8c8', TEAL));
  placeAt(g, desk(), VET.desk.x, 0, VET.desk.z);
  placeAt(g, weighScale(), VET.scale.x, 0, VET.scale.z);
  placeAt(g, petTable(VET.table.top, '#8ec9cf'), VET.table.x, 0, VET.table.z);
  const screen = placeAt(g, xrayScreen(), VET.xray.x, 0, VET.xray.z, -0.25);
  const tank = placeAt(g, fishTank(), VET.tank.x, 0, VET.tank.z, -Math.PI / 2);
  placeAt(g, bench(), VET.bench.x - 0.4, 0, VET.bench.z);
  placeAt(g, pottedPlant(), -6.9, 0, -3.8);
  placeAt(g, pottedPlant(), 6.9, 0, -3.8);
  g.add(window3(-2.6, 2.1, '#bfe2f5'), window3(3.2, 2.1, '#bfe2f5'), poster(-0.4, 1.7), poster(5.6, 2.2));
  placeAt(g, nameSign('Little Paws Clinic', CREAM, '#3f7f81'), 0.3, 2.9, -4.28);
  return { screen: screen.userData.screen, fish: tank.userData.fish };
}

/** The doctor’s stethoscope, and the bits used at the table. */
export function stethoscope() {
  const tube = matte('#3d4654');
  const ring = torus(0.13, 0.014, tube);
  ring.rotation.x = Math.PI / 2;
  return group(
    ring,
    cylinder(0.014, 0.014, 0.2, tube, 0, -0.1, 0.13, 8),
    sphere(0.045, matte('#c9d2d9'), 0, -0.21, 0.13, 1, 1, 0.5, 12),
  );
}

export function toothbrush() {
  return group(
    roundedBox(0.34, 0.035, 0.045, 0.015, matte('#5fa9d8'), 0.08, 0, 0),
    roundedBox(0.1, 0.07, 0.05, 0.015, matte('#ffffff'), -0.12, 0.035, 0),
  );
}

export function sticker() {
  const gold = matte('#f6c544');
  const g = group(cylinder(0.1, 0.1, 0.02, gold, 0, 0, 0, 20));
  g.children[0].rotation.x = Math.PI / 2;
  g.add(sphere(0.04, matte('#e8735f'), 0, 0, 0.015, 1, 1, 0.4, 10));
  return g;
}
