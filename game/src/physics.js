// Car physics: acceleration, steering, drift, grass drag and barrier scrapes.
import { ROAD_HALF, GRASS_DRAG, BARRIER_DIST, clamp } from "./config.js";
import { nearestIndex, centrePoint, trackAngleAt, START_INDEX, MID_INDEX, TRACK_LENGTH } from "./track.js";

export function makeCar(spec, slot, isPlayer) {
  return {
    spec, isPlayer, x: slot.x, y: slot.y, angle: slot.angle,
    vx: 0, vy: 0, speed: 0, index: slot.index, dist: 0,
    lap: 1, passedMid: false, finished: false, finishTime: null,
    lapStart: 0, bestLap: null, lastLap: null, progress: 0,
    drifting: false, offTrack: false, scrape: 0
  };
}

export function resetCarToGrid(car, slot) {
  car.x = slot.x; car.y = slot.y; car.angle = slot.angle;
  car.vx = 0; car.vy = 0; car.speed = 0; car.index = slot.index;
  car.lap = 1; car.passedMid = false; car.finished = false;
  car.finishTime = null; car.bestLap = null; car.lastLap = null;
  car.progress = 0; car.drifting = false; car.offTrack = false; car.scrape = 0;
}

export function stepCar(car, input, dt, raceTime, totalLaps) {
  const spec = car.spec;
  const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
  const fwdSpeed = car.vx * fx + car.vy * fy;
  const latX = car.vx - fx * fwdSpeed, latY = car.vy - fy * fwdSpeed;

  let engine = 0;
  if (input.throttle) engine = spec.accel;
  if (input.brake) engine = fwdSpeed > 12 ? -spec.accel * 1.35 : -spec.accel * 0.45;
  car.vx += fx * engine * dt;
  car.vy += fy * engine * dt;

  const gripNow = input.handbrake ? spec.grip * (1 - spec.drift * 0.72) : spec.grip;
  const kill = Math.exp(-gripNow * dt);
  car.vx -= latX * (1 - kill);
  car.vy -= latY * (1 - kill);
  car.drifting = Math.hypot(latX, latY) > 55 && Math.abs(fwdSpeed) > 90;

  const steerPower = spec.turn * clamp(Math.abs(fwdSpeed) / 130, 0, 1) * (fwdSpeed < -4 ? -1 : 1);
  car.angle += input.steer * steerPower * dt * (input.handbrake ? 1.35 : 1);

  const near = nearestIndex(car.x, car.y, car.index);
  car.index = near.index;
  car.dist = near.dist;
  car.offTrack = near.dist > ROAD_HALF;
  const dragBase = car.offTrack ? GRASS_DRAG : 0.12;
  const drag = Math.exp(-dragBase * dt * (car.offTrack ? 2.4 : 1));
  car.vx *= drag; car.vy *= drag;

  if (near.dist > BARRIER_DIST) {
    const c = centrePoint(near.index);
    const dx = car.x - c[0], dy = car.y - c[1];
    const d = Math.hypot(dx, dy) || 1;
    car.x = c[0] + dx / d * BARRIER_DIST;
    car.y = c[1] + dy / d * BARRIER_DIST;
    const nx = dx / d, ny = dy / d;
    const vn = car.vx * nx + car.vy * ny;
    if (vn > 0) { car.vx -= vn * nx * 1.4; car.vy -= vn * ny * 1.4; }
    car.vx *= 0.72; car.vy *= 0.72;
    car.scrape = 1;
  } else if (car.scrape > 0) {
    car.scrape = Math.max(0, car.scrape - dt * 3);
  }

  const sp = Math.hypot(car.vx, car.vy);
  const cap = spec.topSpeed * (car.offTrack ? 0.52 : 1);
  if (sp > cap) { car.vx *= cap / sp; car.vy *= cap / sp; }

  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);

  updateLap(car, raceTime, totalLaps);
  car.progress = (car.lap - 1) * TRACK_LENGTH + progressAlong(car);
  return car;
}

function progressAlong(car) {
  let p = car.index - START_INDEX;
  if (p < 0) p += TRACK_LENGTH;
  return p;
}

function updateLap(car, raceTime, totalLaps) {
  const idx = car.index;
  const nearMid = Math.abs(idx - MID_INDEX) < 14;
  if (nearMid) car.passedMid = true;
  const nearStart = Math.abs(idx - START_INDEX) < 10 || idx > TRACK_LENGTH - 6;
  if (nearStart && car.passedMid && !car.finished) {
    const lapTime = raceTime - car.lapStart;
    if (car.lap >= 1 && lapTime > 8) {
      car.lastLap = lapTime;
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    }
    car.passedMid = false;
    car.lapStart = raceTime;
    if (car.lap >= totalLaps) {
      car.finished = true;
      car.finishTime = raceTime;
    } else {
      car.lap += 1;
    }
  }
}

export function speedKmh(car) {
  return Math.round(car.speed * 0.62);
}

export function raceOrder(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

export function trackFacing(car) {
  return trackAngleAt(car.index);
}
