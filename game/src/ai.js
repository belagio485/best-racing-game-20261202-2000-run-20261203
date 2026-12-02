// Rival drivers: follow the racing line, brake for curvature, stay close to the player.
import { clamp, angleWrap } from "./config.js";
import { centrePoint, trackAngleAt, curvatureAhead } from "./track.js";

export function rivalInput(car, player, dt) {
  const look = 16 + Math.round(car.speed * 0.045);
  const targetIndex = car.index + look;
  const p = centrePoint(targetIndex);
  const ang = trackAngleAt(targetIndex);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  const tx = p[0] + nx * car.spec.offset;
  const ty = p[1] + ny * car.spec.offset;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const diff = angleWrap(want - car.angle);
  const steer = clamp(diff * 2.4, -1, 1);

  const curve = curvatureAhead(car.index, 26) + curvatureAhead(car.index, 12) * 0.6;
  let targetSpeed = car.spec.topSpeed * car.spec.skill;
  if (curve > 0.9) targetSpeed *= 0.48;
  else if (curve > 0.55) targetSpeed *= 0.66;
  else if (curve > 0.3) targetSpeed *= 0.82;

  // Gentle rubber-banding keeps the field close for a whole race.
  const gap = player.progress - car.progress;
  if (gap > 260) targetSpeed *= 1.05;
  else if (gap < -260) targetSpeed *= 0.96;

  const throttle = car.speed < targetSpeed;
  const brake = car.speed > targetSpeed * 1.14;
  const handbrake = Math.abs(diff) > 0.85 && car.speed > 240;
  return { throttle, brake, steer, handbrake };
}

export function rivalName(car) {
  return car.spec.name;
}
