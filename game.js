const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

let lastTime = 0;
let elapsedTime = 0;
let selectedRigIndex = 0;
let selectedBellIndex = 0;
let hoveredBell = null;
let draggingRigIndex = null;
let dragOffsetX = 0;
let audioCtx = null;

const bellRipples = [];
const recentNotes = [];
const calvingShards = [];
const impactParticles = [];
let chordBanner = null;
let hazardFlash = 0;
let noteDecayTimer = 0;
let transitionAlpha = 0;
let gameState = "menu"; // "menu" | "playing" | "paused" | "won" | "lost"
let lives = 3;
let currentLevel = "tutorial";
let levelTime = 0;
let attempts = 0;
let failures = 0; // "tutorial" | "fjord"

const temperatureState = {
  celsius: -8,
  norm: 0.5, // 0 = coldest (contraction), 1 = warmest (expansion)
  phase: "Contraction",
};

const chords = [
  { name: "Tutorial Duet", notes: ["C4", "E4"], completed: false },
  { name: "C Major Triad", notes: ["C4", "E4", "G4"], completed: false },
  { name: "A Minor Fifth", notes: ["A4", "C5"], completed: false },
  { name: "Fjord Arpeggio", notes: ["A4", "C5", "D5", "G5"], completed: false },
  { name: "Fjord Resonance", notes: ["C4", "E4", "G4", "A4", "C5"], completed: false },
];

const keys = {};

const player = {
  x: 110,
  y: 378,
  w: 22,
  h: 32,
  vx: 0,
  vy: 0,
  speed: 190,
  jumpForce: -380,
  gravity: 920,
  onGround: false,
  facing: 1,
  standingFloe: null,
};

const floes = [
  { x: 140, y: 365, w: 110, h: 26, speed: 6, phase: 0.2 },
  { x: 700, y: 345, w: 130, h: 30, speed: -5, phase: 1.4 },
  { x: 290, y: 430, w: 95, h: 22, speed: 4, phase: 2.1 },
  { x: 560, y: 455, w: 120, h: 26, speed: -4.5, phase: 0.8 },
  { x: 95, y: 485, w: 140, h: 32, speed: 3.5, phase: 3.0 },
  { x: 755, y: 490, w: 115, h: 28, speed: -3.5, phase: 2.5 },
];

const icebergs = [
  { x: 350, y: 306, w: 68, h: 58, speed: 5.5, calveTimer: 5.5 },
  { x: 595, y: 308, w: 84, h: 72, speed: -4.5, calveTimer: 8.0 },
  { x: 480, y: 302, w: 46, h: 38, speed: 3.5, calveTimer: 10.5 },
];

const platforms = [
  { x: 70, y: 410, w: 190, h: 28 },
  { x: 330, y: 375, w: 160, h: 24 },
  { x: 530, y: 395, w: 170, h: 24 },
  { x: 730, y: 355, w: 175, h: 28 },
];

const carillonRigs = [
  {
    x: 165,
    y: 410,
    minX: 132,
    maxX: 200,
    width: 116,
    height: 92,
    bells: [
      { note: "C4", freq: 261.63, offsetX: -34, size: 16, color: "#d4a84f", swing: 0, ringTimer: 0 },
      { note: "E4", freq: 329.63, offsetX: 0, size: 14, color: "#e0b963", swing: 0, ringTimer: 0 },
      { note: "G4", freq: 392.0, offsetX: 34, size: 12, color: "#ebd07a", swing: 0, ringTimer: 0 },
    ],
  },
  {
    x: 615,
    y: 395,
    minX: 580,
    maxX: 650,
    width: 96,
    height: 84,
    bells: [
      { note: "A4", freq: 440.0, offsetX: -24, size: 13, color: "#d4a84f", swing: 0, ringTimer: 0 },
      { note: "C5", freq: 523.25, offsetX: 24, size: 11, color: "#ebd07a", swing: 0, ringTimer: 0 },
    ],
  },
  {
    x: 815,
    y: 355,
    minX: 775,
    maxX: 855,
    width: 96,
    height: 84,
    finaleOnly: true,
    bells: [
      { note: "D5", freq: 587.33, offsetX: -24, size: 11, color: "#e0b963", swing: 0, ringTimer: 0 },
      { note: "G5", freq: 783.99, offsetX: 24, size: 10, color: "#fff3c4", swing: 0, ringTimer: 0 },
    ],
  },
];

const acousticGates = [
  { x: 495, y: 295, w: 22, h: 100, requiredChord: "C Major Triad", locked: true, openProgress: 0, targetOpen: 0 },
  { x: 710, y: 260, w: 22, h: 95, requiredChord: "A Minor Fifth", locked: true, openProgress: 0, targetOpen: 0 },
];

function playBellTone(freq) {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const overtone = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

  osc.connect(gain);
  overtone.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 1.45);
  overtone.stop(now + 1.45);
}

function playGateUnlockSound() {
  playBellTone(523.25);
  setTimeout(() => playBellTone(659.25), 90);
  setTimeout(() => playBellTone(783.99), 180);
}

function playChordAudio(notes) {
  const noteFreqs = {
    C4: 261.63,
    E4: 329.63,
    G4: 392.0,
    A4: 440.0,
    C5: 523.25,
    D5: 587.33,
    G5: 783.99,
  };
  notes.forEach((n, idx) => {
    const f = noteFreqs[n];
    if (f) setTimeout(() => playBellTone(f), idx * 45);
  });
}

