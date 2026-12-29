class TemperatureSystem {
  constructor() {
    this.minTemp = -18; // °C
    this.maxTemp = 4;   // °C
    this.ambientTemp = -8;
    this.cyclePhase = 0;
    this.cycleSpeed = 0.18; // radians per second
    this.scaleFactor = 1.0;
  }

  update(dt, input, floes) {
    this.cyclePhase += dt * this.cycleSpeed;

    // Natural arctic temperature cycle
    const mid = (this.minTemp + this.maxTemp) * 0.5;
    const amp = (this.maxTemp - this.minTemp) * 0.5;
    this.ambientTemp = mid + Math.sin(this.cyclePhase) * amp;

    // Optional manual temperature nudge ([ to cool, ] to warm)
    if (input.isKeyDown("BracketLeft")) {
      this.cyclePhase -= dt * 1.2;
    }
    if (input.isKeyDown("BracketRight")) {
      this.cyclePhase += dt * 1.2;
    }

    // Expansion below 0°C, contraction above 0°C
    if (this.ambientTemp <= 0) {
      const freezeRatio = Math.min(1, Math.abs(this.ambientTemp) / Math.abs(this.minTemp));
      this.scaleFactor = 1.0 + freezeRatio * 0.22; // up to 1.22x
    } else {
      const thawRatio = Math.min(1, this.ambientTemp / this.maxTemp);
      this.scaleFactor = 1.0 - thawRatio * 0.22; // down to 0.78x
    }

    for (const floe of floes) {
      floe.applyTemperature(this.scaleFactor, this.ambientTemp);
    }
  }

  render(ctx) {
    ctx.save();
    const isFreezing = this.ambientTemp <= 0;
    ctx.fillStyle = isFreezing ? "#93c5fd" : "#fca5a5";
    ctx.font = "14px monospace";
    const stateLabel = isFreezing ? "EXPANDING" : "CONTRACTING";
    let hazard = "";
    if (this.ambientTemp < -12) hazard = " [DEEP FREEZE]";
    else if (this.ambientTemp > 1) hazard = " [THAW SURGE]";
    ctx.fillText(
      `Temp: ${this.ambientTemp.toFixed(1)}°C (${stateLabel} ${Math.round(this.scaleFactor * 100)}%)${hazard} | [/]: Shift`,
      16,
      106
    );
    ctx.restore();
  }
}
