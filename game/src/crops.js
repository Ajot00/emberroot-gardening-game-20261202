// crops.js — crop definitions and their procedural sprites. One job: make
// every crop recognisable at every growth stage (sprout -> growing ->
// flowering -> ripe) from shapes alone, so the garden reads at 300 px.
// All art is drawn in code; there are no image assets anywhere in the game.
import { CROPS, CROP_ORDER } from './config.js';
import { PALETTE } from './palette.js';

export { CROPS, CROP_ORDER };

// Growth stage of a planted crop: 0 sprout, 1 growing, 2 flowering, 3 ripe.
export function growthStage(crop, progress, days) {
  if (!crop || progress >= days) return 3;
  const frac = progress / days;
  if (frac < 0.25) return 0;
  if (frac < 0.6) return 1;
  return 2;
}

export const STAGE_NAMES = ['Sprout', 'Growing', 'Flowering', 'Ripe'];

// Draw one plant of `cropId` at growth stage `stage`, centred at (x, y),
// with `size` the plant's height in px. ctx is a 2D canvas context.
// Every crop keeps its own silhouette at every stage.
export function drawCrop(ctx, cropId, stage, x, y, size, glow) {
  const s = size;
  const crop = CROPS[cropId];
  const col = PALETTE[cropId];
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  if (glow && (cropId === 'glowberry' || cropId === 'moonmelon')) {
    const g = ctx.createRadialGradient(0, -s * 0.4, 2, 0, -s * 0.4, s * 0.9);
    g.addColorStop(0, col + '55');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.9, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 0) {
    // Sprout: two small leaves on a short stem.
    ctx.strokeStyle = PALETTE.stem; ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.45); ctx.stroke();
    ctx.fillStyle = PALETTE.leaf;
    leaf(ctx, -s * 0.16, -s * 0.5, s * 0.22, -0.6);
    leaf(ctx, s * 0.16, -s * 0.5, s * 0.22, 0.6);
  } else if (stage === 1) {
    // Growing: taller stem, three leaves, no fruit yet.
    ctx.strokeStyle = PALETTE.stem; ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.06, -s * 0.4, 0, -s * 0.7); ctx.stroke();
    ctx.fillStyle = PALETTE.leaf;
    leaf(ctx, -s * 0.2, -s * 0.35, s * 0.26, -0.7);
    leaf(ctx, s * 0.2, -s * 0.5, s * 0.26, 0.7);
    leaf(ctx, 0, -s * 0.72, s * 0.24, 0);
  } else if (stage === 2) {
    // Flowering: full plant + one flower bud in the crop's colour.
    drawGrowingPlant(ctx, cropId, s, col);
    ctx.fillStyle = PALETTE.flower;
    ctx.beginPath(); ctx.arc(0, -s * 0.78, s * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -s * 0.78, s * 0.07, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ripe: full plant + the crop's fruit, big and unmistakable.
    drawGrowingPlant(ctx, cropId, s, col);
    drawFruit(ctx, cropId, s, col);
  }
  ctx.restore();
}

function leaf(ctx, x, y, r, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGrowingPlant(ctx, cropId, s, col) {
  ctx.strokeStyle = PALETTE.stem; ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.08, -s * 0.45, 0, -s * 0.75); ctx.stroke();
  ctx.fillStyle = PALETTE.leafDark;
  leaf(ctx, -s * 0.24, -s * 0.38, s * 0.3, -0.7);
  leaf(ctx, s * 0.24, -s * 0.52, s * 0.3, 0.7);
  ctx.fillStyle = PALETTE.leaf;
  leaf(ctx, -s * 0.18, -s * 0.62, s * 0.26, -0.4);
  leaf(ctx, s * 0.18, -s * 0.68, s * 0.26, 0.4);
}

function drawFruit(ctx, cropId, s, col) {
  ctx.fillStyle = col;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  if (cropId === 'sproutbean') {
    // A pod: three small beans on a curved stem.
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.ellipse(-s * 0.18 + i * s * 0.18, -s * 0.82, s * 0.09, s * 0.13, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (cropId === 'sunroot') {
    // A round golden root-face with rays.
    ctx.beginPath(); ctx.arc(0, -s * 0.8, s * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.05);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.3, -s * 0.8 + Math.sin(a) * s * 0.3);
      ctx.lineTo(Math.cos(a) * s * 0.42, -s * 0.8 + Math.sin(a) * s * 0.42);
      ctx.stroke();
    }
  } else if (cropId === 'moonmelon') {
    // A pale crescent melon.
    ctx.beginPath(); ctx.arc(0, -s * 0.78, s * 0.26, 0.3, Math.PI * 2 - 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-s * 0.05, -s * 0.8, s * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'glowberry') {
    // A cluster of glowing violet berries.
    for (const [dx, dy, r] of [[-0.16, -0.72, 0.13], [0.14, -0.8, 0.14], [0, -0.62, 0.12], [0.2, -0.62, 0.1]]) {
      ctx.beginPath(); ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(dx * s - r * s * 0.3, dy * s - r * s * 0.3, r * s * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
    }
  } else if (cropId === 'emberpepper') {
    // Two hot peppers, curved and bright.
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * s * 0.08, -s * 0.72);
      ctx.quadraticCurveTo(dir * s * 0.3, -s * 0.6, dir * s * 0.16, -s * 0.42);
      ctx.quadraticCurveTo(dir * s * 0.05, -s * 0.6, dir * s * 0.08, -s * 0.72);
      ctx.fill(); ctx.stroke();
    }
  } else if (cropId === 'frostturnip') {
    // A pale turnip half-buried, frosted top.
    ctx.beginPath(); ctx.ellipse(0, -s * 0.62, s * 0.2, s * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.78, s * 0.16, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// Small crop icon for inventories and the toolbar: the ripe fruit, 16-24 px.
export function drawCropIcon(ctx, cropId, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  drawFruit(ctx, cropId, r * 2.1, PALETTE[cropId]);
  ctx.restore();
}