function playIcebergCalveSound() {
  if (!audioCtx || audioCtx.state === "suspended") return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(95, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

function playHazardSound() {
  if (!audioCtx) return;
  if (audioCtx.state === "suspended") audioCtx.resume();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}

function getBellPosition(rig, bell) {
  const topY = rig.y - rig.height;
  return {
    x: rig.x + bell.offsetX,
    y: topY + 22 + bell.size * 0.6,
    r: bell.size + 10,
  };
}

function strikeBell(rigIndex, bellIndex) {
  const rig = carillonRigs[rigIndex];
  if (!rig) return;
  const bell = rig.bells[bellIndex];
  if (!bell) return;

  bell.ringTimer = 1.4;
  playBellTone(bell.freq);

  const pos = getBellPosition(rig, bell);
  bellRipples.push({
    x: pos.x,
    y: pos.y,
    r: bell.size,
    maxR: 95,
    alpha: 0.9,
    color: bell.color,
    note: bell.note,
  });

  recentNotes.push(bell.note);
  if (recentNotes.length > 5) {
    recentNotes.shift();
  }
  noteDecayTimer = currentLevel === "finale" ? 5.5 : 10.0;
  checkChords();
}

function checkChords() {
  for (const chord of chords) {
    if (chord.completed) continue;
    const len = chord.notes.length;
    if (recentNotes.length >= len) {
      const slice = recentNotes.slice(recentNotes.length - len);
      const matched = chord.notes.every((note, idx) => slice[idx] === note);
      if (matched) {
        if (currentLevel === "tutorial" && chord.name === "Tutorial Duet" && !isRigAligned(carillonRigs[0])) {
          chordBanner = { text: "Align the Carillon Rig into the glowing zone first!", timer: 2.0 };
          return;
        }
        chord.completed = true;
        chordBanner = { text: `Harmonic Chord: ${chord.name}!`, timer: 2.5 };
        playChordAudio(chord.notes);

        for (const gate of acousticGates) {
          if (gate.requiredChord === chord.name) {
            gate.locked = false;
            gate.targetOpen = 1;
            playGateUnlockSound();
            for (let p = 0; p < 12; p++) {
              impactParticles.push({
                x: gate.x + gate.w / 2,
                y: gate.y + gate.h / 2,
                vx: (Math.random() - 0.5) * 140,
                vy: (Math.random() - 0.5) * 140,
                life: 0.7,
                color: "#fff3c4",
              });
            }
          }
        }

        if (acousticGates.every((g) => !g.locked)) {
          gameState = "won";
        }
        return;
      }
    }
  }

  // Hint if recent notes do not match any incomplete chord prefix
  if (recentNotes.length >= 2) {
    const isPrefixOfAny = chords.some((chord) => {
      if (chord.completed) return false;
      if (recentNotes.length > chord.notes.length) return false;
      return recentNotes.every((n, i) => chord.notes[i] === n);
    });
    if (!isPrefixOfAny) {
      const nextChord = chords.find((c) => !c.completed);
      if (nextChord) {
        chordBanner = {
          text: `Mismatch! Try ${nextChord.notes.join(" → ")}`,
          timer: 1.8,
        };
      }
      recentNotes.length = 0;
    }
  }
}

function strikeNearestBell() {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  let nearest = null;
  let minDist = 75;

  for (let rIdx = 0; rIdx < carillonRigs.length; rIdx++) {
    const rig = carillonRigs[rIdx];
    for (let bIdx = 0; bIdx < rig.bells.length; bIdx++) {
      const pos = getBellPosition(rig, rig.bells[bIdx]);
      const dist = Math.hypot(px - pos.x, py - pos.y);
      if (dist < minDist) {
        minDist = dist;
        nearest = { rIdx, bIdx };
      }
    }
  }

  if (nearest) {
    selectedRigIndex = nearest.rIdx;
    selectedBellIndex = nearest.bIdx;
    strikeBell(nearest.rIdx, nearest.bIdx);
  } else {
    strikeBell(selectedRigIndex, selectedBellIndex);
  }
}

function moveSelection(delta) {
  const flatBells = [];
  carillonRigs.forEach((rig, rIdx) => {
    rig.bells.forEach((_, bIdx) => flatBells.push({ rIdx, bIdx }));
  });
  const currentIdx = flatBells.findIndex(
    (item) => item.rIdx === selectedRigIndex && item.bIdx === selectedBellIndex
  );
  const nextIdx = (currentIdx + delta + flatBells.length) % flatBells.length;
  selectedRigIndex = flatBells[nextIdx].rIdx;
  selectedBellIndex = flatBells[nextIdx].bIdx;
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * GAME_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * GAME_HEIGHT,
  };
}

function findBellAt(x, y) {
  for (let rIdx = 0; rIdx < carillonRigs.length; rIdx++) {
    const rig = carillonRigs[rIdx];
    for (let bIdx = 0; bIdx < rig.bells.length; bIdx++) {
      const pos = getBellPosition(rig, rig.bells[bIdx]);
      const dist = Math.hypot(x - pos.x, y - pos.y);
      if (dist <= pos.r) {
        return { rIdx, bIdx };
      }
    }
  }
  return null;
}

function moveRig(rigIndex, deltaX) {
  const rig = carillonRigs[rigIndex];
  if (!rig) return;
  rig.x = Math.max(rig.minX, Math.min(rig.maxX, rig.x + deltaX));
}

function findRigFrameAt(x, y) {
  for (let rIdx = 0; rIdx < carillonRigs.length; rIdx++) {
    const rig = carillonRigs[rIdx];
    const leftX = rig.x - rig.width / 2 - 6;
    const rightX = rig.x + rig.width / 2 + 6;
    const topY = rig.y - rig.height;
    if (x >= leftX && x <= rightX && y >= topY - 4 && y <= rig.y + 4) {
      return rIdx;
    }
  }
  return null;
}

const tutorialAlignmentZone = { minX: 280, maxX: 330, y: 410 };

function isRigAligned(rig) {
  return rig.x >= tutorialAlignmentZone.minX && rig.x <= tutorialAlignmentZone.maxX;
}

function loadLevel(levelName) {
  currentLevel = levelName;
  gameState = "playing";
  transitionAlpha = 1.0;
  levelTime = 0;
  attempts += 1;
  lives = 3;
  hazardFlash = 0;
  chordBanner = null;
  recentNotes.length = 0;
  bellRipples.length = 0;
  calvingShards.length = 0;

  player.x = 110;
  player.y = 378;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.standingFloe = null;

  if (levelName === "tutorial") {
    carillonRigs[0].x = 210;
    carillonRigs[0].minX = 160;
    carillonRigs[0].maxX = 340;
    chords.forEach((c) => {
      c.completed = c.name !== "Tutorial Duet";
    });
    acousticGates[0].locked = true;
    acousticGates[0].openProgress = 0;
    acousticGates[0].targetOpen = 0;
    acousticGates[0].requiredChord = "Tutorial Duet";
    acousticGates[1].locked = false;
    acousticGates[1].openProgress = 1;
    acousticGates[1].targetOpen = 1;
  } else {
    carillonRigs[0].x = 165;
    carillonRigs[0].minX = 132;
    carillonRigs[0].maxX = 200;
    chords.forEach((c) => {
      c.completed = false;
    });
    acousticGates[0].locked = true;
    acousticGates[0].openProgress = 0;
    acousticGates[0].targetOpen = 0;
    acousticGates[0].requiredChord = "C Major Triad";
    acousticGates[1].locked = true;
    acousticGates[1].openProgress = 0;
    acousticGates[1].targetOpen = 0;
    acousticGates[1].requiredChord = "A Minor Fifth";
  } else if (levelName === "finale") {
    carillonRigs[0].x = 165;
    carillonRigs[0].minX = 132;
    carillonRigs[0].maxX = 200;
    chords.forEach((c) => {
      c.completed = c.name === "Tutorial Duet";
    });
    acousticGates[0].locked = true;
    acousticGates[0].openProgress = 0;
    acousticGates[0].targetOpen = 0;
    acousticGates[0].requiredChord = "C Major Triad";
    acousticGates[1].locked = true;
    acousticGates[1].openProgress = 0;
    acousticGates[1].targetOpen = 0;
    acousticGates[1].requiredChord = "Fjord Arpeggio";
  }
}

function resetGame() {
  loadLevel(currentLevel);
}

window.addEventListener("keydown", (e) => {
  keys[e.key] = true;

  if (gameState === "menu") {
    if (e.key === "1") loadLevel("tutorial");
    else if (e.key === "2") loadLevel("fjord");
    else if (e.key === "3") loadLevel("finale");
    return;
  }

  if (e.key === "p" || e.key === "P" || e.key === "Escape") {
    if (gameState === "playing") {
      gameState = "paused";
      return;
    } else if (gameState === "paused") {
      gameState = "playing";
      return;
    }
  }

  if ((e.key === "m" || e.key === "M") && gameState !== "playing") {
    gameState = "menu";
    transitionAlpha = 0.8;
    return;
  }

  if ((e.key === "r" || e.key === "R") && gameState !== "playing") {
    resetGame();
    return;
  }
  if ((e.key === "Enter" || e.key === "n" || e.key === "N") && gameState === "won") {
    if (currentLevel === "tutorial") {
      loadLevel("fjord");
      return;
    }
    if (currentLevel === "fjord") {
      loadLevel("finale");
      return;
    }
  }
  if (gameState !== "playing") return;

  if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
    player.standingFloe = null;
  } else if (e.key === "q" || e.key === "Q") {
    moveRig(selectedRigIndex, -10);
  } else if (e.key === "e" || e.key === "E") {
    moveRig(selectedRigIndex, 10);
  } else if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    strikeNearestBell();
  } else if (e.key === "Tab") {
    e.preventDefault();
    selectedRigIndex = (selectedRigIndex + 1) % carillonRigs.length;
    selectedBellIndex = 0;
  } else if (e.key >= "1" && e.key <= "5") {
    const num = parseInt(e.key, 10) - 1;
    let count = 0;
    for (let rIdx = 0; rIdx < carillonRigs.length; rIdx++) {
      for (let bIdx = 0; bIdx < carillonRigs[rIdx].bells.length; bIdx++) {
        if (count === num) {
          selectedRigIndex = rIdx;
          selectedBellIndex = bIdx;
          strikeBell(rIdx, bIdx);
          return;
        }
        count++;
      }
    }
  }
});

