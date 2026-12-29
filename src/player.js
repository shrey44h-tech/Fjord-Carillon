class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    // Mass and movement properties
    this.mass = 2.0;
    this.radius = 16;
    this.thrustForce = 920;
    this.maxSpeed = 360;
    this.restitution = 0.45;

    // Momentum, friction, and buoyancy
    this.airFriction = 1.4;
    this.waterFriction = 3.2;
    this.gravity = 260;
    this.buoyancyStrength = 620;
    this.waterCurrentX = 14;
    this.isInWater = false;
    this.driftPhase = 0;

    // Integrity / hazard state
    this.integrity = 100;
    this.invulnTimer = 0;
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0) return;
    this.integrity = Math.max(0, this.integrity - amount);
    this.invulnTimer = 0.85;
  }

  update(dt, input, environment, bounds) {
    this.driftPhase += dt * 2.2;
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // 1. Keyboard controls -> directional force
    let inputX = 0;
    let inputY = 0;

    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) inputY -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) inputY += 1;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) inputX -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) inputX += 1;

    if (inputX !== 0 && inputY !== 0) {
      const invSqrt2 = 1 / Math.SQRT2;
      inputX *= invSqrt2;
      inputY *= invSqrt2;
    }

    let forceX = inputX * this.thrustForce;
    let forceY = inputY * this.thrustForce;

    // Buoyant pulse on Space
    if (input.wasKeyJustPressed("Space")) {
      this.vy -= 180 / this.mass;
    }

    // 2. Floating and drifting mechanics
    const waterSurface = environment.waterLine;
    const submersion = (this.y + this.radius - waterSurface) / (this.radius * 2);
    this.isInWater = submersion > 0;

    // Gravity
    forceY += this.mass * this.gravity * 0.35;

    if (this.isInWater) {
      const clampedSub = Math.min(1, Math.max(0, submersion));
      // Upward buoyancy + gentle wave bobbing
      forceY -= this.buoyancyStrength * clampedSub;
      forceY += Math.sin(this.driftPhase) * 35;
      // Gentle fjord water current drift
      forceX += this.waterCurrentX * this.mass;
    }

    // 3. Momentum and friction (F = m * a)
    const ax = forceX / this.mass;
    const ay = forceY / this.mass;

    this.vx += ax * dt;
    this.vy += ay * dt;

    const friction = this.isInWater ? this.waterFriction : this.airFriction;
    const damping = Math.max(0, 1 - friction * dt);
    this.vx *= damping;
    this.vy *= damping;

    // Clamp to maxSpeed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      const scale = this.maxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 4. Physical collision responses
    this._resolveBoundaryCollisions(bounds.width, bounds.height);
    this._resolveIceFloeCollisions(environment.iceFloes);
  }

  _resolveBoundaryCollisions(width, height) {
    const r = this.radius;

    if (this.x - r < 0) {
      this.x = r;
      this.vx = Math.abs(this.vx) * this.restitution;
    } else if (this.x + r > width) {
      this.x = width - r;
      this.vx = -Math.abs(this.vx) * this.restitution;
    }

    if (this.y - r < 0) {
      this.y = r;
      this.vy = Math.abs(this.vy) * this.restitution;
    } else if (this.y + r > height) {
      this.y = height - r;
      this.vy = -Math.abs(this.vy) * this.restitution;
    }
  }

  _resolveIceFloeCollisions(iceFloes) {
    for (const floe of iceFloes) {
      const halfW = floe.width * 0.48;
      const halfH = floe.height * 0.45;

      const closestX = Math.max(floe.x - halfW, Math.min(this.x, floe.x + halfW));
      const closestY = Math.max(floe.y - halfH, Math.min(this.y, floe.y + halfH));

      const dx = this.x - closestX;
      const dy = this.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = this.radius - dist;

        // Separate player from ice floe
        this.x += nx * overlap;
        this.y += ny * overlap;

        // Relative velocity along collision normal
        const relVx = this.vx - floe.vx;
        const relVy = this.vy - floe.vy;
        const velAlongNormal = relVx * nx + relVy * ny;

        if (velAlongNormal < 0) {
          const e = Math.min(this.restitution, floe.restitution);
          const jImpulse = (-(1 + e) * velAlongNormal) / (1 / this.mass + 1 / floe.mass);
          this.vx += (jImpulse / this.mass) * nx;
          this.vy += (jImpulse / this.mass) * ny;
          floe.vx -= (jImpulse / floe.mass) * nx;
          floe.vy -= (jImpulse / floe.mass) * ny;
        }
      }
    }
  }

  render(ctx, isMouseDown) {
    ctx.save();

    // Subtle water ripple ring when floating
    if (this.isInWater) {
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + this.radius * 0.5, this.radius * 1.25, 5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Player body
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = isMouseDown ? "#f59e0b" : "#38bdf8";
    ctx.fill();
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}
