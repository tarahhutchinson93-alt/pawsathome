/**
 * Keeps unexplained numbers from creeping back in.
 *
 * Counts bare numbers in logic, folder by folder, and fails if any folder has more than its budget in
 * magic-number-budget.json. Numbers that are already named (object properties, UPPER_CASE constants) and
 * coordinates passed to drawing and modelling helpers do not count.
 * After removing some, run with --update to lower the budget.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';

const traverse = traverseModule.default ?? traverseModule;
const BUDGET_FILE = new URL('magic-number-budget.json', import.meta.url);
const SOURCE = new URL('../src/', import.meta.url);
const SELF_EXPLANATORY = new Set([0, 1, 2]);
const EXEMPT_FOLDERS = new Set(['config']);
/** Whole files of shapes: the coordinates are the drawing. */
const MODEL_FILES =
  /^(creatures\/zoo\/|outings\/stops\/stop-models|outings\/care\/(salon|vet|care-looks)-models|pets\/care\/care-gear|wardrobe\/(jackets|more-shoes|pretty-things)|crafts\/(prints|designs|craft-models)|house\/(garden-patio|furniture\/shapes-for-furniture)|outings\/scenery-kit|outings\/zoo\/(landmarks|train|trackside|carousel)|outings\/cafe\/(furnishings|menu-models|cozy-models))/;
const DRAWING_CALLS =
  /^(sphere|cylinder|torus|roundedBox|capGeometry|extrude|vec3|color|placeAt|group|noise|smoothstep|flatRing|coneModel|canvasTexture|hashNoise|loftBody|softBody|ellipse|arc|quadraticCurveTo|bezierCurveTo|moveTo|lineTo|fillRect|set|setScalar|multiplyScalar|synthesizeVoice|tone|emitParticles|holdPose|headPoint|lerp|clamp|seconds|chance|randomBetween|pointOn|enjoy|tiltHead|animateOver|changeNeed|climbOn|slumber|open|hop|createLegs|softEar|bigEye|groundPatch|waterPatch|signBoard|lightString|frameActivity|walkAllTheWay|leapOnto|leapDown|overTime|tapInTime|celebrate|playNotes|translate|rotate|scale|roundRect|strokeRect|lerpVectors|ellipse|patch|add|push|swing|strollTo|growFriendship|pop|setY|glossy|freeCell|pointAt|visitStop|carry|dot|oval|drawPaw|onPet|hopUp|stroke|puffing|spot|panel|spread)$/;

const isPlainValue = (node) =>
  node.type === 'NumericLiteral' ||
  (node.type === 'UnaryExpression' && isPlainValue(node.argument)) ||
  (node.type === 'ConditionalExpression' && isPlainValue(node.consequent) && isPlainValue(node.alternate));

const isNamed = (path) =>
  // `pet.delight = 0.7`: the property says what the number is
  (path.isAssignmentExpression() &&
    path.node.left.type === 'MemberExpression' &&
    isPlainValue(path.node.right)) ||
  // a furniture model is a drawing: its coordinates are the drawing
  (path.isObjectMethod() && ['build', 'draw'].includes(path.node.key.name)) ||
  // drawMap(), or const draw = () => …: a picture on a canvas
  (path.isFunction() && /^draw/.test(path.node.id?.name ?? path.parent.id?.name ?? '')) ||
  path.isObjectProperty() ||
  path.isNewExpression() ||
  (path.isVariableDeclarator() && /^[A-Z][A-Z0-9_]+$/.test(path.node.id.name ?? '')) ||
  (path.isCallExpression() &&
    DRAWING_CALLS.test(path.node.callee.name ?? path.node.callee.property?.name ?? ''));

const counts = {};
for (const file of readdirSync(SOURCE, { recursive: true }).map((name) => name.replaceAll('\\', '/'))) {
  const [folder] = file.split('/');
  if (!file.endsWith('.js') || EXEMPT_FOLDERS.has(folder) || MODEL_FILES.test(file)) continue;
  counts[folder] ??= 0;
  traverse(parse(readFileSync(new URL(file, SOURCE), 'utf8'), { sourceType: 'module' }), {
    NumericLiteral(path) {
      if (!SELF_EXPLANATORY.has(path.node.value) && !path.findParent(isNamed)) counts[folder]++;
    },
  });
}

if (process.argv.includes('--update')) {
  writeFileSync(BUDGET_FILE, JSON.stringify(counts, null, 2) + '\n');
  console.log('Budget updated.', counts);
} else {
  const budget = JSON.parse(readFileSync(BUDGET_FILE, 'utf8'));
  const over = Object.entries(counts).filter(([folder, count]) => count > (budget[folder] ?? 0));
  for (const [folder, count] of over) {
    console.error(
      `src/${folder}: ${count} unexplained numbers, budget is ${budget[folder] ?? 0}. Name the new ones.`,
    );
  }
  if (over.length) process.exit(1);
  console.log('No new magic numbers.');
}