canvas.addEventListener("mousemove", (e) => {
  const pt = getCanvasPoint(e);
  if (draggingRigIndex !== null) {
    const rig = carillonRigs[draggingRigIndex];
    rig.x = Math.max(rig.minX, Math.min(rig.maxX, pt.x - dragOffsetX));
    canvas.style.cursor = "grabbing";
    return;
  }

  hoveredBell = findBellAt(pt.x, pt.y);
  if (hoveredBell) {
    canvas.style.cursor = "pointer";
  } else if (findRigFrameAt(pt.x, pt.y) !== null) {
    canvas.style.cursor = "grab";
  } else {
    canvas.style.cursor = "default";
  }
});

canvas.addEventListener("mousedown", (e) => {
  const pt = getCanvasPoint(e);
  const hit = findBellAt(pt.x, pt.y);
  if (hit) {
    selectedRigIndex = hit.rIdx;
    selectedBellIndex = hit.bIdx;
    strikeBell(hit.rIdx, hit.bIdx);
    return;
  }

  const rigIdx = findRigFrameAt(pt.x, pt.y);
  if (rigIdx !== null) {
    selectedRigIndex = rigIdx;
    selectedBellIndex = 0;
    draggingRigIndex = rigIdx;
    dragOffsetX = pt.x - carillonRigs[rigIdx].x;
    canvas.style.cursor = "grabbing";
  }
});

