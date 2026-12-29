class Bell {
  constructor(offsetX, offsetY, size, note) {
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.size = size;
    this.note = note;

    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.angularVelocity = 0;
    this.ringTimer = 0;
    this.vibrationTimer = 0;
    this.ripples = [];

    // Tuning / alignment state (cents offset from target pitch, -50 to +50)
    const sign = Math.random() > 0.5 ? 1 : -1;
    this.tuningOffset = sign * (15 + Math.round(Math.random() * 25));
  }

  getAlignmentAccuracy() {
    return Math.max(0, 1 - Math.abs(this.tuningOffset) / 50);
  }

  isAligned() {
    return Math.abs(this.tuningOffset) <= 4;
  }

  getFrequency(audio) {
    const base = (audio && audio.noteFrequencies[this.note]) || 329.63;
    return base * Math.pow(2, this.tuningOffset / 1200);
  }

  strike(impactForce = 4.5, direction = 1, audio = null) {
    this.angularVelocity += direction * impactForce;
    this.ringTimer = 1.0;
    this.vibrationTimer = 0.65;
    this.ripples.push({ radius: this.size * 0.6, alpha: 0.85 });

    if (audio) {
      audio.playBell(this.note, this.tuningOffset, impactForce);
    }
  }

  update(dt, rigX, rigY) {
    this.x = rigX + this.offsetX;
    this.y = rigY + this.offsetY;

    // Pendulum swing physics
    const restoring = -18 * Math.sin(this.angle);
    this.angularVelocity += restoring * dt;
    this.angularVelocity *= Math.max(0, 1 - 1.8 * dt);
    this.angle += this.angularVelocity * dt;

    if (this.ringTimer > 0) {
      this.ringTimer = Math.max(0, this.ringTimer - dt * 1.4);
    }
    if (this.vibrationTimer > 0) {
      this.vibrationTimer = Math.max(0, this.vibrationTimer - dt);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].radius += 42 * dt;
      this.ripples[i].alpha -= 0.75 * dt;
      if (this.ripples[i].alpha <= 0) {
        this.ripples.splice(i, 1);
      }
    }
  }

  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - (this.y + this.size * 0.4);
    return dx * dx + dy * dy <= (this.size + 6) * (this.size + 6);
  }

  render(ctx) {
    // Expanding sound-wave ripples
    for (const ripple of this.ripples) {
      ctx.beginPath();
      ctx.arc(this.x, this.y + this.size * 0.45, ripple.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${ripple.alpha.toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.save();
    const vibX = this.vibrationTimer > 0 ? Math.sin(this.vibrationTimer * 95) * 1.8 * this.vibrationTimer : 0;
    ctx.translate(this.x + vibX, this.y);
    ctx.rotate(this.angle);

    // Bell yoke
    ctx.fillStyle = "#475569";
    ctx.fillRect(-this.size * 0.35, -3, this.size * 0.7, 5);

    // Bell body
    const s = this.size;
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, 0);
    ctx.quadraticCurveTo(-s * 0.35, s * 0.55, -s * 0.55, s * 0.85);
    ctx.lineTo(s * 0.55, s * 0.85);
    ctx.quadraticCurveTo(s * 0.35, s * 0.55, s * 0.25, 0);
    ctx.closePath();

    ctx.fillStyle = this.ringTimer > 0 ? "#fbbf24" : "#d97706";
    ctx.fill();
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Clapper
    ctx.beginPath();
    ctx.arc(0, s * 0.9, s * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "#1e293b";
    ctx.fill();

    ctx.restore();
  }
}

class CarillonRig {
  constructor(floe, notes) {
    this.floe = floe;
    this.width = Math.min(floe.width * 0.72, 76);
    this.height = 54;
    this.bells = [];

    const count = notes.length;
    const spacing = this.width / (count + 1);
    for (let i = 0; i < count; i++) {
      const offsetX = -this.width * 0.5 + spacing * (i + 1);
      const size = 11 + (count - i) * 1.5;
      this.bells.push(new Bell(offsetX, -this.height + 12, size, notes[i]));
    }
  }

  update(dt, input, player, selectedBell = null, audio = null, onStrike = null) {
    const rigX = this.floe.x;
    const rigY = this.floe.y - this.floe.height * 0.35;

    for (const bell of this.bells) {
      bell.update(dt, rigX, rigY);

      let impactForce = 0;
      let strikeDir = 1;

      // 1. Mouse click strike
      if (input.mouse.justPressed && bell.containsPoint(input.mouse.x, input.mouse.y)) {
        impactForce = 5.5;
        strikeDir = input.mouse.x < bell.x ? 1 : -1;
      }

      // 2. Keyboard strike on selected bell (F or Enter)
      if (
        bell === selectedBell &&
        (input.wasKeyJustPressed("KeyF") || input.wasKeyJustPressed("Enter"))
      ) {
        impactForce = 5.2;
        strikeDir = Math.random() > 0.5 ? 1 : -1;
      }

      // 3. Player collision strike
      const dx = player.x - bell.x;
      const dy = player.y - (bell.y + bell.size * 0.45);
      const hitDist = player.radius + bell.size * 0.55;
      if (dx * dx + dy * dy < hitDist * hitDist && bell.ringTimer < 0.7) {
        const playerSpeed = Math.hypot(player.vx, player.vy);
        impactForce = Math.max(3.5, Math.min(8.0, playerSpeed / 45));
        strikeDir = player.vx >= 0 ? 1 : -1;
      }

      if (impactForce > 0) {
        bell.strike(impactForce, strikeDir, audio);
        if (onStrike) onStrike(bell);
        // Apply recoil force to host glacier floe
        this.floe.vy += (impactForce * 18) / this.floe.mass;
        this.floe.vx += (strikeDir * impactForce * 14) / this.floe.mass;
      }
    }
  }

  render(ctx) {
    const x = this.floe.x;
    const y = this.floe.y - this.floe.height * 0.35;
    const halfW = this.width * 0.5;
    const h = this.height;

    // Mechanical supports (posts, crossbeam, diagonal braces)
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - halfW, y);
    ctx.lineTo(x - halfW * 0.82, y - h);
    ctx.moveTo(x + halfW, y);
    ctx.lineTo(x + halfW * 0.82, y - h);
    ctx.moveTo(x - halfW * 0.92, y - h + 10);
    ctx.lineTo(x + halfW * 0.92, y - h + 10);
    ctx.stroke();

    // Diagonal bracing
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - halfW, y);
    ctx.lineTo(x - halfW * 0.45, y - h + 10);
    ctx.moveTo(x + halfW, y);
    ctx.lineTo(x + halfW * 0.45, y - h + 10);
    ctx.stroke();

    for (const bell of this.bells) {
      bell.render(ctx);
    }
  }
}

