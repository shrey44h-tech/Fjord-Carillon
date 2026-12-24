const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

let lastTime = 0;
let elapsedTime = 0;

const floes = [
  { x: 140, y: 365, w: 110, h: 26, speed: 6, phase: 0.2 },
  { x: 700, y: 345, w: 130, h: 30, speed: -5, phase: 1.4 },
  { x: 290, y: 430, w: 95, h: 22, speed: 4, phase: 2.1 },
  { x: 560, y: 455, w: 120, h: 26, speed: -4.5, phase: 0.8 },
  { x: 95, y: 485, w: 140, h: 32, speed: 3.5, phase: 3.0 },
  { x: 755, y: 490, w: 115, h: 28, speed: -3.5, phase: 2.5 },
];

function update(deltaTime) {
  const dt = Math.min(deltaTime, 0.1);
  elapsedTime += dt;

  for (const floe of floes) {
    floe.x += floe.speed * dt;
    if (floe.speed > 0 && floe.x - floe.w / 2 > GAME_WIDTH + 40) {
      floe.x = -floe.w / 2 - 40;
    } else if (floe.speed < 0 && floe.x + floe.w / 2 < -40) {
      floe.x = GAME_WIDTH + floe.w / 2 + 40;
    }
  }
}

function drawSky() {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 300);
  skyGrad.addColorStop(0, "#14263b");
  skyGrad.addColorStop(0.55, "#2b4d6e");
  skyGrad.addColorStop(1, "#8bb5cc");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, 310);

  // Subtle arctic sun glow
  const sunGlow = ctx.createRadialGradient(480, 145, 10, 480, 145, 190);
  sunGlow.addColorStop(0, "rgba(232, 245, 255, 0.45)");
  sunGlow.addColorStop(1, "rgba(232, 245, 255, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, GAME_WIDTH, 310);
}

function drawMountainRange(peaks, rockColor, snowColor) {
  ctx.beginPath();
  ctx.moveTo(peaks[0].x, 310);
  for (const p of peaks) {
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineTo(peaks[peaks.length - 1].x, 310);
  ctx.closePath();
  ctx.fillStyle = rockColor;
  ctx.fill();

  // Snow caps on upper slopes
  ctx.fillStyle = snowColor;
  for (let i = 1; i < peaks.length - 1; i++) {
    const prev = peaks[i - 1];
    const curr = peaks[i];
    const next = peaks[i + 1];
    if (curr.y < prev.y && curr.y < next.y) {
      ctx.beginPath();
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(curr.x + (prev.x - curr.x) * 0.38, curr.y + (prev.y - curr.y) * 0.38);
      ctx.lineTo(curr.x + 8, curr.y + 24);
      ctx.lineTo(curr.x + (next.x - curr.x) * 0.35, curr.y + (next.y - curr.y) * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawMountains() {
  // Distant mountain ridge
  drawMountainRange(
    [
      { x: 0, y: 240 },
      { x: 110, y: 155 },
      { x: 220, y: 215 },
      { x: 340, y: 165 },
      { x: 460, y: 255 },
      { x: 580, y: 175 },
      { x: 710, y: 220 },
      { x: 840, y: 145 },
      { x: 960, y: 230 },
    ],
    "#476780",
    "#cfe3f0"
  );

  // Left fjord cliff
  drawMountainRange(
    [
      { x: -20, y: 310 },
      { x: 0, y: 120 },
      { x: 95, y: 95 },
      { x: 210, y: 195 },
      { x: 295, y: 310 },
    ],
    "#2c4356",
    "#e6f2fa"
  );

  // Right fjord cliff
  drawMountainRange(
    [
      { x: 665, y: 310 },
      { x: 755, y: 185 },
      { x: 865, y: 90 },
      { x: 960, y: 130 },
      { x: 980, y: 310 },
    ],
    "#263b4d",
    "#e6f2fa"
  );
}

function drawFrozenWater() {
  const waterGrad = ctx.createLinearGradient(0, 300, 0, GAME_HEIGHT);
  waterGrad.addColorStop(0, "#5e8da8");
  waterGrad.addColorStop(0.25, "#325c78");
  waterGrad.addColorStop(1, "#183347");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 300, GAME_WIDTH, GAME_HEIGHT - 300);

  // Horizon ice shelf
  ctx.fillStyle = "rgba(224, 242, 254, 0.45)";
  ctx.fillRect(0, 298, GAME_WIDTH, 5);

  // Subtle frozen water sheen lines
  ctx.strokeStyle = "rgba(186, 224, 245, 0.22)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 325 + i * 24;
    const waveOffset = Math.sin(elapsedTime * 1.2 + i) * 14;
    const width = 120 + (i % 3) * 65;
    const x = GAME_WIDTH / 2 - width / 2 + waveOffset;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    ctx.stroke();
  }
}

function drawGlacierFloes() {
  for (const floe of floes) {
    const bob = Math.sin(elapsedTime * 1.6 + floe.phase) * 2;
    const x = floe.x - floe.w / 2;
    const y = floe.y + bob;

    // Submerged ice shadow/facet
    ctx.fillStyle = "#6ca6c4";
    ctx.beginPath();
    ctx.moveTo(x + 6, y + floe.h * 0.45);
    ctx.lineTo(x + floe.w - 6, y + floe.h * 0.45);
    ctx.lineTo(x + floe.w - 14, y + floe.h);
    ctx.lineTo(x + 14, y + floe.h);
    ctx.closePath();
    ctx.fill();

    // Snow-topped floe surface
    ctx.fillStyle = "#eaf6fc";
    ctx.beginPath();
    ctx.moveTo(x, y + floe.h * 0.45);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + floe.w - 14, y + 2);
    ctx.lineTo(x + floe.w, y + floe.h * 0.45);
    ctx.lineTo(x + floe.w - 10, y + floe.h * 0.62);
    ctx.lineTo(x + 10, y + floe.h * 0.62);
    ctx.closePath();
    ctx.fill();
  }
}

function draw() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawSky();
  drawMountains();
  drawFrozenWater();
  drawGlacierFloes();
}

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }
  const deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