window.addEventListener("mouseup", () => {
  if (draggingRigIndex !== null) {
    draggingRigIndex = null;
    canvas.style.cursor = "default";
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.key] = false;
});

const snowflakes = Array.from({ length: 42 }, () => ({
  x: Math.random() * GAME_WIDTH,
  y: Math.random() * GAME_HEIGHT,
  r: 1 + Math.random() * 2,
  speedY: 16 + Math.random() * 24,
  drift: Math.random() * Math.PI * 2,
}));

function update(deltaTime) {
  if (gameState !== "playing") return;

  const dt = Math.min(deltaTime, 0.1);
  elapsedTime += dt;
  levelTime += dt;

  // Ambient temperature cycle (-18°C to +4°C), balanced per level
  const cyclePeriod = currentLevel === "finale" ? 14 : 20;
  temperatureState.norm = (Math.sin(elapsedTime * ((Math.PI * 2) / cyclePeriod)) + 1) * 0.5;
  temperatureState.celsius = Math.round(-18 + temperatureState.norm * 22);
  temperatureState.phase = temperatureState.norm >= 0.5 ? "Expansion" : "Contraction";

  if (noteDecayTimer > 0) {
    noteDecayTimer -= dt;
    if (noteDecayTimer <= 0) {
      recentNotes.length = 0;
    }
  }

  const floeSpeedScale = 0.65 + 0.7 * temperatureState.norm;
  const floeWidthScale = 0.85 + 0.3 * temperatureState.norm;

  for (const floe of floes) {
    floe.x += floe.speed * floeSpeedScale * dt;
    const targetDepress = player.onGround && player.standingFloe === floe ? 5 : 0;
    floe.depress = (floe.depress || 0) + (targetDepress - (floe.depress || 0)) * Math.min(1, dt * 10);
    floe.currentW = floe.w * floeWidthScale;
    floe.currentY = floe.y + Math.sin(elapsedTime * 1.6 + floe.phase) * 2 + floe.depress;
    if (floe.speed > 0 && floe.x - floe.currentW / 2 > GAME_WIDTH + 40) {
      floe.x = -floe.currentW / 2 - 40;
    } else if (floe.speed < 0 && floe.x + floe.currentW / 2 < -40) {
      floe.x = GAME_WIDTH + floe.currentW / 2 + 40;
    }
  }

  for (const flake of snowflakes) {
    flake.y += flake.speedY * dt;
    flake.x += Math.sin(elapsedTime * 1.3 + flake.drift) * 10 * dt;
    if (flake.y > GAME_HEIGHT + 4) {
      flake.y = -4;
      flake.x = Math.random() * GAME_WIDTH;
    }
  }

  for (const rig of carillonRigs) {
    for (const bell of rig.bells) {
      if (bell.ringTimer > 0) {
        bell.ringTimer = Math.max(0, bell.ringTimer - dt);
        bell.swing = Math.sin(bell.ringTimer * 18) * 0.22 * bell.ringTimer;
      } else {
        bell.swing = 0;
      }
    }
  }

  for (const gate of acousticGates) {
    if (gate.targetOpen && gate.openProgress < gate.targetOpen) {
      gate.openProgress = Math.min(1, gate.openProgress + dt * 1.8);
    }
  }

  for (let i = bellRipples.length - 1; i >= 0; i--) {
    const ripple = bellRipples[i];
    ripple.r += 90 * dt;
    ripple.alpha -= 0.9 * dt;
    if (ripple.alpha <= 0 || ripple.r >= ripple.maxR) {
      bellRipples.splice(i, 1);
    }
  }

  if (chordBanner) {
    chordBanner.timer -= dt;
    if (chordBanner.timer <= 0) {
      chordBanner = null;
    }
  }

  if (hazardFlash > 0) {
    hazardFlash = Math.max(0, hazardFlash - dt * 2.5);
  }

  // Move icebergs and trigger calving (disabled in controlled tutorial room)
  if (currentLevel !== "tutorial") {
    const finaleMult = currentLevel === "finale" ? 1.45 : 1.0;
    for (const berg of icebergs) {
      berg.x += berg.speed * floeSpeedScale * finaleMult * dt;
      if (berg.speed > 0 && berg.x - berg.w / 2 > GAME_WIDTH + 50) {
        berg.x = -berg.w / 2 - 50;
      } else if (berg.speed < 0 && berg.x + berg.w / 2 < -50) {
        berg.x = GAME_WIDTH + berg.w / 2 + 50;
      }

      berg.calveTimer -= dt * (0.7 + 0.6 * temperatureState.norm) * finaleMult;
      if (berg.calveTimer <= 0) {
        berg.calveTimer = 6 + Math.random() * 5;
        playIcebergCalveSound();
        calvingShards.push({
          x: berg.x + (Math.random() - 0.5) * berg.w * 0.5,
          y: berg.y - berg.h * 0.35,
          vx: (Math.random() - 0.5) * 45,
          vy: 30,
          size: 7 + Math.random() * 5,
        });
      }
    }
  }

  // Update calving ice shards
  for (let i = calvingShards.length - 1; i >= 0; i--) {
    const shard = calvingShards[i];
    shard.vy += 240 * dt;
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    if (shard.y > GAME_HEIGHT + 20) {
      calvingShards.splice(i, 1);
    }
  }

  // Update impact particles
  for (let i = impactParticles.length - 1; i >= 0; i--) {
    const pt = impactParticles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) {
      impactParticles.splice(i, 1);
    }
  }

  updatePlayer(dt);
}

