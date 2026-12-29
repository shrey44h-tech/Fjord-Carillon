class TutorialSystem {
  constructor(carillons, alignment, harmony, gates) {
    this.carillons = carillons;
    this.alignment = alignment;
    this.harmony = harmony;
    this.gates = gates;

    this.isActive = true;
    this.currentStep = 0;
    this.hasMoved = false;
    this.completed = false;

    this.steps = [
      {
        title: "Step 1/4: Navigate the Fjord",
        instruction: "Use WASD or Arrow keys to move, and Space for a buoyant pulse."
      },
      {
        title: "Step 2/4: Align a Carillon Bell",
        instruction: "Click a bell (or press Tab) to select it, then hold Q / E to tune it until ALIGNED."
      },
      {
        title: "Step 3/4: Resonate the C Major Chord",
        instruction: "Align all 3 bells on the C Major rig (C4, E4, G4) and strike them with F, Enter, or Click."
      },
      {
        title: "Step 4/4: Pass the Acoustic Gate",
        instruction: "The C Major gate is open! Glide through the unlocked gate on the right."
      }
    ];
  }

  update(input, player) {
    if (input.wasKeyJustPressed("KeyH")) {
      this.isActive = !this.isActive;
    }
    if (!this.isActive || this.completed) return;

    // Step 0: Movement
    if (this.currentStep === 0) {
      if (
        input.isKeyDown("KeyW") ||
        input.isKeyDown("KeyA") ||
        input.isKeyDown("KeyS") ||
        input.isKeyDown("KeyD") ||
        input.isKeyDown("ArrowUp") ||
        input.isKeyDown("ArrowDown") ||
        input.isKeyDown("ArrowLeft") ||
        input.isKeyDown("ArrowRight")
      ) {
        this.hasMoved = true;
      }
      if (this.hasMoved) {
        this.currentStep = 1;
      }
    }

    // Step 1: Align at least one bell
    if (this.currentStep === 1) {
      if (this.alignment.selectedBell && this.alignment.selectedBell.isAligned()) {
        this.currentStep = 2;
      }
    }

    // Step 2: Complete C Major harmonic chord
    if (this.currentStep === 2) {
      if (this.harmony.completedChords.has("C Major")) {
        this.currentStep = 3;
      }
    }

    // Step 3: Pass through the unlocked C Major gate
    if (this.currentStep === 3) {
      const cGate = this.gates.gates.find((g) => g.requiredChord === "C Major");
      if (cGate && !cGate.isLocked && player.x > cGate.x + 18) {
        this.completed = true;
      }
    }
  }

  render(ctx, width, height) {
    if (!this.isActive) return;

    ctx.save();
    const boxW = 640;
    const boxH = 62;
    const bx = (width - boxW) * 0.5;
    const by = height - boxH - 14;

    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = this.completed ? "#34d399" : "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.textAlign = "center";
    if (this.completed) {
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 15px monospace";
      ctx.fillText("Level 1 Tutorial Complete! (Press H to hide)", width * 0.5, by + 26);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "13px monospace";
      ctx.fillText("Continue tuning D Major and E Major to unlock the remaining gates.", width * 0.5, by + 46);
    } else {
      const step = this.steps[this.currentStep];
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`${step.title}  (H: Toggle)`, width * 0.5, by + 24);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "13px monospace";
      ctx.fillText(step.instruction, width * 0.5, by + 46);
    }
    ctx.restore();
  }
}
