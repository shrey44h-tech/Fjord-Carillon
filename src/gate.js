class AcousticGate {
  constructor(x, y, height, requiredChord) {
    this.x = x;
    this.y = y;
    this.width = 22;
    this.height = height;
    this.requiredChord = requiredChord;

    this.isLocked = true;
    this.openProgress = 0; // 0 = closed, 1 = fully open
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  unlock() {
    this.isLocked = false;
  }

  update(dt, player) {
    this.pulsePhase += dt * 3;

    if (!this.isLocked && this.openProgress < 1) {
      this.openProgress = Math.min(1, this.openProgress + dt * 1.4);
    }

    // Block player passage while gate is locked / mostly closed
    if (this.openProgress < 0.85) {
      this._resolvePlayerCollision(player);
    }
  }

  _resolvePlayerCollision(player) {
    const halfW = this.width * 0.5;
    const closestX = Math.max(this.x - halfW, Math.min(player.x, this.x + halfW));
    const closestY = Math.max(this.y, Math.min(player.y, this.y + this.height));

    const dx = player.x - closestX;
    const dy = player.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < player.radius * player.radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = player.radius - dist;

      player.x += nx * overlap;
      player.y += ny * overlap;

      const velAlongNormal = player.vx * nx + player.vy * ny;
      if (velAlongNormal < 0) {
        player.vx -= (1 + player.restitution) * velAlongNormal * nx;
        player.vy -= (1 + player.restitution) * velAlongNormal * ny;
      }
    }
  }

  render(ctx) {
    ctx.save();
    const halfW = this.width * 0.5;

    // Stone/ice gate pillars
    ctx.fillStyle = "#334155";
    ctx.fillRect(this.x - halfW - 4, this.y - 8, this.width + 8, 10);
    ctx.fillRect(this.x - halfW - 4, this.y + this.height - 2, this.width + 8, 10);

    // Retracting acoustic barrier
    const visibleHeight = this.height * (1 - this.openProgress);
    if (visibleHeight > 1) {
      const pulse = 0.55 + 0.25 * Math.sin(this.pulsePhase);
      ctx.fillStyle = this.isLocked
        ? `rgba(56, 189, 248, ${pulse * 0.45})`
        : `rgba(52, 211, 153, ${pulse * 0.45})`;
      ctx.fillRect(this.x - halfW * 0.5, this.y, halfW, visibleHeight);

      ctx.strokeStyle = this.isLocked ? "#38bdf8" : "#34d399";
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x - halfW * 0.5, this.y, halfW, visibleHeight);
    }

    // Chord label above gate
    ctx.fillStyle = this.isLocked ? "#bae6fd" : "#6ee7b7";
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      this.isLocked ? `LOCKED: ${this.requiredChord}` : "OPEN",
      this.x,
      this.y - 14
    );
    ctx.restore();
  }
}

class GateManager {
  constructor(width, waterLine) {
    this.width = width;
    this.waterLine = waterLine;
    this.gates = [];
    this.setLevel(1);
  }

  setLevel(level) {
    this.gates = [
      new AcousticGate(this.width - 210, this.waterLine - 95, 95, "C Major"),
      new AcousticGate(this.width - 130, this.waterLine - 95, 95, "D Major"),
      new AcousticGate(this.width - 50, this.waterLine - 95, 95, "E Major")
    ];
    if (level >= 2) {
      this.gates.push(
        new AcousticGate(this.width - 290, this.waterLine - 95, 95, "Fjord Resonance")
      );
    }
  }

  unlockByChord(chordName) {
    for (const gate of this.gates) {
      if (gate.requiredChord === chordName) {
        gate.unlock();
      }
    }
  }

  update(dt, player) {
    for (const gate of this.gates) {
      gate.update(dt, player);
    }
  }

  render(ctx) {
    for (const gate of this.gates) {
      gate.render(ctx);
    }
  }
}