function updatePlayer(dt) {
  const moveLeft = keys["ArrowLeft"] || keys["a"] || keys["A"];
  const moveRight = keys["ArrowRight"] || keys["d"] || keys["D"];
  const iceFriction = temperatureState.norm >= 0.5 ? 0.88 : 0.82;

  if (moveLeft && !moveRight) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (moveRight && !moveLeft) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= iceFriction;
    if (Math.abs(player.vx) < 4) player.vx = 0;
  }

  // Carry player with the glacier floe they are standing on
  if (player.onGround && player.standingFloe) {
    const floeSpeedScale = 0.65 + 0.7 * temperatureState.norm;
    player.x += player.standingFloe.speed * floeSpeedScale * dt;
  }

  // Horizontal movement + acoustic gate collision
  player.x += player.vx * dt;
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.w, player.x));

  for (const gate of acousticGates) {
    if (gate.openProgress < 0.7) {
      const overlapsY = player.y + player.h > gate.y && player.y < gate.y + gate.h;
      const overlapsX = player.x + player.w > gate.x && player.x < gate.x + gate.w;
      if (overlapsX && overlapsY) {
        if (player.vx > 0) {
          player.x = gate.x - player.w;
        } else if (player.vx < 0) {
          player.x = gate.x + gate.w;
        }
      }
    }
  }

  // Gravity & vertical movement (adjusted by temperature cycle, capped to prevent tunneling)
  const prevBottom = player.y + player.h;
  const tempGravity = player.gravity * (0.92 + 0.16 * temperatureState.norm);
  player.vy = Math.min(520, player.vy + tempGravity * dt);
  player.y += player.vy * dt;
  player.onGround = false;
  player.standingFloe = null;

  // Landing on glacier platforms
  if (player.vy >= 0) {
    for (const p of platforms) {
      const withinX = player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4;
      if (withinX && prevBottom <= p.y + 6 && player.y + player.h >= p.y) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  // Landing on drifting glacier floes (using synced currentY & currentW)
  if (!player.onGround && player.vy >= 0) {
    for (const floe of floes) {
      const floeTop = floe.currentY ?? floe.y;
      const halfW = (floe.currentW ?? floe.w) / 2;
      const floeLeft = floe.x - halfW;
      const floeRight = floe.x + halfW;
      const withinX = player.x + player.w > floeLeft + 4 && player.x < floeRight - 4;

      if (withinX && prevBottom <= floeTop + 8 && player.y + player.h >= floeTop) {
        player.y = floeTop - player.h;
        player.vy = 0;
        player.onGround = true;
        player.standingFloe = floe;
        break;
      }
    }
  }

  // Environmental hazard detection: calving shards & iceberg collisions
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;

  for (let i = calvingShards.length - 1; i >= 0; i--) {
    const shard = calvingShards[i];
    if (Math.hypot(px - shard.x, py - shard.y) < shard.size + 11) {
      calvingShards.splice(i, 1);
      triggerHazardRespawn();
      return;
    }
  }

  for (const berg of icebergs) {
    const withinX = player.x + player.w > berg.x - berg.w * 0.35 && player.x < berg.x + berg.w * 0.35;
    const withinY = player.y + player.h > berg.y - berg.h * 0.7 && player.y < berg.y;
    if (withinX && withinY) {
      triggerHazardRespawn();
      return;
    }
  }

  // Respawn if fallen into the frozen water
  if (player.y > GAME_HEIGHT + 20) {
    triggerHazardRespawn();
  }
}

function triggerHazardRespawn() {
  hazardFlash = 0.65;
  playHazardSound();
  for (let p = 0; p < 14; p++) {
    impactParticles.push({
      x: player.x + player.w / 2,
      y: player.y + player.h / 2,
      vx: (Math.random() - 0.5) * 160,
      vy: (Math.random() - 0.5) * 160,
      life: 0.6,
      color: "#ffb3b3",
    });
  }
  lives -= 1;
  if (lives <= 0) {
    lives = 0;
    failures += 1;
    gameState = "lost";
    return;
  }
  player.x = 110;
  player.y = 378;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.standingFloe = null;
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
  const widthScale = 0.85 + 0.3 * temperatureState.norm;

  for (const floe of floes) {
    const bob = Math.sin(elapsedTime * 1.6 + floe.phase) * 2;
    const w = floe.w * widthScale;
    const x = floe.x - w / 2;
    const y = floe.y + bob;

    // Submerged ice shadow/facet
    ctx.fillStyle = "#6ca6c4";
    ctx.beginPath();
    ctx.moveTo(x + 6, y + floe.h * 0.45);
    ctx.lineTo(x + w - 6, y + floe.h * 0.45);
    ctx.lineTo(x + w - 14, y + floe.h);
    ctx.lineTo(x + 14, y + floe.h);
    ctx.closePath();
    ctx.fill();

    // Snow-topped floe surface
    ctx.fillStyle = "#eaf6fc";
    ctx.beginPath();
    ctx.moveTo(x, y + floe.h * 0.45);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + w - 14, y + 2);
    ctx.lineTo(x + w, y + floe.h * 0.45);
    ctx.lineTo(x + w - 10, y + floe.h * 0.62);
    ctx.lineTo(x + 10, y + floe.h * 0.62);
    ctx.closePath();
    ctx.fill();
  }
}

