class HarmonicChordSystem {
  constructor(carillons, audio, gates = null) {
    this.carillons = carillons;
    this.audio = audio;
    this.gates = gates;

    this.chords = [
      { name: "C Major", notes: ["C4", "E4", "G4"] },
      { name: "D Major", notes: ["D4", "F#4", "A4"] },
      { name: "E Major", notes: ["E4", "G#4", "B4"] },
      { name: "Fjord Resonance", notes: ["C4", "E4", "G4", "B4"] }
    ];

    this.recentStrikes = [];
    this.sequenceWindow = 3.5; // seconds
    this.completedChords = new Set();
    this.activeBanner = null;
  }

  setLevel(level) {
    this.completedChords.clear();
    this.recentStrikes = [];
    this.sequenceWindow = level >= 2 ? 2.6 : 3.5;
    this.chords = [
      { name: "C Major", notes: ["C4", "E4", "G4"] },
      { name: "D Major", notes: ["D4", "F#4", "A4"] },
      { name: "E Major", notes: ["E4", "G#4", "B4"] }
    ];
    if (level >= 2) {
      this.chords.push({ name: "Fjord Resonance", notes: ["C4", "E4", "G4", "B4"] });
    }
  }

  recordStrike(bell) {
    const now = performance.now() / 1000;
    this.recentStrikes.push({
      note: bell.note,
      bell,
      time: now
    });

    // Prune old strikes outside the sequence window
    this.recentStrikes = this.recentStrikes.filter(
      (s) => now - s.time <= this.sequenceWindow
    );

    this._validateChords();
  }

  _validateChords() {
    for (const chord of this.chords) {
      const matchedBells = [];
      let allMatched = true;

      for (const targetNote of chord.notes) {
        const hit = this.recentStrikes.find((s) => s.note === targetNote);
        if (!hit) {
          allMatched = false;
          break;
        }
        matchedBells.push(hit.bell);
      }

      if (allMatched) {
        const allAligned = matchedBells.every((b) => b.isAligned());
        this._triggerChord(chord, matchedBells, allAligned);
        // Clear used strikes so the chord doesn't re-trigger immediately
        this.recentStrikes = [];
        break;
      }
    }
  }

  _triggerChord(chord, bells, allAligned) {
    if (allAligned) {
      this.completedChords.add(chord.name);
      if (this.gates) {
        this.gates.unlockByChord(chord.name);
      }
    }

    const freqs = bells.map((b) => b.getFrequency(this.audio));
    if (this.audio) {
      this.audio.playChord(freqs);
    }

    this.activeBanner = {
      text: allAligned
        ? `HARMONY RESONATED: ${chord.name}!`
        : `${chord.name} struck (tune bells for full harmony)`,
      isAligned: allAligned,
      timer: 2.8
    };
  }

  update(dt) {
    if (this.activeBanner) {
      this.activeBanner.timer -= dt;
      if (this.activeBanner.timer <= 0) {
        this.activeBanner = null;
      }
    }
  }

  render(ctx, width) {
    ctx.save();
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px monospace";
    ctx.fillText(
      `Harmonic Chords: ${this.completedChords.size}/${this.chords.length} | F/Enter/Click: Strike`,
      16,
      86
    );

    if (this.activeBanner) {
      const alpha = Math.min(1, this.activeBanner.timer);
      ctx.textAlign = "center";
      ctx.font = "bold 18px monospace";
      ctx.fillStyle = this.activeBanner.isAligned
        ? `rgba(52, 211, 153, ${alpha})`
        : `rgba(251, 191, 36, ${alpha})`;
      ctx.fillText(this.activeBanner.text, width / 2, 118);
    }
    ctx.restore();
  }
}
