/** Tangled leads: drag the pets apart until no two leads cross. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { setGameBody, setGameMessage, setGameMood, shuffle, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { afterMoment, createBoard, dot, drawPaw } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { clamp } from '../core/helpers.js';
import { puzzle } from '../state/puzzle.js';

const KEY = 'leads';
const SIZE = 320;
const EDGE = 26;
const RADIUS = 17;
const REACH = 34;
const NUDGE = 14;
const SPREAD = { widest: 90, step: 0.5 };
const LEADS_PER_PET = 1.7;
const RING_RADIUS = 128;
const COLORS = ['#e0564c', '#4a9fd0', '#5fae72', '#8e6fc9', '#d98a10', '#ec5f86'];

const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Do the leads a–b and c–d cross? Leads that share a pet never count. */
export function doCross(points, [a, b], [c, d]) {
  if (a === c || a === d || b === c || b === d) return false;
  const [p, q, r, s] = [points[a], points[b], points[c], points[d]];
  return turn(p, q, r) * turn(p, q, s) < 0 && turn(r, s, p) * turn(r, s, q) < 0;
}

export function countCrossings(points, leads) {
  let count = 0;
  for (let i = 0; i < leads.length; i++)
    for (let j = i + 1; j < leads.length; j++) if (doCross(points, leads[i], leads[j])) count++;
  return count;
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Pets spread out with leads that do not cross: the answer, before it gets tangled. */
function createLeads(pets) {
  const spots = [];
  for (let gap = SPREAD.widest; spots.length < pets; gap -= SPREAD.step) {
    const spot = [0, 0].map(() => EDGE + Math.random() * (SIZE - EDGE * 2));
    if (spots.every((other) => distance(spot, other) > gap)) spots.push(spot);
  }
  const pairs = [];
  for (let a = 0; a < pets; a++) for (let b = a + 1; b < pets; b++) pairs.push([a, b]);
  pairs.sort((p, q) => distance(spots[p[0]], spots[p[1]]) - distance(spots[q[0]], spots[q[1]]));
  const leads = [];
  const most = Math.floor(pets * LEADS_PER_PET);
  for (const pair of pairs)
    if (leads.length < most && !leads.some((lead) => doCross(spots, lead, pair))) leads.push(pair);
  return { spots, leads };
}

export function tangledLeads(level) {
  const { pets } = GAME_LEVELS.leads(level);
  const { spots: answer, leads } = createLeads(pets);
  let points;
  do {
    points = shuffle([...Array(pets).keys()]).map((place) => {
      const angle = (place / pets) * Math.PI * 2;
      return [SIZE / 2 + Math.cos(angle) * RING_RADIUS, SIZE / 2 + Math.sin(angle) * RING_RADIUS];
    });
  } while (!countCrossings(points, leads));
  let held = -1;
  let isOver = false;
  let fewest = countCrossings(points, leads);
  const { canvas, ctx, pointAt } = createBoard(
    SIZE,
    SIZE,
    'Pets on leads. Press Space for the next pet and move it with the arrow keys.',
  );

  const draw = () => {
    ctx.fillStyle = '#dcefc9';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.lineCap = 'round';
    for (const lead of leads) {
      const isCrossing = leads.some((other) => other !== lead && doCross(points, lead, other));
      ctx.strokeStyle = isCrossing ? '#c0392b' : '#2f7d46';
      ctx.lineWidth = isCrossing ? 3 : 5;
      ctx.setLineDash(isCrossing ? [9, 7] : []);
      ctx.beginPath();
      ctx.moveTo(...points[lead[0]]);
      ctx.lineTo(...points[lead[1]]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    points.forEach(([x, y], i) => {
      dot(ctx, x, y, RADIUS + (i === held ? 5 : 2), i === held ? '#3b2417' : '#fff');
      dot(ctx, x, y, RADIUS, COLORS[i % COLORS.length]);
      drawPaw(ctx, x, y - 1, 11, '#fff');
    });
  };

  const check = () => {
    const crossings = countCrossings(points, leads);
    draw();
    if (crossings) {
      if (crossings < fewest) setGameMood('yay');
      fewest = Math.min(fewest, crossings);
      setGameMessage(`${crossings} ${crossings === 1 ? 'crossing' : 'crossings'} left. Drag the pets apart.`);
      return;
    }
    isOver = true;
    setGameMessage('Not one tangle!');
    sound.coin();
    afterMoment(KEY, RESULT_AFTER.soon, () => winGame(KEY, 'Untangled! Everybody can walk again.'));
  };

  const place = (i, x, y) => {
    points[i] = [clamp(x, EDGE, SIZE - EDGE), clamp(y, EDGE, SIZE - EDGE)];
  };

  canvas.onpointerdown = (event) => {
    if (isOver) return;
    const at = pointAt(event);
    const near = points.map((point, i) => [distance(point, at), i]).sort((a, b) => a[0] - b[0])[0];
    if (near[0] > REACH) return;
    [, held] = near;
    canvas.setPointerCapture(event.pointerId);
    sound.tone(420, 520, 0.05, 'triangle', 0.07);
    draw();
  };
  canvas.onpointermove = (event) => {
    if (held < 0 || isOver || !event.buttons) return;
    place(held, ...pointAt(event));
    draw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    if (held < 0 || isOver) return;
    held = -1;
    check();
  };
  canvas.onkeydown = (event) => {
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const step = steps[event.key];
    if (isOver || (!step && event.key !== ' ')) return;
    event.preventDefault();
    event.stopPropagation();
    if (!step) held = (held + 1) % pets;
    else if (held >= 0) place(held, points[held][0] + step[0] * NUDGE, points[held][1] + step[1] * NUDGE);
    check();
  };

  puzzle.state = {
    solve() {
      points = answer.map((spot) => [...spot]);
      check();
    },
  };
  check();
  let helped = 0;
  setGameBody(
    canvas,
    buttonBar(
      hintButton(() => {
        if (isOver || helped >= pets) return false;
        points[helped] = [...answer[helped]];
        held = helped++;
        check();
        return true;
      }),
    ),
  );
}