function drawIcebergs() {
  for (const berg of icebergs) {
    const floatY = berg.y + Math.sin(elapsedTime * 1.1 + berg.x * 0.02) * 2.5;
    const isWarning = currentLevel !== "tutorial" && berg.calveTimer < 1.2;

    // Lit left facet
    ctx.fillStyle = "#d9effa";
    ctx.beginPath();
    ctx.moveTo(berg.x - berg.w * 0.5, floatY);
    ctx.lineTo(berg.x - berg.w * 0.12, floatY - berg.h);
    ctx.lineTo(berg.x + berg.w * 0.08, floatY - berg.h * 0.65);
    ctx.lineTo(berg.x, floatY);
    ctx.closePath();
    ctx.fill();

    // Shaded right facet
    ctx.fillStyle = "#7cb0cc";
    ctx.beginPath();
    ctx.moveTo(berg.x, floatY);
    ctx.lineTo(berg.x + berg.w * 0.08, floatY - berg.h * 0.65);
    ctx.lineTo(berg.x + berg.w * 0.28, floatY - berg.h * 0.82);
    ctx.lineTo(berg.x + berg.w * 0.5, floatY);
    ctx.closePath();
    ctx.fill();

    // Pre-calving warning indicator
    if (isWarning) {
      const pulse = 0.5 + Math.sin(elapsedTime * 16) * 0.5;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 107, 107, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(berg.x - 4, floatY - berg.h * 0.6);
      ctx.lineTo(berg.x + 6, floatY - berg.h * 0.2);
      ctx.stroke();

      ctx.fillStyle = "#ffb3b3";
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", berg.x, floatY - berg.h - 8);
      ctx.restore();
    }
  }
}

function drawPlatforms() {
  for (const p of platforms) {
    // Ice underside
    ctx.fillStyle = "#5b96b5";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 8);
    ctx.lineTo(p.x + p.w, p.y + 8);
    ctx.lineTo(p.x + p.w - 14, p.y + p.h);
    ctx.lineTo(p.x + 14, p.y + p.h);
    ctx.closePath();
    ctx.fill();

    // Snow-capped top surface
    ctx.fillStyle = "#edf8fe";
    ctx.fillRect(p.x, p.y, p.w, 10);

    ctx.fillStyle = "#b8dfef";
    ctx.fillRect(p.x, p.y + 8, p.w, 4);
  }
}

