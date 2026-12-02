// Cinder Loop GP: race loop, countdown, laps, HUD and screenshot scenes.
import { PLAYER_CARS, RIVALS, RACE_LAPS, VIEW, WORLD, clamp, formatTime } from "./config.js";
import { gridSlot, centrePoint, trackAngleAt, START_INDEX } from "./track.js";
import { makeCar, resetCarToGrid, stepCar, speedKmh, raceOrder } from "./physics.js";
import { rivalInput } from "./ai.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { drawWorld, drawMinimap, drawCountdownLights } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");
const mctx = minimap.getContext("2d");
const lapBox = document.getElementById("lapBox");
const posBox = document.getElementById("posBox");
const timeBox = document.getElementById("timeBox");
const speedNum = document.getElementById("speedNum");
const speedBar = document.getElementById("speedBar");
const bestLapEl = document.getElementById("bestLap");
const banner = document.getElementById("banner");
const subBanner = document.getElementById("subBanner");
const resultsEl = document.getElementById("results");

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const scene = params.get("scene") || "";

let playerCarIndex = 0;
let cars = [];
let player = null;
let race = null;
let skids = [];
let particles = [];
let lastTs = 0;

function buildField() {
  cars = [];
  const specs = [PLAYER_CARS[playerCarIndex], ...RIVALS];
  specs.forEach((spec, i) => {
    const slot = gridSlot(i);
    cars.push(makeCar(spec, slot, i === 0));
  });
  player = cars[0];
}

function resetRace() {
  buildField();
  skids = []; particles = [];
  race = {
    state: "ready", time: 0, countdown: 0, countdownStage: -1,
    speedRatio: 0, paused: false, finishedShown: false
  };
  cars.forEach((car, i) => resetCarToGrid(car, gridSlot(i)));
  resultsEl.innerHTML = "";
  setBanner("CINDER LOOP GP", "Pick a car, then START RACE — 3 laps of Ember Circuit");
  updateHud();
  drawFrame();
}

function startCountdown() {
  audio.ensure();
  race.state = "countdown";
  race.countdown = 0;
  race.countdownStage = -1;
  setBanner("", "");
}

function setBanner(big, small) {
  banner.textContent = big || "";
  subBanner.textContent = small || "";
}

function updateHud() {
  const order = raceOrder(cars);
  const pos = order.indexOf(player) + 1;
  lapBox.textContent = "LAP " + Math.min(player.lap, RACE_LAPS) + "/" + RACE_LAPS;
  posBox.innerHTML = "POS " + pos + "/" + cars.length + "<br><span id=\"timeBox\">" + formatTime(race ? race.time : 0) + "</span>";
  const kmh = speedKmh(player);
  speedNum.textContent = String(kmh);
  speedBar.style.width = Math.round(clamp(kmh / 300, 0, 1) * 100) + "%";
  bestLapEl.textContent = "BEST " + formatTime(player.bestLap) + (player.lastLap ? "  LAST " + formatTime(player.lastLap) : "");
  if (race) race.speedRatio = clamp(player.speed / player.spec.topSpeed, 0, 1);
}

function cameraFor() {
  const lookX = player.x + Math.cos(player.angle) * 90 - VIEW.width / 2;
  const lookY = player.y + Math.sin(player.angle) * 90 - VIEW.height / 2;
  return {
    x: clamp(lookX, 0, WORLD.width - VIEW.width),
    y: clamp(lookY, 0, WORLD.height - VIEW.height)
  };
}

function addParticles(car, dt) {
  if (car.drifting && Math.random() < 0.7) {
    particles.push({ x: car.x - Math.cos(car.angle) * 16, y: car.y - Math.sin(car.angle) * 16, r: 5 + Math.random() * 6, life: 0.8, color: "rgba(230,230,230,0.8)" });
  }
  if (car.scrape > 0.4) {
    particles.push({ x: car.x, y: car.y, r: 2.5, life: 0.5, color: "#ffd97a" });
    if (car.isPlayer) audio.scrape();
  }
  if (car.drifting) {
    const bx = car.x - Math.cos(car.angle) * 18, by = car.y - Math.sin(car.angle) * 18;
    skids.push({ x1: bx, y1: by, x2: bx - car.vx * dt * 0.6, y2: by - car.vy * dt * 0.6, life: 1 });
    if (skids.length > 500) skids.shift();
  }
}

function step(dt) {
  if (!race || race.paused) return;
  if (race.state === "countdown") {
    race.countdown += dt;
    const stage = Math.min(3, Math.floor(race.countdown / 0.8));
    if (stage !== race.countdownStage) {
      race.countdownStage = stage;
      audio.countdownBeep(stage >= 3);
      setBanner(stage >= 3 ? "GO!" : String(3 - stage), stage >= 3 ? "" : "Get ready…");
    }
    if (race.countdown > 3.2) {
      race.state = "racing";
      race.time = 0;
      cars.forEach((car) => { car.lapStart = 0; });
      setBanner("", "");
    }
    return;
  }
  if (race.state !== "racing") return;
  race.time += dt;
  const pin = input.poll();
  stepCar(player, pin, dt, race.time, RACE_LAPS);
  for (const car of cars) {
    if (car.isPlayer) continue;
    if (car.finished) {
      stepCar(car, { throttle: false, brake: true, steer: 0, handbrake: false }, dt, race.time, RACE_LAPS);
    } else {
      stepCar(car, rivalInput(car, player, dt), dt, race.time, RACE_LAPS);
    }
  }
  for (const car of cars) addParticles(car, dt);
  for (const s of skids) s.life -= dt * 0.08;
  skids = skids.filter((s) => s.life > 0);
  for (const p of particles) p.life -= dt * 1.6;
  particles = particles.filter((p) => p.life > 0);
  audio.engine(race.speedRatio, true);
  if (player.finished && !race.finishedShown) showFinish();
  updateHud();
}

