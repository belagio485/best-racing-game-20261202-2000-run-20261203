// Cinder Loop GP — shared constants, car roster and race rules.
export const WORLD = { width: 2600, height: 1800 };
export const VIEW = { width: 960, height: 600 };
export const RACE_LAPS = 3;
export const ROAD_HALF = 58;
export const GRASS_DRAG = 0.55;
export const BARRIER_DIST = 96;

export const PLAYER_CARS = [
  { name: "Ember GT", color: "#ff5d3a", accent: "#ffd97a", number: "7",
    topSpeed: 430, accel: 240, grip: 7.5, turn: 2.6, drift: 0.55 },
  { name: "Sable Dart", color: "#3a7bff", accent: "#cfe4ff", number: "12",
    topSpeed: 475, accel: 265, grip: 6.0, turn: 2.9, drift: 0.75 },
  { name: "Moss Tank", color: "#39b36b", accent: "#eaffd0", number: "3",
    topSpeed: 398, accel: 225, grip: 9.2, turn: 2.35, drift: 0.4 }
];

export const RIVALS = [
  { name: "Rina Vale", color: "#b45cff", accent: "#f0dcff", number: "21",
    topSpeed: 418, accel: 232, grip: 7.2, turn: 2.55, drift: 0.5, skill: 0.97, offset: -18 },
  { name: "Oskar Lind", color: "#f2f2f2", accent: "#333333", number: "9",
    topSpeed: 432, accel: 238, grip: 6.8, turn: 2.6, drift: 0.6, skill: 1.0, offset: 14 },
  { name: "Pepa Sol", color: "#ffb340", accent: "#5b3400", number: "44",
    topSpeed: 408, accel: 228, grip: 7.8, turn: 2.5, drift: 0.45, skill: 0.94, offset: 0 }
];

export function makeSeededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function clamp(value, lo, hi) {
  return value < lo ? lo : (value > hi ? hi : value);
}

export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds === null) return "--";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}

export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