function drawCarillonRigs() {
  for (const rig of carillonRigs) {
    if (rig.finaleOnly && currentLevel !== "finale") continue;
    const leftX = rig.x - rig.width / 2;
    const rightX = rig.x + rig.width / 2;
    const topY = rig.y - rig.height;

    // Timber posts and crossbeam
    ctx.strokeStyle = "#4b382a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(leftX, rig.y);
    ctx.lineTo(leftX + 6, topY);
    ctx.moveTo(rightX, rig.y);
    ctx.lineTo(rightX - 6, topY);
    ctx.moveTo(leftX - 4, topY + 6);
    ctx.lineTo(rightX + 4, topY + 6);
    ctx.stroke();

    // Interactive drag handle indicator on crossbeam
    ctx.fillStyle = "#7de2ff";
    ctx.beginPath();
    ctx.arc(rig.x, topY + 6, 4, 0, Math.PI * 2);
    ctx.fill();

    // Tuned bells
    for (let bIdx = 0; bIdx < rig.bells.length; bIdx++) {
      const bell = rig.bells[bIdx];
      const rIdx = carillonRigs.indexOf(rig);
      const isSelected = rIdx === selectedRigIndex && bIdx === selectedBellIndex;
      const isHovered = hoveredBell && hoveredBell.rIdx === rIdx && hoveredBell.bIdx === bIdx;
      const bx = rig.x + bell.offsetX;
      const by = topY + 8;

      if (isSelected || isHovered) {
        ctx.save();
        ctx.strokeStyle = isSelected ? "#7de2ff" : "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.beginPath();
        ctx.arc(bx, by + 14 + bell.size * 0.6, bell.size + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(bell.swing);

      // Hanging rope
      ctx.strokeStyle = "#2b2119";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 14);
      ctx.stroke();

      // Bell body
      ctx.fillStyle = bell.color;
      ctx.beginPath();
      ctx.moveTo(-bell.size * 0.45, 14);
      ctx.lineTo(bell.size * 0.45, 14);
      ctx.lineTo(bell.size * 0.72, 14 + bell.size * 1.15);
      ctx.lineTo(-bell.size * 0.72, 14 + bell.size * 1.15);
      ctx.closePath();
      ctx.fill();

      // Bell rim highlight
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(-bell.size * 0.75, 14 + bell.size * 1.05, bell.size * 1.5, 3);

      // Note label
      ctx.fillStyle = "#e6f2fa";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(bell.note, 0, 14 + bell.size * 1.15 + 14);

      ctx.restore();
    }
  }
}

function drawAcousticGates() {
  for (const gate of acousticGates) {
    const shimmer = 0.45 + Math.sin(elapsedTime * 3) * 0.15;
    const openOffset = gate.openProgress * (gate.h * 0.92);

    // Crystalline gate pillars
    ctx.fillStyle = gate.locked ? "#88cbe8" : "#ebd07a";
    ctx.fillRect(gate.x, gate.y, 4, gate.h);
    ctx.fillRect(gate.x + gate.w - 4, gate.y, 4, gate.h);

    // Harmonic energy barrier (slides upward and fades as it opens)
    if (gate.openProgress < 0.99) {
      ctx.fillStyle = `rgba(125, 226, 255, ${shimmer * (1 - gate.openProgress)})`;
      ctx.fillRect(gate.x + 4, gate.y + openOffset, gate.w - 8, gate.h - openOffset);
    }

    // Lock / chord status badge
    ctx.fillStyle = "#14263b";
    ctx.beginPath();
    ctx.arc(gate.x + gate.w / 2, gate.y - 12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gate.locked ? "#7de2ff" : "#ebd07a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = gate.locked ? "#e6f7ff" : "#fff3c4";
    ctx.font = "bold 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(gate.locked ? "🔒" : "✓", gate.x + gate.w / 2, gate.y - 12);
    ctx.textBaseline = "alphabetic";
  }
}

function drawSnow() {
  ctx.fillStyle = "rgba(240, 248, 255, 0.75)";
  for (const flake of snowflakes) {
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  const cx = player.x + player.w / 2;

  // Cloak / body
  ctx.fillStyle = "#1f3a52";
  ctx.beginPath();
  ctx.moveTo(cx - 10, player.y + player.h);
  ctx.lineTo(cx - 7, player.y + 10);
  ctx.lineTo(cx + 7, player.y + 10);
  ctx.lineTo(cx + 10, player.y + player.h);
  ctx.closePath();
  ctx.fill();

  // Scarf
  ctx.fillStyle = "#d96b43";
  ctx.fillRect(cx - 7, player.y + 10, 14, 4);

  // Hood / head
  ctx.fillStyle = "#e8d5c4";
  ctx.beginPath();
  ctx.arc(cx, player.y + 6, 6, 0, Math.PI * 2);
  ctx.fill();

  // Bell-ringer mallet in facing direction
  ctx.strokeStyle = "#d4a84f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + player.facing * 5, player.y + 18);
  ctx.lineTo(cx + player.facing * 14, player.y + 13);
  ctx.stroke();
}

function drawTemperatureEffects() {
  if (temperatureState.norm < 0.45) {
    // Frost vignette during contraction phase
    const frostAlpha = (0.45 - temperatureState.norm) * 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(186, 230, 253, ${frostAlpha})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.restore();
  } else if (temperatureState.norm > 0.55) {
    // Subtle meltwater shimmer on floes during expansion phase
    const meltAlpha = (temperatureState.norm - 0.55) * 0.6;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 243, 196, ${meltAlpha})`;
    ctx.lineWidth = 1.5;
    for (const floe of floes) {
      const w = floe.currentW ?? floe.w;
      const y = floe.currentY ?? floe.y;
      ctx.beginPath();
      ctx.moveTo(floe.x - w * 0.35, y + floe.h * 0.68);
      ctx.lineTo(floe.x + w * 0.35, y + floe.h * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawHUD() {
  const selectedBell = carillonRigs[selectedRigIndex]?.bells[selectedBellIndex];
  const noteText = selectedBell ? `${selectedBell.note} (${Math.round(selectedBell.freq)}Hz)` : "-";
  const completedCount = chords.filter((c) => c.completed).length;
  const levelLabel =
    currentLevel === "tutorial" ? "Tutorial" : currentLevel === "fjord" ? "Fjord Channel" : "Fjord Finale";
  const pendingGates = acousticGates.filter((g) => g.locked).map((g) => g.requiredChord);
  const objectiveText = pendingGates.length > 0 ? `Unlock: ${pendingGates.join(", ")}` : "All Gates Open!";
  const recentText = recentNotes.length > 0 ? recentNotes.join(" → ") : "—";

  ctx.fillStyle = "rgba(13, 22, 34, 0.78)";
  ctx.fillRect(14, 12, GAME_WIDTH - 28, 44);
  ctx.strokeStyle = "rgba(125, 226, 255, 0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 12, GAME_WIDTH - 28, 44);

  ctx.fillStyle = "#e6f2fa";
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Level: ${levelLabel}  |  Objective: ${objectiveText}  |  Lives: ${lives}  |  ${temperatureState.celsius}°C (${temperatureState.phase})`,
    24,
    25
  );
  ctx.fillStyle = "#bae6fd";
  ctx.fillText(
    `Bell: ${noteText}  |  Chords: ${completedCount}/${chords.length}  |  Recent: ${recentText}`,
    24,
    43
  );

  // Temperature transition bar (Contraction -> Expansion)
  const barX = GAME_WIDTH - 160;
  const barY = 24;
  const barW = 128;
  const barH = 8;
  const tempGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  tempGrad.addColorStop(0, "#7de2ff");
  tempGrad.addColorStop(1, "#ebd07a");
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = tempGrad;
  ctx.fillRect(barX, barY, barW * temperatureState.norm, barH);
  ctx.strokeStyle = "rgba(230, 242, 250, 0.5)";
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.textBaseline = "alphabetic";

  if (chordBanner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, chordBanner.timer);
    ctx.fillStyle = "rgba(20, 38, 59, 0.88)";
    ctx.fillRect(GAME_WIDTH / 2 - 170, 58, 340, 36);
    ctx.strokeStyle = "#ebd07a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GAME_WIDTH / 2 - 170, 58, 340, 36);

    ctx.fillStyle = "#fff3c4";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(chordBanner.text, GAME_WIDTH / 2, 76);
    ctx.restore();
  }
}

function drawBellRipples() {
  for (const ripple of bellRipples) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ripple.alpha);
    ctx.strokeStyle = "#fff3c4";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, ripple.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fff3c4";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ripple.note, ripple.x, ripple.y - ripple.r - 6);
    ctx.restore();
  }
}

