class IceFloe {
  constructor(x, y, width, height, depth) {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.baseWidth = width;
    this.baseHeight = height;
    this.width = width;
    this.height = height;
    this.depth = depth;

    // Mass and movement properties
    this.baseMass = (width * height) / 180;
    this.mass = this.baseMass;
    this.vx = (8 + depth * 12) * (Math.random() > 0.3 ? 1 : -0.5);
    this.vy = 0;
    this.maxSpeed = 140;
    this.restitution = 0.55;

    // Floating, drifting, and friction
    this.waterFriction = 1.6;
    this.buoyancyStiffness = 14;
    this.buoyancyDamping = 3.5;
    this.currentSpeed = 10 + depth * 14;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.bobAmplitude = 2.5 + depth * 1.5;
  }

  applyTemperature(scaleFactor, ambientTemp) {
    this.width = this.baseWidth * scaleFactor;
    this.height = this.baseHeight * scaleFactor;
    this.mass = this.baseMass * scaleFactor * scaleFactor;
    // Colder water increases drag slightly; contraction speeds up drift
    this.waterFriction = ambientTemp <= 0 ? 1.85 : 1.25;
    this.bobAmplitude = ambientTemp > 0 ? (3.5 + this.depth * 2.0) : (2.0 + this.depth * 1.2);
    // Shift glacier position slightly upward during expansion
    const expansionShift = ambientTemp <= 0 ? -4 * (scaleFactor - 1) * 4 : 3 * (1 - scaleFactor) * 4;
    this.y += expansionShift * 0.02;
  }

  update(dt, time, screenWidth) {
    // 1. Floating & drifting mechanics (buoyancy + current)
    const targetY = this.baseY + Math.sin(time * 1.6 + this.bobPhase) * this.bobAmplitude;
    const displacementY = targetY - this.y;
    const buoyancyForceY = displacementY * this.buoyancyStiffness * this.mass - this.vy * this.buoyancyDamping * this.mass;

    const currentForceX = (this.currentSpeed - this.vx) * 0.8 * this.mass;

    // 2. Momentum & friction
    this.vx += (currentForceX / this.mass) * dt;
    this.vy += (buoyancyForceY / this.mass) * dt;

    const damping = Math.max(0, 1 - this.waterFriction * 0.25 * dt);
    this.vx *= damping;
    this.vy *= damping;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      const scale = this.maxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Wrap horizontally across the fjord
    if (this.x - this.width * 0.6 > screenWidth) {
      this.x = -this.width * 0.6;
    } else if (this.x + this.width * 0.6 < 0) {
      this.x = screenWidth + this.width * 0.6;
    }
  }

  render(ctx) {
    const x = this.x;
    const y = this.y;
    const w = this.width;
    const h = this.height;

    // Submerged ice shadow
    ctx.fillStyle = "rgba(14, 116, 144, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.45, w * 0.52, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ice floe top polygon
    ctx.fillStyle = "#dbeafe";
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x - w * 0.3, y - h * 0.55);
    ctx.lineTo(x + w * 0.25, y - h * 0.45);
    ctx.lineTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.32, y + h * 0.35);
    ctx.lineTo(x - w * 0.35, y + h * 0.3);
    ctx.closePath();
    ctx.fill();

    // Crisp highlight edge
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

class FloeManager {
  constructor(width, height, waterLine, count = 9) {
    this.width = width;
    this.height = height;
    this.waterLine = waterLine;
    this.floes = this._createFloes(count);
  }

  setLevel(level) {
    const targetCount = level >= 2 ? 12 : 9;
    this.floes = this._createFloes(targetCount);
    if (level >= 2) {
      this.floes.forEach((f, idx) => {
        f.currentSpeed *= idx % 2 === 0 ? 1.35 : -0.9;
      });
    }
  }

  _createFloes(count) {
    const floes = [];
    for (let i = 0; i < count; i++) {
      const depth = 0.25 + (i / count) * 0.75;
      const w = 46 + depth * 72;
      const h = 10 + depth * 12;
      const x = Math.random() * (this.width + 180) - 90;
      const y = this.waterLine + 18 + depth * (this.height - this.waterLine - 36);
      floes.push(new IceFloe(x, y, w, h, depth));
    }
    return floes.sort((a, b) => a.y - b.y);
  }

  update(dt, time) {
    for (const floe of this.floes) {
      floe.update(dt, time, this.width);
    }
    this._resolveFloeCollisions();
  }

  _resolveFloeCollisions() {
    for (let i = 0; i < this.floes.length; i++) {
      for (let j = i + 1; j < this.floes.length; j++) {
        const a = this.floes[i];
        const b = this.floes[j];

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDistX = (a.width + b.width) * 0.45;
        const minDistY = (a.height + b.height) * 0.45;

        const overlapX = minDistX - Math.abs(dx);
        const overlapY = minDistY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          let nx = 0;
          let ny = 0;
          let overlap = 0;

          if (overlapX < overlapY) {
            nx = dx >= 0 ? 1 : -1;
            overlap = overlapX;
          } else {
            ny = dy >= 0 ? 1 : -1;
            overlap = overlapY;
          }

          const totalMass = a.mass + b.mass;
          a.x -= nx * overlap * (b.mass / totalMass);
          a.y -= ny * overlap * (b.mass / totalMass);
          b.x += nx * overlap * (a.mass / totalMass);
          b.y += ny * overlap * (a.mass / totalMass);

          const relVx = b.vx - a.vx;
          const relVy = b.vy - a.vy;
          const velAlongNormal = relVx * nx + relVy * ny;

          if (velAlongNormal < 0) {
            const e = Math.min(a.restitution, b.restitution);
            const jImpulse = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);

            a.vx -= (jImpulse / a.mass) * nx;
            a.vy -= (jImpulse / a.mass) * ny;
            b.vx += (jImpulse / b.mass) * nx;
            b.vy += (jImpulse / b.mass) * ny;
          }
        }
      }
    }
  }

  render(ctx) {
    for (const floe of this.floes) {
      floe.render(ctx);
    }
  }
}