class CarillonManager {
  constructor(floes) {
    this.rigs = [];
    this.setLevel(floes, 1);
  }

  setLevel(floes, level) {
    const noteSets = [
      ["C4", "E4", "G4"],
      ["D4", "F#4", "A4"],
      ["E4", "G#4", "B4"]
    ];
    const sorted = [...floes].sort((a, b) => b.width - a.width);
    const selected = level >= 2
      ? [sorted[0], sorted[2], sorted[4]].filter(Boolean)
      : sorted.slice(0, 3);
    this.rigs = selected.map((floe, idx) => new CarillonRig(floe, noteSets[idx % noteSets.length]));
  }

  update(dt, input, player, selectedBell = null, audio = null, onStrike = null) {
    // Multi-bell rig coordination (keys 1, 2, 3 strike all bells on that rig)
    const rigKeys = ["Digit1", "Digit2", "Digit3"];
    for (let i = 0; i < this.rigs.length; i++) {
      if (input.wasKeyJustPressed(rigKeys[i])) {
        for (const bell of this.rigs[i].bells) {
          bell.strike(5.0, 1, audio);
          if (onStrike) onStrike(bell);
        }
        this.rigs[i].floe.vy += 28 / this.rigs[i].floe.mass;
      }
    }

    for (const rig of this.rigs) {
      rig.update(dt, input, player, selectedBell, audio, onStrike);
    }
  }

  render(ctx) {
    for (const rig of this.rigs) {
      rig.render(ctx);
    }
  }
}
