const SCREEN_WIDTH = 960;
const SCREEN_HEIGHT = 540;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = SCREEN_WIDTH;
canvas.height = SCREEN_HEIGHT;

const input = new InputHandler(canvas);

const gameState = {
  isRunning: true,
  lastTime: 0,
  elapsedTime: 0,
  fps: 0,
  player: {
    x: SCREEN_WIDTH / 2,
    y: SCREEN_HEIGHT / 2,
    radius: 16,
    speed: 240
  }
};

function update(dt) {
  gameState.elapsedTime += dt;

  let moveX = 0;
  let moveY = 0;

  if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) moveY -= 1;
  if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) moveY += 1;
  if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) moveX -= 1;
  if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) moveX += 1;

  if (moveX !== 0 && moveY !== 0) {
    const invSqrt2 = 1 / Math.SQRT2;
    moveX *= invSqrt2;
    moveY *= invSqrt2;
  }

  gameState.player.x += moveX * gameState.player.speed * dt;
  gameState.player.y += moveY * gameState.player.speed * dt;

  const r = gameState.player.radius;
  gameState.player.x = Math.max(r, Math.min(SCREEN_WIDTH - r, gameState.player.x));
  gameState.player.y = Math.max(r, Math.min(SCREEN_HEIGHT - r, gameState.player.y));

  input.endFrame();
}

function render() {
  ctx.fillStyle = "#131c2e";
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

  // Subtle grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  const gridSize = 48;
  for (let x = 0; x <= SCREEN_WIDTH; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SCREEN_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= SCREEN_HEIGHT; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCREEN_WIDTH, y);
    ctx.stroke();
  }

  // Player indicator
  ctx.beginPath();
  ctx.arc(gameState.player.x, gameState.player.y, gameState.player.radius, 0, Math.PI * 2);
  ctx.fillStyle = input.mouse.isDown ? "#f59e0b" : "#38bdf8";
  ctx.fill();

  // Mouse reticle
  ctx.beginPath();
  ctx.arc(input.mouse.x, input.mouse.y, 6, 0, Math.PI * 2);
  ctx.strokeStyle = "#e6edf3";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // HUD
  ctx.fillStyle = "#94a3b8";
  ctx.font = "14px monospace";
  ctx.fillText(`Fjord-Carillon | ${SCREEN_WIDTH}x${SCREEN_HEIGHT} | FPS: ${gameState.fps}`, 16, 26);
  ctx.fillText(`WASD / Arrows: Move | Mouse: (${Math.round(input.mouse.x)}, ${Math.round(input.mouse.y)})`, 16, 46);
}

function gameLoop(timestamp) {
  if (!gameState.isRunning) return;

  if (gameState.lastTime === 0) {
    gameState.lastTime = timestamp;
  }

  const rawDt = (timestamp - gameState.lastTime) / 1000;
  const dt = Math.min(rawDt, 0.1);
  gameState.lastTime = timestamp;

  if (rawDt > 0) {
    gameState.fps = Math.round(1 / rawDt);
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
