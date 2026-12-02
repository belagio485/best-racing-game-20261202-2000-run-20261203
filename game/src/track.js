// Ember Circuit: a closed loop with a hairpin, a chicane and a long back straight.
// The centreline is a Catmull-Rom spline through the control points below.
import { WORLD, ROAD_HALF, makeSeededRandom } from "./config.js";

const CONTROL = [
  [420, 1420], [760, 1480], [1120, 1440], [1480, 1500], [1880, 1420],
  [2200, 1240], [2280, 980], [2100, 760], [1760, 700], [1500, 820],
  [1320, 980], [1080, 900], [860, 760], [700, 540], [820, 340],
  [1120, 300], [1460, 380], [1780, 320], [2050, 420], [2140, 640],
  [1980, 860], [1680, 1040], [1360, 1180], [1000, 1240], [640, 1300]
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}

export function buildCentreline() {
  const pts = [];
  const n = CONTROL.length;
  const per = 14;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
  }
  return pts;
}

export const CENTRELINE = buildCentreline();
export const TRACK_LENGTH = CENTRELINE.length;
export const START_INDEX = 34;
export const MID_INDEX = Math.floor(TRACK_LENGTH / 2);

export function centrePoint(index) {
  const i = ((Math.round(index) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  return CENTRELINE[i];
}

export function trackAngleAt(index) {
  const a = centrePoint(index - 2), b = centrePoint(index + 2);
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

export function nearestIndex(x, y, hint) {
  let best = hint, bestD = Infinity;
  const span = 90;
  for (let k = -span; k <= span; k++) {
    const i = ((hint + k) % TRACK_LENGTH + TRACK_LENGTH) % TRACK_LENGTH;
    const p = CENTRELINE[i];
    const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function curvatureAhead(index, look) {
  const a = trackAngleAt(index);
  const b = trackAngleAt(index + look);
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function gridSlot(slot) {
  const back = START_INDEX - 6 - Math.floor(slot / 2) * 7;
  const side = (slot % 2 === 0) ? -26 : 26;
  const p = centrePoint(back);
  const ang = trackAngleAt(back);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  return { x: p[0] + nx * side, y: p[1] + ny * side, angle: ang, index: ((back % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH };
}

export function buildScenery() {
  const rnd = makeSeededRandom(20261203);
  const trees = [], stacks = [], stands = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rnd() * (WORLD.width - 120), y = 60 + rnd() * (WORLD.height - 120);
    let near = Infinity;
    for (let j = 0; j < TRACK_LENGTH; j += 6) {
      const p = CENTRELINE[j];
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < near) near = d;
    }
    if (near > ROAD_HALF + 55) trees.push({ x, y, r: 12 + rnd() * 16, tone: rnd() });
  }
  for (let i = 0; i < TRACK_LENGTH; i += 18) {
    if (curvatureAhead(i, 10) > 0.55) {
      const p = centrePoint(i), ang = trackAngleAt(i);
      const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
      stacks.push({ x: p[0] + nx * (ROAD_HALF + 26), y: p[1] + ny * (ROAD_HALF + 26) });
      stacks.push({ x: p[0] - nx * (ROAD_HALF + 26), y: p[1] - ny * (ROAD_HALF + 26) });
    }
  }
  stands.push({ x: 900, y: 1560, w: 420, h: 54 });
  stands.push({ x: 1900, y: 180, w: 360, h: 50 });
  return { trees, stacks, stands };
}

export const SCENERY = buildScenery();
