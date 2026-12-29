class AlignmentSystem {
  constructor(carillons) {
    this.carillons = carillons;
    this.selectedBell = null;
    this.tuneSpeed = 38; // cents per second
    this.overallAccuracy = 0;
  }

  _getAllBells() {
    const bells = [];
    for (const rig of this.carillons.rigs) {
      for (const bell of rig.bells) {
        bells.push(bell);
      }
    }
    return bells;
  }

  update(dt, input, player) {
    const bells = this._getAllBells();
    if (bells.length === 0) return;

    // 1. Detect bell positions: select clicked bell, or nearest bell to player
    if (input.mouse.justPressed) {
      for (const bell of bells) {
        if (bell.containsPoint(input.mouse.x, input.mouse.y)) {
          this.selectedBell = bell;
          break;
        }
      }
    }

    if (!this.selectedBell) {
      let nearest = bells[0];
      let bestDist = Infinity;
      for (const bell of bells) {
        const dx = player.x - bell.x;
        const dy = player.y - bell.y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          bestDist = d;
          nearest = bell;
        }
      }
      this.selectedBell = nearest;
    }

    // Cycle selected bell with Tab
    if (input.wasKeyJustPressed("Tab")) {
      const idx = bells.indexOf(this.selectedBell);
      this.selectedBell = bells[(idx + 1) % bells.length];
    }

    // 2. Alignment controls (Q/E to tune down/up; Shift: tune whole rig; Alt: fine-tune)
    if (this.selectedBell) {
      let tuneDir = 0;
      if (input.isKeyDown("KeyQ")) tuneDir -= 1;
      if (input.isKeyDown("KeyE")) tuneDir += 1;

      if (tuneDir !== 0) {
        const isFine = input.isKeyDown("AltLeft") || input.isKeyDown("AltRight");
        const isRigWide = input.isKeyDown("ShiftLeft") || input.isKeyDown("ShiftRight");
        const speed = isFine ? this.tuneSpeed * 0.35 : this.tuneSpeed;

        const targets = isRigWide
          ? (this.carillons.rigs.find((r) => r.bells.includes(this.selectedBell))?.bells || [this.selectedBell])
          : [this.selectedBell];

        for (const bell of targets) {
          bell.tuningOffset = Math.max(
            -50,
            Math.min(50, bell.tuningOffset + tuneDir * speed * dt)
          );
        }
      }
    }

    // 3. Calculate overall alignment accuracy
    let total = 0;
    for (const bell of bells) {
      total += bell.getAlignmentAccuracy();
    }
    this.overallAccuracy = Math.round((total / bells.length) * 100);
  }

  render(ctx) {
    if (!this.selectedBell) return;

    const bell = this.selectedBell;
    const aligned = bell.isAligned();
    const barW = 46;
    const barH = 6;
    const bx = bell.x - barW * 0.5;
    const by = bell.y - 22;

    // Selection ring around active bell
    ctx.save();
    ctx.beginPath();
    ctx.arc(bell.x, bell.y + bell.size * 0.45, bell.size + 8, 0, Math.PI * 2);
    ctx.strokeStyle = aligned ? "rgba(52, 211, 153, 0.85)" : "rgba(56, 189, 248, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tuning meter above selected bell
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(bx, by, barW, barH);

    // Center target notch
    ctx.fillStyle = "#34d399";
    ctx.fillRect(bell.x - 1, by - 2, 2, barH + 4);

    // Current tuning needle
    const norm = bell.tuningOffset / 50; // -1 to +1
    const needleX = bell.x + norm * (barW * 0.45);
    ctx.fillStyle = aligned ? "#34d399" : "#fbbf24";
    ctx.fillRect(needleX - 2, by - 1, 4, barH + 2);

    // HUD alignment feedback
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "14px monospace";
    const offsetStr = `${bell.tuningOffset >= 0 ? "+" : ""}${Math.round(bell.tuningOffset)}c`;
    const statusStr = aligned ? "ALIGNED" : "DETUNED";
    ctx.fillText(
      `Bell: ${bell.note} (${offsetStr}, ${statusStr}) | Carillon Alignment: ${this.overallAccuracy}% | Q/E: Tune | Tab: Next`,
      16,
      66
    );
    ctx.restore();
  }
}
