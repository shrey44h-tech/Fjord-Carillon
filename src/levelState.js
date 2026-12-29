class LevelStateManager {
  constructor() {
    this.currentLevel = 1;
    this.status = "playing"; // "playing" | "won" | "lost"
    this.failReason = "";
    this.timeLimit = 180; // seconds
    this.timeRemaining = this.timeLimit;
    this.elapsedInLevel = 0;
  }

  update(dt, input, harmony, gates, player, onNextLevel, onRetry) {
    if (this.status === "playing") {
      this.elapsedInLevel += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);

      // 1. Detect successful puzzle completion (all chords resonated / gates unlocked)
      const allUnlocked = gates.gates.every((g) => !g.isLocked);
      if (allUnlocked && harmony.completedChords.size >= harmony.chords.length) {
        this.status = "won";
        return;
      }

      // 2. Failure detection (time expired or integrity depleted)
      if (this.timeRemaining <= 0) {
        this.status = "lost";
        this.failReason = "Time expired before all acoustic gates opened.";
        return;
      }
      if (player && player.integrity <= 0) {
        this.status = "lost";
        this.failReason = "Resonance shattered by iceberg/hazard impact.";
        return;
      }
    } else if (this.status === "won") {
      if (input.wasKeyJustPressed("KeyN") || input.mouse.justPressed) {
        this.currentLevel += 1;
        this.reset();
        if (onNextLevel) onNextLevel(this.currentLevel);
      }
    } else if (this.status === "lost") {
      if (input.wasKeyJustPressed("KeyR") || input.mouse.justPressed) {
        this.reset();
        if (onRetry) onRetry(this.currentLevel);
      }
    }
  }

  reset() {
    this.status = "playing";
    this.timeLimit = Math.max(90, 180 - (this.currentLevel - 1) * 30);
    this.timeRemaining = this.timeLimit;
    this.elapsedInLevel = 0;
  }

  _formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  render(ctx, width, height, gates, player) {
    ctx.save();

    // Top-right HUD feedback
    const unlockedCount = gates.gates.filter((g) => !g.isLocked).length;
    ctx.textAlign = "right";
    ctx.font = "14px monospace";
    ctx.fillStyle = this.timeRemaining < 30 ? "#fca5a5" : "#e2e8f0";
    const integrity = player ? Math.round(player.integrity) : 100;
    ctx.fillText(
      `Level ${this.currentLevel} | Integrity: ${integrity}% | Gates: ${unlockedCount}/${gates.gates.length} | Time: ${this._formatTime(this.timeRemaining)}`,
      width - 16,
      26
    );

    if (this.status === "playing") {
      ctx.restore();
      return;
    }

    // Victory or Defeat overlay
    ctx.fillStyle = "rgba(7, 13, 25, 0.78)";
    ctx.fillRect(0, 0, width, height);

    const cardW = 460;
    const cardH = 190;
    const cx = (width - cardW) * 0.5;
    const cy = (height - cardH) * 0.5;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.strokeStyle = this.status === "won" ? "#34d399" : "#f87171";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cardW, cardH);

    ctx.textAlign = "center";
    if (this.status === "won") {
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 24px monospace";
      ctx.fillText(`LEVEL ${this.currentLevel} COMPLETE!`, width * 0.5, cy + 54);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px monospace";
      ctx.fillText(
        `Cleared in ${this._formatTime(this.elapsedInLevel)}`,
        width * 0.5,
        cy + 94
      );

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px monospace";
      ctx.fillText(
        `Press N or Click to Advance to Level ${this.currentLevel + 1}`,
        width * 0.5,
        cy + 142
      );
    } else {
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 24px monospace";
      ctx.fillText(`LEVEL ${this.currentLevel} FAILED`, width * 0.5, cy + 54);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px monospace";
      ctx.fillText(this.failReason || "Time expired before all acoustic gates opened.", width * 0.5, cy + 94);

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 14px monospace";
      ctx.fillText("Press R or Click to Retry", width * 0.5, cy + 142);
    }

    ctx.restore();
  }
}
