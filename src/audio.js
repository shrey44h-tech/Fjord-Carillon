class CarillonAudio {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.noteFrequencies = {
      C4: 261.63,
      D4: 293.66,
      E4: 329.63,
      "F#4": 369.99,
      G4: 392.0,
      "G#4": 415.3,
      A4: 440.0,
      B4: 493.88
    };
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  playBell(note, tuningOffsetCents = 0, impactForce = 1.0) {
    if (this.isMuted) return;
    this._ensureContext();
    if (!this.ctx) return;

    const baseFreq = this.noteFrequencies[note] || 329.63;
    const freq = baseFreq * Math.pow(2, tuningOffsetCents / 1200);
    const now = this.ctx.currentTime;
    const volume = Math.min(0.35, 0.14 + impactForce * 0.04);

    // Fundamental + bell overtones
    const partials = [
      { ratio: 1.0, gain: volume, decay: 2.2 },
      { ratio: 2.0, gain: volume * 0.45, decay: 1.5 },
      { ratio: 2.76, gain: volume * 0.25, decay: 1.0 }
    ];

    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * p.ratio, now);

      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.exponentialRampToValueAtTime(p.gain, now + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }
  }

  playChord(frequencies) {
    if (this.isMuted) return;
    this._ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    frequencies.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = now + idx * 0.06;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 1.85);
    });
  }
}
