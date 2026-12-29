class Iceberg {
  constructor(x, y, width, height, direction = 1, pattern = "drift") {
    this.x = x;
    this.y = y;
    this.originX = x;
    this.baseY = y;
    this.width = width;
    this.height = height;
    this.mass = (width * height) / 60;
    this.baseSpeed = 16 + Math.random() * 14;
    this.direction = direction;
    this.pattern = pattern; // "drift" | "patrol" | "surge"
    this.vx = direction * this.baseSpeed;
    this.vy = 0;
    this.restitution = 0.35;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.tilt = 0;
    this.age = 0;
  }

  update(dt, time, tempSpeedFactor = 1.0) {
    this.age += dt;
    if (this.pattern === "patrol") {
      this.vx = Math.cos(this.age * 0.9) * this.baseSpeed * 1.4 * tempSpeedFactor;
    } else if (this.pattern === "surge") {
      const burst = Math.max(0.25, Math.sin(this.age * 1.8));
      this.vx = this.direction * this.baseSpeed * 1.6 * burst * tempSpeedFactor;
    } else {
      this.vx = this.direction * this.baseSpeed * tempSpeedFactor;
    }
    this.x += this.vx * dt;
    this.y = this.baseY + Math.sin(time * 1.1 + this.bobPhase) * 3.5;
    this.tilt = Math.sin(time * 0.9 + this.bobPhase) * 0.04;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    const w = this.width;
    const h = this.height;

    // Submerged keel shadow
    ctx.fillStyle = "rgba(8, 51, 68, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.35, w * 0.55, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged iceberg body
    const grad = ctx.createLinearGradient(0, -h * 0.7, 0, h * 0.3);
    grad.addColorStop(0, "#f0f9ff");
    grad.addColorStop(0.55, "#bae6fd");
    grad.addColorStop(1, "#0284c7");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h * 0.25);
    ctx.lineTo(-w * 0.38, -h * 0.35);
    ctx.lineTo(-w * 0.12, -h * 0.75);
    ctx.lineTo(w * 0.18, -h * 0.55);
    ctx.lineTo(w * 0.42, -h * 0.2);
    ctx.lineTo(w * 0.5, h * 0.25);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }
}

class IcebergManager {
  constructor(width, height, waterLine) {
    this.width = width;
    this.height = height;
    this.waterLine = waterLine;
    this.icebergs = [];
    this.spawnTimer = 2.5;
    this.spawnInterval = 8.0;
    this.maxIcebergs = 3;
  }

  _spawnIceberg() {
    const patterns = ["drift", "patrol", "surge"];
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];
    const fromLeft = Math.random() > 0.5;
    const w = 64 + Math.random() * 44;
    const h = 44 + Math.random() * 28;
    const x = pattern === "patrol"
      ? this.width * (0.45 + Math.random() * 0.35)
      : (fromLeft ? -w * 0.6 : this.width + w * 0.6);
    const y = this.waterLine + 24 + Math.random() * (this.height - this.waterLine - 60);
    this.icebergs.push(new Iceberg(x, y, w, h, fromLeft ? 1 : -1, pattern));
  }

  update(dt, time, player, floes, ambientTemp = -8) {
    const tempSpeedFactor = ambientTemp > 0 ? 1.35 : 0.85;
    this.spawnTimer -= dt * tempSpeedFactor;
    if (this.spawnTimer <= 0 && this.icebergs.length < this.maxIcebergs) {
      this._spawnIceberg();
      this.spawnTimer = this.spawnInterval;
    }

    for (let i = this.icebergs.length - 1; i >= 0; i--) {
      const berg = this.icebergs[i];
      berg.update(dt, time, tempSpeedFactor);

      // Remove off-screen icebergs
      if (berg.x < -berg.width || berg.x > this.width + berg.width) {
        this.icebergs.splice(i, 1);
        continue;
      }

      this._resolvePlayerCollision(berg, player);
      this._resolveFloeCollisions(berg, floes);
    }
  }

  _resolvePlayerCollision(berg, player) {
    const halfW = berg.width * 0.45;
    const halfH = berg.height * 0.45;
    const closestX = Math.max(berg.x - halfW, Math.min(player.x, berg.x + halfW));
    const closestY = Math.max(berg.y - halfH, Math.min(player.y, berg.y + halfH));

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

      const relVx = player.vx - berg.vx;
      const relVy = player.vy - berg.vy;
      const velAlongNormal = relVx * nx + relVy * ny;

      if (velAlongNormal < 0) {
        const e = Math.min(player.restitution, berg.restitution);
        player.vx -= (1 + e) * velAlongNormal * nx;
        player.vy -= (1 + e) * velAlongNormal * ny;
        if (Math.abs(velAlongNormal) > 35 && player.takeDamage) {
          player.takeDamage(25);
        }
      }
    }
  }

  _resolveFloeCollisions(berg, floes) {
    for (const floe of floes) {
      const dx = floe.x - berg.x;
      const dy = floe.y - berg.y;
      const minDistX = (berg.width + floe.width) * 0.45;
      const minDistY = (berg.height + floe.height) * 0.45;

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

        // Heavy iceberg pushes lighter floes aside
        floe.x += nx * overlap * 0.85;
        floe.y += ny * overlap * 0.85;

        const relVx = floe.vx - berg.vx;
        const relVy = floe.vy - berg.vy;
        const velAlongNormal = relVx * nx + relVy * ny;

        if (velAlongNormal < 0) {
          const e = Math.min(floe.restitution, berg.restitution);
          floe.vx -= (1 + e) * velAlongNormal * nx;
          floe.vy -= (1 + e) * velAlongNormal * ny;
        }
      }
    }
  }

  render(ctx) {
    for (const berg of this.icebergs) {
      berg.render(ctx);
    }
  }
}
