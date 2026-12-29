const SCREEN_WIDTH = 960;
const SCREEN_HEIGHT = 540;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = SCREEN_WIDTH;
canvas.height = SCREEN_HEIGHT;

const input = new InputHandler(canvas);
const audio = new CarillonAudio();
const environment = new FjordEnvironment(SCREEN_WIDTH, SCREEN_HEIGHT);
const carillons = new CarillonManager(environment.iceFloes);
const alignment = new AlignmentSystem(carillons);
const gates = new GateManager(SCREEN_WIDTH, environment.waterLine);
const harmony = new HarmonicChordSystem(carillons, audio, gates);
const temperature = new TemperatureSystem();
const icebergs = new IcebergManager(SCREEN_WIDTH, SCREEN_HEIGHT, environment.waterLine);
const tutorial = new TutorialSystem(carillons, alignment, harmony, gates);
const levelState = new LevelStateManager();
const hud = new HUDSystem();
const player = new Player(SCREEN_WIDTH / 2, environment.waterLine - 20);

const gameState = {
  isRunning: true,
  lastTime: 0,
  elapsedTime: 0,
  fps: 0
};

function resetLevel(levelNumber) {
  gates.setLevel(levelNumber);
  harmony.setLevel(levelNumber);
  for (const rig of carillons.rigs) {
    for (const bell of rig.bells) {
      const sign = Math.random() > 0.5 ? 1 : -1;
      bell.tuningOffset = sign * (15 + Math.round(Math.random() * 25));
    }
  }
  player.x = SCREEN_WIDTH / 2;
  player.y = environment.waterLine - 20;
  player.vx = 0;
  player.vy = 0;
  player.integrity = 100;
  player.invulnTimer = 0;
  if (levelNumber > 1) {
    tutorial.isActive = false;
    environment.setLevel(levelNumber);
    carillons.setLevel(environment.iceFloes, levelNumber);
    temperature.cycleSpeed = 0.18 + (levelNumber - 1) * 0.08;
    icebergs.maxIcebergs = Math.min(6, 3 + (levelNumber - 1));
    icebergs.spawnInterval = Math.max(4.0, 8.0 - (levelNumber - 1) * 1.5);
  }
}

function update(dt) {
  gameState.elapsedTime += dt;
  if (input.wasKeyJustPressed("KeyM")) {
    audio.toggleMute();
  }
  if (input.wasKeyJustPressed("KeyR") && levelState.status === "playing") {
    levelState.reset();
    resetLevel(levelState.currentLevel);
  }
  if (levelState.status === "playing") {
    temperature.update(dt, input, environment.iceFloes);
    environment.update(dt);
    icebergs.update(dt, gameState.elapsedTime, player, environment.iceFloes, temperature.ambientTemp);
    player.update(dt, input, environment, { width: SCREEN_WIDTH, height: SCREEN_HEIGHT });
    carillons.update(dt, input, player, alignment.selectedBell, audio, (bell) => {
      harmony.recordStrike(bell);
    });
    alignment.update(dt, input, player);
    gates.update(dt, player);
    harmony.update(dt);
    tutorial.update(input, player);
  }
  levelState.update(
    dt,
    input,
    harmony,
    gates,
    player,
    (nextLevel) => resetLevel(nextLevel),
    (curLevel) => resetLevel(curLevel)
  );
  input.endFrame();
}

function render() {
  environment.render(ctx);
  icebergs.render(ctx);
  gates.render(ctx);
  carillons.render(ctx);
  alignment.render(ctx);
  harmony.render(ctx, SCREEN_WIDTH);
  temperature.render(ctx);
  tutorial.render(ctx, SCREEN_WIDTH, SCREEN_HEIGHT);
  hud.render(ctx, SCREEN_WIDTH, gameState, player, temperature, carillons, gates, audio);
  levelState.render(ctx, SCREEN_WIDTH, SCREEN_HEIGHT, gates, player);

  // Player
  player.render(ctx, input.mouse.isDown);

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
