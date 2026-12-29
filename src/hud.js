class HUDSystem {
  render(ctx, width, gameState, player, temperature, carillons, gates, audio) {
    ctx.save();

    // 1. Top Game Information Panel
    ctx.fillStyle = "rgba(11, 16, 27, 0.72)";
    ctx.fillRect(0, 0, width, 42);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(width, 42);
    ctx.stroke();

    // Left: Title & Audio status
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "left";
    const muteLabel = audio && audio.isMuted ? "MUTED (M)" : "AUDIO ON (M)";
    ctx.fillText(`FJORD-CARILLON | ${muteLabel} | FPS: ${gameState.fps}`, 14, 26);

    // Center: Bell activation & alignment pills
    let pillX = 330;
    ctx.font = "11px monospace";
    for (const rig of carillons.rigs) {
      for (const bell of rig.bells) {
        const aligned = bell.isAligned();
        const ringing = bell.ringTimer > 0.1;
        ctx.fillStyle = ringing
          ? "rgba(251, 191, 36, 0.85)"
          : aligned
          ? "rgba(52, 211, 153, 0.28)"
          : "rgba(148, 163, 184, 0.18)";
        ctx.fillRect(pillX, 11, 26, 20);
        ctx.strokeStyle = aligned ? "#34d399" : "#64748b";
        ctx.strokeRect(pillX, 11, 26, 20);

        ctx.fillStyle = ringing ? "#0f172a" : "#e2e8f0";
        ctx.textAlign = "center";
        ctx.fillText(bell.note, pillX + 13, 25);
        pillX += 30;
      }
      pillX += 6;
    }

    // Right: Integrity bar & Temperature indicator
    ctx.textAlign = "right";
    ctx.font = "12px monospace";
    const tempColor = temperature.ambientTemp <= 0 ? "#93c5fd" : "#fca5a5";
    ctx.fillStyle = tempColor;
    ctx.fillText(`${temperature.ambientTemp.toFixed(1)}°C`, width - 14, 26);

    // Integrity bar
    const barW = 70;
    const barX = width - 145;
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.fillRect(barX, 15, barW, 12);
    ctx.fillStyle = player.integrity > 40 ? "#34d399" : "#f87171";
    ctx.fillRect(barX, 15, barW * (player.integrity / 100), 12);
    ctx.strokeStyle = "#475569";
    ctx.strokeRect(barX, 15, barW, 12);

    ctx.restore();
  }
}
