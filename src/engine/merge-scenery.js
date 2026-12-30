/**
 * Joins still scenery into a few big meshes, so a phone has far less to draw one by one.
 * Only use it on things that never move and that nothing else holds on to.
 */
import * as THREE from 'three';


const BLACK = 0;
const CORNERS = 3;
/** Where a matrix keeps its x position. */
const MATRIX_X = 12;
/** Pieces further apart than this stay separate, so what is out of view can be skipped. */
const CHUNK_METERS = 9;
const FLOATS = { position: 3, normal: 3, uv: 2, color: 3 };

/** Plain, single-colored paint: these can share one material, with the color kept in the shape. */
const isPlainPaint = (material) =>
  material.isMeshLambertMaterial &&
  !material.map &&
  !material.transparent &&
  !material.vertexColors &&
  material.side === THREE.FrontSide &&
  material.emissive.getHex() === BLACK &&
  material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;

const canMerge = (part) =>
  part.isMesh &&
  part.visible &&
  !part.isInstancedMesh &&
  !part.isSkinnedMesh &&
  !Array.isArray(part.material) &&
  !part.renderOrder &&
  !part.userData.keep;

function groupKey(part, chunkMeters) {
  const chunk = Math.floor(part.matrixWorld.elements[MATRIX_X] / chunkMeters);
  const paint = isPlainPaint(part.material) ? 'plain' : part.material.id;
  return [paint, chunk, part.castShadow, part.receiveShadow].join('|');
}

/** Copies one part into the shared arrays, where it stands. */
function append(target, part) {
  const { geometry, material, matrixWorld } = part;
  const { position, normal, uv } = geometry.attributes;
  const point = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrixWorld);
  const first = target.position.length / FLOATS.position;
  const isMirrored = matrixWorld.determinant() < 0;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
    target.position.push(point.x, point.y, point.z);
    point.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
    target.normal.push(point.x, point.y, point.z);
    target.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    if (target.isPlain) target.color.push(material.color.r, material.color.g, material.color.b);
  }
  const corners = geometry.index?.array ?? Array.from({ length: position.count }, (_, i) => i);
  for (let i = 0; i < corners.length; i += CORNERS) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]];
    target.index.push(first + a, first + (isMirrored ? c : b), first + (isMirrored ? b : c));
  }
}

function build(target) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(FLOATS))
    if (target[name].length)
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(target[name], size));
  geometry.setIndex(target.index);
  const mesh = new THREE.Mesh(geometry, target.material);
  mesh.castShadow = target.castShadow;
  mesh.receiveShadow = target.receiveShadow;
  return mesh;
}

/** Merges everything inside `model` in place, except parts marked `userData.keep`. Returns the model. */
export function mergeScenery(model, chunkMeters = CHUNK_METERS) {
  model.updateMatrixWorld(true);
  const toLocal = model.matrixWorld.clone().invert();
  const targets = new Map();
  const merged = [];
  model.traverse((part) => {
    if (!canMerge(part)) return;
    for (let holder = part.parent; holder && holder !== model; holder = holder.parent)
      if (holder.userData.keep || !holder.visible) return;
    const key = groupKey(part, chunkMeters);
    if (!targets.has(key)) {
      const isPlain = isPlainPaint(part.material);
      targets.set(key, {
        position: [],
        normal: [],
        uv: [],
        color: [],
        index: [],
        isPlain,
        material: isPlain ? new THREE.MeshLambertMaterial({ vertexColors: true }) : part.material,
        castShadow: part.castShadow,
        receiveShadow: part.receiveShadow,
      });
    }
    append(targets.get(key), part);
    merged.push(part);
  });
  for (const part of merged) {
    part.removeFromParent();
    part.geometry.dispose();
  }
  for (const target of targets.values()) {
    const mesh = build(target);
    mesh.geometry.applyMatrix4(toLocal);
    model.add(mesh);
  }
  return model;
}
