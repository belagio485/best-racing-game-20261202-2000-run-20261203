// Canvas rendering: Ember Circuit, cars with distinct silhouettes, skid marks and particles.
import { WORLD, VIEW, ROAD_HALF } from "./config.js";
import { CENTRELINE, TRACK_LENGTH, START_INDEX, SCENERY, centrePoint, trackAngleAt } from "./track.js";

export function drawWorld(ctx, camera, cars, skids, particles, race) {
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGrass(ctx, camera);
  drawStands(ctx);
  drawRoad(ctx);
  drawStartLine(ctx);
  drawTireStacks(ctx);
  drawTrees(ctx, camera);
  drawSkids(ctx, skids);
  for (const car of cars) drawCar(ctx, car);
  drawParticles(ctx, particles);
  ctx.restore();
  drawSpeedLines(ctx, race);
}

function drawGrass(ctx, camera) {
  ctx.fillStyle = "#2e5d2a";
  ctx.fillRect(camera.x, camera.y, VIEW.width, VIEW.height);
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  const step = 90;
  const x0 = Math.floor(camera.x / step) * step, y0 = Math.floor(camera.y / step) * step;
  for (let x = x0; x < camera.x + VIEW.width + step; x += step) {
    for (let y = y0; y < camera.y + VIEW.height + step; y += step) {
      if (((x / step + y / step) % 2 + 2) % 2 === 0) ctx.fillRect(x, y, step, step);
    }
  }
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, WORLD.width - 40, WORLD.height - 40);
}

function roadPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(CENTRELINE[0][0], CENTRELINE[0][1]);
  for (let i = 1; i < TRACK_LENGTH; i++) ctx.lineTo(CENTRELINE[i][0], CENTRELINE[i][1]);
  ctx.closePath();
}

function drawRoad(ctx) {
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  roadPath(ctx);
  ctx.strokeStyle = "#8a2f23"; ctx.lineWidth = ROAD_HALF * 2 + 22; ctx.stroke();
  roadPath(ctx);
  ctx.strokeStyle = "#f4f1e6"; ctx.lineWidth = ROAD_HALF * 2 + 12; ctx.stroke();
  // Red/white kerbs in alternating segments.
  for (let i = 0; i < TRACK_LENGTH; i += 6) {
    const a = CENTRELINE[i], b = CENTRELINE[(i + 6) % TRACK_LENGTH];
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = (Math.floor(i / 6) % 2 === 0) ? "#d63a2a" : "#f4f1e6";
    ctx.lineWidth = ROAD_HALF * 2 + 12; ctx.stroke();
  }
  roadPath(ctx);
  ctx.strokeStyle = "#3c3f45"; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  roadPath(ctx);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);
}

export function drawStartLine(ctx) {
  const p = centrePoint(START_INDEX);
  const ang = trackAngleAt(START_INDEX);
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(ang);
  const rows = 3, cols = 10, cellW = (ROAD_HALF * 2) / cols, cellH = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = ((r + c) % 2 === 0) ? "#111111" : "#ffffff";
      ctx.fillRect(-cellH * rows / 2 + r * cellH, -ROAD_HALF + c * cellW, cellH, cellW);
    }
  }
  ctx.restore();
}

function drawTireStacks(ctx) {
  for (const s of SCENERY.stacks) {
    ctx.fillStyle = "#22252a";
    ctx.beginPath(); ctx.arc(s.x, s.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d63a2a";
    ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4f1e6";
    ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTrees(ctx, camera) {
  for (const t of SCENERY.trees) {
    if (t.x < camera.x - 40 || t.y < camera.y - 40 || t.x > camera.x + VIEW.width + 40 || t.y > camera.y + VIEW.height + 40) continue;
    ctx.fillStyle = t.tone > 0.5 ? "#1d4420" : "#265c2b";
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
}

function drawStands(ctx) {
  for (const s of SCENERY.stands) {
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = "#ffb340"; ctx.fillRect(s.x, s.y, s.w, 10);
    ctx.fillStyle = "#f4f1e6";
    for (let i = 0; i < 26; i++) ctx.fillRect(s.x + 8 + i * (s.w - 16) / 26, s.y + 20 + (i % 3) * 9, 5, 5);
  }
}

function drawSkids(ctx, skids) {
  ctx.strokeStyle = "rgba(10,10,10,0.55)";
  ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const s of skids) {
    ctx.globalAlpha = Math.max(0, s.life) * 0.7;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const spec = car.spec;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(-19, -9, 42, 22);
  // Wheels.
  ctx.fillStyle = "#14161a";
  ctx.fillRect(10, -14, 11, 6); ctx.fillRect(10, 8, 11, 6);
  ctx.fillRect(-17, -14, 11, 6); ctx.fillRect(-17, 8, 11, 6);
  // Body with a distinct silhouette per car.
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(12, -9); ctx.lineTo(-6, -10); ctx.lineTo(-20, -7);
  ctx.lineTo(-20, 7); ctx.lineTo(-6, 10); ctx.lineTo(12, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.accent;
  ctx.fillRect(-21, -11, 6, 22);
  ctx.fillRect(14, -3, 9, 6);
  // Cockpit and number roundel.
  ctx.fillStyle = "#1b2430";
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(-11, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14161a";
  ctx.font = "bold 9px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(spec.number, -11, 0.5);
  if (car.isPlayer) {
    ctx.fillStyle = "#ffd97a";
    ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(22, -5); ctx.lineTo(22, 5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedLines(ctx, race) {
  if (!race || race.speedRatio < 0.72) return;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const y = 60 + i * 58 + Math.sin(race.time * 9 + i) * 8;
    const len = 50 + race.speedRatio * 70;
    ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(18 + len, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(VIEW.width - 18, y); ctx.lineTo(VIEW.width - 18 - len, y); ctx.stroke();
  }
}

export function drawMinimap(ctx, cars) {
  const w = 190, h = 140;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#f4f1e6"; ctx.lineWidth = 5; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < TRACK_LENGTH; i += 4) {
    const x = CENTRELINE[i][0] / WORLD.width * (w - 16) + 8;
    const y = CENTRELINE[i][1] / WORLD.height * (h - 16) + 8;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  const sp = centrePoint(START_INDEX);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(sp[0] / WORLD.width * (w - 16) + 5, sp[1] / WORLD.height * (h - 16) + 5, 7, 7);
  for (const car of cars) {
    ctx.fillStyle = car.spec.color;
    ctx.beginPath();
    ctx.arc(car.x / WORLD.width * (w - 16) + 8, car.y / WORLD.height * (h - 16) + 8, car.isPlayer ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111"; ctx.lineWidth = 1; ctx.stroke();
  }
}

export function drawCountdownLights(ctx, stage) {
  const labels = ["3", "2", "1", "GO!"];
  ctx.save();
  ctx.fillStyle = "rgba(8,10,8,0.78)";
  ctx.fillRect(VIEW.width / 2 - 130, 52, 260, 74);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = stage > i ? "#ff3b30" : "#3a3f45";
    if (stage >= 3) ctx.fillStyle = "#35d461";
    ctx.beginPath(); ctx.arc(VIEW.width / 2 - 62 + i * 62, 82, 19, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#f4f1e6";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(labels[Math.min(stage, 3)], VIEW.width / 2, 118);
  ctx.restore();
}