function showFinish() {
  race.finishedShown = true;
  race.state = "finished";
  audio.finishJingle();
  audio.engine(0, false);
  const order = raceOrder(cars);
  const pos = order.indexOf(player) + 1;
  setBanner("FINISH — P" + pos, "You crossed the chequered line. Best lap " + formatTime(player.bestLap));
  let html = "<table><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Time / Best lap</th></tr>";
  order.forEach((car, i) => {
    html += "<tr><td>" + (i + 1) + "</td><td>" + car.spec.name + (car.isPlayer ? " (you)" : "") + "</td><td>" +
      (car.isPlayer ? PLAYER_CARS[playerCarIndex].name : "Rival") + "</td><td>" +
      (car.finishTime ? formatTime(car.finishTime) : "best " + formatTime(car.bestLap)) + "</td></tr>";
  });
  html += "</table><div class=\"hint\">Press R or START RACE to race again. The finish line only counts after the mid-circuit checkpoint, so shortcuts do not work.</div>";
  resultsEl.innerHTML = html;
}

function drawFrame() {
  const cam = cameraFor();
  drawWorld(ctx, cam, cars, skids, particles, race);
  if (race && race.state === "countdown") drawCountdownLights(ctx, race.countdownStage);
  drawMinimap(mctx, cars);
}

function loop(ts) {
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (input.pressed("KeyR") && race.state !== "countdown") { resetRace(); startCountdown(); }
  if (input.pressed("KeyP")) race.paused = !race.paused;
  step(dt);
  drawFrame();
  window.requestAnimationFrame(loop);
}

// Screenshot scenes: real renders of this game's own code in set-up race states.
function placeCarAt(car, index, lateral, speed) {
  const p = centrePoint(index);
  const ang = trackAngleAt(index);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  car.x = p[0] + nx * lateral; car.y = p[1] + ny * lateral;
  car.angle = ang; car.index = index;
  car.vx = Math.cos(ang) * speed; car.vy = Math.sin(ang) * speed;
  car.speed = speed;
}

function setupScene(name) {
  resetRace();
  if (name === "start") {
    race.state = "countdown"; race.countdownStage = 2; race.paused = true;
    setBanner("CINDER LOOP GP", "Ember Circuit — 3 laps — watch the lights");
  } else if (name === "race" || name === "cover") {
    race.state = "racing"; race.time = 144.6;
    placeCarAt(player, START_INDEX - 14, -8, 355);
    player.lap = 2; player.bestLap = 71.2; player.lastLap = 72.8; player.passedMid = true; player.lapStart = 72.8;
    player.progress = 9000;
    placeCarAt(cars[1], START_INDEX - 20, 22, 340); cars[1].lap = 2; cars[1].progress = 8950;
    placeCarAt(cars[2], START_INDEX - 8, 18, 348); cars[2].lap = 2; cars[2].progress = 9050;
    placeCarAt(cars[3], START_INDEX - 30, -20, 330); cars[3].lap = 2; cars[3].progress = 8880;
    player.drifting = true;
    for (let i = 0; i < 14; i++) {
      skids.push({ x1: player.x - i * 9, y1: player.y + i * 2, x2: player.x - (i + 1) * 9, y2: player.y + (i + 1) * 2, life: 0.9 });
      particles.push({ x: player.x - 18 - i * 7, y: player.y + 6, r: 5 + i * 0.4, life: 0.75, color: "rgba(230,230,230,0.8)" });
    }
    race.speedRatio = 0.82;
    race.paused = true;
    setBanner("", "Lap 2 — the chequered line is right ahead");
    updateHud();
  } else if (name === "finish") {
    race.state = "racing"; race.time = 214.3;
    placeCarAt(player, START_INDEX + 12, 0, 210);
    player.lap = 3; player.bestLap = 70.8; player.lastLap = 71.5; player.passedMid = true;
    player.finished = true; player.finishTime = 214.3; player.progress = 27000;
    placeCarAt(cars[1], START_INDEX - 24, 20, 320); cars[1].lap = 3; cars[1].bestLap = 71.2; cars[1].progress = 26800;
    placeCarAt(cars[2], START_INDEX - 44, -16, 300); cars[2].lap = 3; cars[2].bestLap = 71.6; cars[2].progress = 26500;
    placeCarAt(cars[3], START_INDEX - 66, 8, 285); cars[3].lap = 3; cars[3].bestLap = 74.8; cars[3].progress = 26100;
    for (let i = 0; i < 36; i++) {
      particles.push({ x: player.x + (i % 9 - 4) * 16, y: player.y - 44 + Math.floor(i / 9) * 18, r: 5, life: 0.95, color: ["#ffb340", "#ff5d3a", "#35d461", "#3a7bff"][i % 4] });
    }
    showFinish();
    race.state = "finished";
    race.paused = true;
    updateHud();
  }
  drawFrame();
}

document.getElementById("startBtn").addEventListener("click", () => { resetRace(); startCountdown(); });
document.getElementById("resetBtn").addEventListener("click", () => { resetRace(); startCountdown(); });
document.getElementById("pauseBtn").addEventListener("click", () => { if (race) race.paused = !race.paused; });
document.querySelectorAll(".carBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".carBtn").forEach((b) => b.classList.remove("sel"));
    btn.classList.add("sel");
    playerCarIndex = Number(btn.dataset.car);
    resetRace();
  });
});

if (scene) setupScene(scene); else resetRace();
window.requestAnimationFrame(loop);
