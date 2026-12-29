class FjordEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.waterLine = Math.round(height * 0.68);
    this.time = 0;

    this.stars = this._createStars(55);
    this.iceFloes = this._createIceFloes(9);
    this.snowflakes = this._createSnowflakes(70);
    this.mistBands = this._createMistBands(4);
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.waterLine * 0.65),
        radius: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.6
      });
    }
    return stars;
  }

  _createIceFloes(count) {
    const floes = [];
    for (let i = 0; i < count; i++) {
      const depth = 0.25 + (i / count) * 0.75;
      floes.push({
        x: Math.random() * (this.width + 180) - 90,
        y: this.waterLine + 18 + depth * (this.height - this.waterLine - 36),
        width: 46 + depth * 72,
        height: 10 + depth * 12,
        speed: (8 + depth * 14) * (i % 2 === 0 ? 1 : 0.75),
        bobPhase: Math.random() * Math.PI * 2,
        depth
      });
    }
    return floes.sort((a, b) => a.y - b.y);
  }

  _createSnowflakes(count) {
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1 + Math.random() * 2,
        speedY: 18 + Math.random() * 28,
        drift: 10 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.5
      });
    }
    return flakes;
  }

  _createMistBands(count) {
    const bands = [];
    for (let i = 0; i < count; i++) {
      bands.push({
        x: Math.random() * this.width,
        y: this.waterLine - 18 + i * 16,
        width: 260 + Math.random() * 200,
        height: 28 + Math.random() * 18,
        speed: 10 + i * 4,
        alpha: 0.06 + Math.random() * 0.06
      });
    }
    return bands;
  }

  update(dt) {
    this.time += dt;

    for (const floe of this.iceFloes) {
      floe.x += floe.speed * dt;
      if (floe.x - floe.width * 0.6 > this.width) {
        floe.x = -floe.width * 0.6;
      }
    }

    for (const flake of this.snowflakes) {
      flake.y += flake.speedY * dt;
      flake.x += Math.sin(this.time * 1.2 + flake.phase) * flake.drift * dt;

      if (flake.y > this.height + 6) {
        flake.y = -6;
        flake.x = Math.random() * this.width;
      }
      if (flake.x > this.width + 6) flake.x = -6;
      if (flake.x < -6) flake.x = this.width + 6;
    }

    for (const band of this.mistBands) {
      band.x += band.speed * dt;
      if (band.x - band.width * 0.5 > this.width) {
        band.x = -band.width * 0.5;
      }
    }
  }

  render(ctx) {
    this._drawSky(ctx);
    this._drawAurora(ctx);
    this._drawMountains(ctx);
    this._drawGlacierFormations(ctx);
    this._drawWater(ctx);
    this._drawIceFloes(ctx);
    this._drawAtmosphere(ctx);
  }

  _drawSky(ctx) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.waterLine);
    skyGrad.addColorStop(0, "#070d19");
    skyGrad.addColorStop(0.55, "#11223a");
    skyGrad.addColorStop(1, "#254463");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.waterLine);

    for (const star of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(this.time * star.speed + star.phase);
      ctx.fillStyle = `rgba(226, 240, 255, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawAurora(ctx) {
    ctx.save();
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      const baseY = 72 + layer * 34;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= this.width; x += 24) {
        const wave =
          Math.sin(x * 0.008 + this.time * (0.45 + layer * 0.15) + layer) * 18 +
          Math.cos(x * 0.015 - this.time * 0.3) * 10;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(this.width, baseY + 65);
      ctx.lineTo(0, baseY + 65);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 65);
      if (layer === 0) {
        grad.addColorStop(0, "rgba(56, 239, 185, 0)");
        grad.addColorStop(0.45, "rgba(56, 239, 185, 0.14)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
      } else {
        grad.addColorStop(0, "rgba(110, 231, 183, 0)");
        grad.addColorStop(0.5, "rgba(96, 165, 250, 0.11)");
        grad.addColorStop(1, "rgba(110, 231, 183, 0)");
      }
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  _drawMountains(ctx) {
    // Far glacier range
    ctx.fillStyle = "#1b334d";
    ctx.beginPath();
    ctx.moveTo(0, this.waterLine);
    ctx.lineTo(0, 245);
    ctx.lineTo(110, 175);
    ctx.lineTo(230, 230);
    ctx.lineTo(355, 145);
    ctx.lineTo(485, 225);
    ctx.lineTo(620, 155);
    ctx.lineTo(750, 215);
    ctx.lineTo(870, 165);
    ctx.lineTo(this.width, 220);
    ctx.lineTo(this.width, this.waterLine);
    ctx.closePath();
    ctx.fill();

    // Mid-ground steep fjord cliffs
    ctx.fillStyle = "#14273d";
    ctx.beginPath();
    ctx.moveTo(0, this.waterLine);
    ctx.lineTo(0, 285);
    ctx.lineTo(95, 215);
    ctx.lineTo(185, 295);
    ctx.lineTo(285, 255);
    ctx.lineTo(395, 325);
    ctx.lineTo(540, 305);
    ctx.lineTo(655, 235);
    ctx.lineTo(775, 290);
    ctx.lineTo(890, 210);
    ctx.lineTo(this.width, 265);
    ctx.lineTo(this.width, this.waterLine);
    ctx.closePath();
    ctx.fill();

    // Snow caps on mid-ground peaks
    ctx.fillStyle = "rgba(219, 234, 254, 0.72)";
    const caps = [
      [95, 215, 72, 245, 118, 248],
      [655, 235, 630, 265, 682, 268],
      [890, 210, 862, 244, 916, 242]
    ];
    for (const [x1, y1, x2, y2, x3, y3] of caps) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawGlacierFormations(ctx) {
    // Left and right foreground ice shelves / seracs
    const leftGrad = ctx.createLinearGradient(0, this.waterLine - 70, 0, this.waterLine);
    leftGrad.addColorStop(0, "#bae6fd");
    leftGrad.addColorStop(1, "#38bdf8");
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(0, this.waterLine);
    ctx.lineTo(0, this.waterLine - 58);
    ctx.lineTo(42, this.waterLine - 72);
    ctx.lineTo(78, this.waterLine - 34);
    ctx.lineTo(122, this.waterLine - 46);
    ctx.lineTo(156, this.waterLine);
    ctx.closePath();
    ctx.fill();

    const rightGrad = ctx.createLinearGradient(0, this.waterLine - 80, 0, this.waterLine);
    rightGrad.addColorStop(0, "#e0f2fe");
    rightGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(this.width, this.waterLine);
    ctx.lineTo(this.width, this.waterLine - 66);
    ctx.lineTo(this.width - 48, this.waterLine - 82);
    ctx.lineTo(this.width - 96, this.waterLine - 38);
    ctx.lineTo(this.width - 144, this.waterLine - 52);
    ctx.lineTo(this.width - 184, this.waterLine);
    ctx.closePath();
    ctx.fill();
  }

  _drawWater(ctx) {
    const waterGrad = ctx.createLinearGradient(0, this.waterLine, 0, this.height);
    waterGrad.addColorStop(0, "#163b5c");
    waterGrad.addColorStop(0.5, "#0f2942");
    waterGrad.addColorStop(1, "#081726");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, this.waterLine, this.width, this.height - this.waterLine);

    // Animated water shimmer lines
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      const y = this.waterLine + 10 + i * 11;
      const offset = Math.sin(this.time * 1.4 + i * 0.9) * 26;
      const alpha = 0.08 + (i % 3) * 0.04;
      ctx.strokeStyle = `rgba(147, 197, 253, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(60 + offset + (i % 4) * 90, y);
      ctx.lineTo(150 + offset + (i % 4) * 90, y);
      ctx.stroke();
    }
  }

  _drawIceFloes(ctx) {
    for (const floe of this.iceFloes) {
      const bob = Math.sin(this.time * 1.8 + floe.bobPhase) * 2.2;
      const x = floe.x;
      const y = floe.y + bob;
      const w = floe.width;
      const h = floe.height;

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

  _drawAtmosphere(ctx) {
    // Drifting mist bands near the water
    for (const band of this.mistBands) {
      const grad = ctx.createRadialGradient(
        band.x,
        band.y,
        10,
        band.x,
        band.y,
        band.width * 0.5
      );
      grad.addColorStop(0, `rgba(203, 213, 225, ${band.alpha})`);
      grad.addColorStop(1, "rgba(203, 213, 225, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(
        band.x - band.width * 0.5,
        band.y - band.height * 0.5,
        band.width,
        band.height
      );
    }

    // Falling snow
    for (const flake of this.snowflakes) {
      ctx.fillStyle = `rgba(241, 245, 249, ${flake.alpha})`;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle atmospheric vignette
    const vignette = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.28,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.72
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(4, 9, 18, 0.42)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