function drawCalvingShards() {
  for (const shard of calvingShards) {
    ctx.fillStyle = "#bfe8fc";
    ctx.beginPath();
    ctx.moveTo(shard.x, shard.y - shard.size);
    ctx.lineTo(shard.x + shard.size * 0.85, shard.y + shard.size * 0.6);
    ctx.lineTo(shard.x - shard.size * 0.85, shard.y + shard.size * 0.6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawMenu() {
  ctx.fillStyle = "rgba(10, 18, 28, 0.78)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = "#fff3c4";
  ctx.font = "bold 42px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FJORD CARILLON", GAME_WIDTH / 2, 165);

  ctx.fillStyle = "#bae6fd";
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText("Select a Level to Begin", GAME_WIDTH / 2, 210);

  const options = [
    "[1]  Tutorial — Carillon Alignment & Duet",
    "[2]  Fjord Channel — Calving Icebergs & Chords",
    "[3]  Fjord Finale — High-Pressure Resonance",
  ];
  options.forEach((label, idx) => {
    const y = 265 + idx * 48;
    ctx.fillStyle = "rgba(20, 38, 59, 0.88)";
    ctx.fillRect(GAME_WIDTH / 2 - 200, y - 18, 400, 36);
    ctx.strokeStyle = "#7de2ff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(GAME_WIDTH / 2 - 200, y - 18, 400, 36);

    ctx.fillStyle = "#e6f2fa";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText(label, GAME_WIDTH / 2, y);
  });
  ctx.textBaseline = "alphabetic";
}

function drawStateOverlay() {
  if (gameState === "menu") {
    drawMenu();
    return;
  }
  if (gameState === "playing") return;

  ctx.fillStyle = "rgba(10, 18, 28, 0.72)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  if (gameState === "paused") {
    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Paused", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);
    ctx.fillStyle = "#e6f2fa";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText("Press [P] or [Esc] to Resume  ·  [M] Main Menu", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24);
    ctx.textBaseline = "alphabetic";
    return;
  }

  const isWin = gameState === "won";
  ctx.fillStyle = isWin ? "#fff3c4" : "#ffb3b3";
  ctx.font = "bold 32px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    isWin ? "Fjord Resonated — Level Complete!" : "Frozen in the Fjord — Level Failed",
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2 - 20
  );

  ctx.fillStyle = "#e6f2fa";
  ctx.font = "14px system-ui, sans-serif";
  const completedNames = chords.filter((c) => c.completed).map((c) => c.name).join(", ") || "None";
  ctx.fillText(
    `Time: ${levelTime.toFixed(1)}s  |  Attempts: ${attempts}  |  Failures: ${failures}`,
    GAME_WIDTH / 2,
    GAME_HEIGHT / 2 + 12
  );
  ctx.fillStyle = "#bae6fd";
  ctx.fillText(`Chords: ${completedNames}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 36);

  ctx.fillStyle = "#e6f2fa";
  ctx.font = "15px system-ui, sans-serif";
  if (isWin && currentLevel === "tutorial") {
    ctx.fillText(
      "Tutorial Complete! Press [Enter] for Fjord Channel  ·  [R] Replay",
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 68
    );
  } else if (isWin && currentLevel === "fjord") {
    ctx.fillText(
      "Fjord Cleared! Press [Enter] for High-Pressure Finale  ·  [R] Replay",
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 68
    );
  } else {
    ctx.fillText("Press [R] to Restart  ·  [M] Main Menu", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 68);
  }
  ctx.textBaseline = "alphabetic";
}

function drawTutorialAlignmentZone() {
  if (currentLevel !== "tutorial") return;
  const aligned = isRigAligned(carillonRigs[0]);
  const w = tutorialAlignmentZone.maxX - tutorialAlignmentZone.minX;

  ctx.save();
  ctx.fillStyle = aligned ? "rgba(235, 208, 122, 0.25)" : "rgba(125, 226, 255, 0.18)";
  ctx.fillRect(tutorialAlignmentZone.minX, tutorialAlignmentZone.y - 6, w, 10);
  ctx.strokeStyle = aligned ? "#ebd07a" : "#7de2ff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tutorialAlignmentZone.minX, tutorialAlignmentZone.y - 6, w, 10);

  ctx.fillStyle = aligned ? "#fff3c4" : "#bae6fd";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    aligned ? "Aligned! Play C4 → E4" : "Slide Rig Here [Q/E]",
    tutorialAlignmentZone.minX + w / 2,
    tutorialAlignmentZone.y - 12
  );
  ctx.restore();
}

function drawTutorialGuide() {
  if (currentLevel !== "tutorial" || gameState !== "playing") return;

  const aligned = isRigAligned(carillonRigs[0]);
  const guideText = !aligned
    ? "Step 1: Slide the Carillon Rig into the glowing zone ([Q/E] or drag)."
    : "Step 2: Strike tuned bells ([Space] or Click) in order C4 → E4 to unlock the gate! (Watch °C cycles)";

  ctx.save();
  ctx.fillStyle = "rgba(13, 22, 34, 0.82)";
  ctx.fillRect(GAME_WIDTH / 2 - 330, 56, 660, 32);
  ctx.strokeStyle = aligned ? "#ebd07a" : "#7de2ff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(GAME_WIDTH / 2 - 330, 56, 660, 32);

  ctx.fillStyle = aligned ? "#fff3c4" : "#e6f7ff";
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(guideText, GAME_WIDTH / 2, 72);
  ctx.restore();
}

function drawImpactParticles() {
  for (const pt of impactParticles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life * 1.4);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function draw() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawSky();
  drawMountains();
  drawIcebergs();
  drawFrozenWater();
  drawGlacierFloes();
  drawPlatforms();
  drawTutorialAlignmentZone();
  drawCarillonRigs();
  drawBellRipples();
  drawAcousticGates();
  drawCalvingShards();
  drawImpactParticles();
  drawPlayer();
  drawSnow();
  drawTemperatureEffects();
  drawHUD();
  drawTutorialGuide();

  if (hazardFlash > 0) {
    ctx.fillStyle = `rgba(220, 60, 60, ${hazardFlash * 0.35})`;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  drawStateOverlay();

  if (transitionAlpha > 0) {
    ctx.fillStyle = `rgba(10, 18, 28, ${transitionAlpha})`;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }
}

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }
  const deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  if (transitionAlpha > 0) {
    transitionAlpha = Math.max(0, transitionAlpha - Math.min(deltaTime, 0.1) * 2.2);
  }

  update(deltaTime);
  draw();

  gameState = "menu";
requestAnimationFrame(gameLoop);
}

gameState = "menu";
requestAnimationFrame(gameLoop);
