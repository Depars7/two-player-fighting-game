// stage.js — the Dusk Harbour lantern pier: muted parallax background that never
// fights the sprites (create-game-assets: low detail density behind the action,
// warm light, clear ground line). All art is drawn in code; no image files.

const Stage = {
  lanternSway: 0,

  draw(ctx, timeSeconds) {
    const W = CONFIG.canvasWidth;
    const H = CONFIG.canvasHeight;
    const groundY = CONFIG.groundY;
    this.lanternSway = timeSeconds;

    // Sky: deep violet dusk melting into an orange horizon.
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, groundY + 2);

    // Low sun, half-sunk behind the harbour.
    ctx.fillStyle = STAGE.sunColor;
    ctx.beginPath();
    ctx.arc(640, 470, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(640, 470, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Distant harbour silhouettes: cranes, masts, hulls — flat, dark, quiet.
    ctx.fillStyle = '#241533';
    this.drawCranes(ctx, W, groundY);
    // Water band with a shimmering sun path.
    ctx.fillStyle = STAGE.waterColor;
    ctx.fillRect(0, 500, W, groundY - 500);
    ctx.fillStyle = 'rgba(255, 200, 120, 0.35)';
    for (let i = 0; i < 14; i++) {
      const wobble = Math.sin(timeSeconds * 1.3 + i * 1.7) * 8;
      const w = 60 - i * 3;
      ctx.fillRect(640 - w / 2 + wobble, 505 + i * 7, w, 3);
    }

    // The pier: wooden planks with a clear ground line for the fighters.
    ctx.fillStyle = STAGE.pierColor;
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = STAGE.pierDark;
    for (let x = 0; x < W; x += 86) ctx.fillRect(x, groundY, 4, H - groundY);
    ctx.fillStyle = '#5d4026';
    ctx.fillRect(0, groundY, W, 6);
    // Rope railing posts at the pier edges.
    ctx.fillStyle = '#3a2812';
    ctx.fillRect(28, groundY - 46, 10, 46);
    ctx.fillRect(W - 38, groundY - 46, 10, 46);
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(33, groundY - 44);
    ctx.quadraticCurveTo(W / 2, groundY - 18, W - 33, groundY - 44);
    ctx.stroke();

    // Hanging paper lanterns — the stage's warm light, swaying gently.
    this.drawLantern(ctx, 180, 92, timeSeconds);
    this.drawLantern(ctx, 1100, 76, timeSeconds + 2);
    this.drawLantern(ctx, 640, 54, timeSeconds + 4);
  },

  drawCranes(ctx, W, groundY) {
    // Two gantry cranes and a ship's masts, far away and dark.
    ctx.fillRect(120, 380, 14, 120);
    ctx.fillRect(120, 380, 150, 12);
    ctx.fillRect(250, 392, 10, 108);
    ctx.beginPath(); ctx.moveTo(120, 392); ctx.lineTo(200, 470); ctx.lineTo(120, 470); ctx.fill();
    ctx.fillRect(980, 400, 12, 100);
    ctx.fillRect(980, 400, 120, 10);
    ctx.fillRect(1088, 412, 8, 88);
    // Ship hull + masts between them.
    ctx.beginPath();
    ctx.moveTo(430, 500); ctx.lineTo(820, 500); ctx.lineTo(790, 470); ctx.lineTo(460, 470); ctx.closePath();
    ctx.fill();
    ctx.fillRect(560, 400, 8, 72);
    ctx.fillRect(690, 410, 8, 62);
  },

  drawLantern(ctx, x, y, t) {
    const sway = Math.sin(t * 0.9) * 6;
    ctx.strokeStyle = '#2c1c10';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, y - 18); ctx.stroke();
    const cx = x + sway;
    const cy = y;
    // Glow.
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    glow.addColorStop(0, 'rgba(255, 202, 58, 0.45)');
    glow.addColorStop(1, 'rgba(255, 202, 58, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
    // Paper lantern body.
    ctx.fillStyle = STAGE.lanternColor;
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f1b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 18, cy - 8); ctx.lineTo(cx + 18, cy - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 18, cy + 8); ctx.lineTo(cx + 18, cy + 8); ctx.stroke();
    ctx.fillStyle = '#8f2b12';
    ctx.fillRect(cx - 6, cy - 30, 12, 6);
    ctx.fillRect(cx - 6, cy + 24, 12, 6);
  },
};
