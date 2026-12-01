// render.js — the canvas renderer. One job: draw everything the player
// sees — skyline, beds, plants, HUD, calendar, inventories, toolbar and
// overlays — from the state object alone. The beds are the hero: the UI
// stays tidy around them, and every number on screen comes from state.
import { PALETTE, SEASON_COLORS } from './palette.js';
import { CROPS, CROP_ORDER, SEASONS, CONTRACTS } from './config.js';
import { drawCrop, drawCropIcon, STAGE_NAMES } from './crops.js';
import { bedIsRipe, bedStage } from './garden.js';
import { seasonForDay, dayInSeason, weatherInfo } from './seasons.js';
import { currentContract, doneCount } from './contracts.js';
import { drawFeel } from './feel.js';

export const LAYOUT = {
  hudH: 62,
  garden: { x: 24, y: 76, cols: 4, rows: 3, bedW: 200, bedH: 138, gapX: 16, gapY: 14 },
  panel: { x: 900, y: 76, w: 356, h: 478 },
  toolbar: { y: 566, h: 140 },
};

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function bedRect(i) {
  const g = LAYOUT.garden;
  const col = i % g.cols, row = Math.floor(i / g.cols);
  return {
    x: g.x + col * (g.bedW + g.gapX),
    y: g.y + row * (g.bedH + g.gapY),
    w: g.bedW, h: g.bedH,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawSkyline(ctx, state, W, H) {
  const night = state.night;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (night) {
    grad.addColorStop(0, PALETTE.skyNightTop);
    grad.addColorStop(1, PALETTE.skyNightBottom);
  } else {
    grad.addColorStop(0, PALETTE.skyDayTop);
    grad.addColorStop(1, PALETTE.skyDayBottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Moon or sun.
  if (night) {
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath(); ctx.arc(1150, 110, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.skyNightTop;
    ctx.beginPath(); ctx.arc(1138, 102, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy] of [[120, 90], [300, 60], [520, 100], [760, 55], [980, 80], [60, 150], [420, 140]]) {
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(1150, 110, 30, 0, Math.PI * 2); ctx.fill();
  }
  // Grey city below: two rows of rooftops with lit windows.
  for (const [bx, bw, bh, shade] of [[0, 180, 120, 0], [170, 130, 170, 1], [290, 220, 100, 0], [500, 150, 150, 1], [640, 190, 110, 0], [820, 140, 160, 1], [950, 180, 120, 0], [1120, 160, 140, 1]]) {
    ctx.fillStyle = shade ? PALETTE.skylineNear : PALETTE.skylineFar;
    ctx.fillRect(bx, 560 - bh, bw, bh);
    ctx.fillStyle = night ? PALETTE.windowLit : PALETTE.windowDark;
    for (let wy = 560 - bh + 14; wy < 540; wy += 26) {
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 26) {
        if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 10, 12);
      }
    }
  }
  // Rooftop floor.
  ctx.fillStyle = '#4a3a2c';
  ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = '#5d4a38';
  ctx.fillRect(0, 560, W, 6);
}

function drawBed(ctx, state, bed, hover, now) {
  const r = bedRect(bed.index);
  const ripe = bedIsRipe(bed);
  // Wooden frame.
  ctx.fillStyle = PALETTE.bedWoodDark;
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.fill();
  ctx.fillStyle = PALETTE.bedWood;
  rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  // Soil: colour follows moisture (dry pale -> wet dark), compost darker.
  const m = bed.moisture;
  ctx.fillStyle = bed.compost ? PALETTE.soilRich : (m > 50 ? PALETTE.soilWet : PALETTE.soilDry);
  rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 6); ctx.fill();
  if (!bed.unlocked) {
    ctx.fillStyle = 'rgba(20,16,10,0.72)';
    rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 6); ctx.fill();
    text(ctx, '🔒 5 🪙', r.x + r.w / 2, r.y + r.h / 2 - 4, 26, '#f4ead8', 'center');
    text(ctx, 'click to open', r.x + r.w / 2, r.y + r.h / 2 + 22, 14, '#cbb98f', 'center');
    return;
  }
  if (!bed.tilled) {
    text(ctx, 'untilled', r.x + r.w / 2, r.y + r.h / 2 - 2, 18, '#cbb98f', 'center');
    text(ctx, 'hoe (Q) to till', r.x + r.w / 2, r.y + r.h / 2 + 22, 13, '#a98f6a', 'center');
    return;
  }
  // Moisture bar along the bed's bottom.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(r.x + 10, r.y + r.h - 18, r.w - 20, 8);
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(r.x + 10, r.y + r.h - 18, (r.w - 20) * (m / 100), 8);
  text(ctx, `💧${Math.round(m)}%`, r.x + r.w - 12, r.y + r.h - 22, 12, '#bfe3ff', 'right');
  if (bed.compost) text(ctx, '🌿 compost', r.x + 12, r.y + 24, 12, '#b8e6a0', 'left');
  if (bed.crop) {
    const stage = bedStage(bed);
    const cx = r.x + r.w / 2, cy = r.y + r.h - 28;
    // Ripe beds glow so the harvest moment reads at a glance.
    if (ripe) {
      ctx.strokeStyle = PALETTE.ripeGlow; ctx.lineWidth = 3;
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 6); ctx.stroke();
      text(ctx, '★ RIPE ★', cx, r.y + 26, 16, PALETTE.ripeGlow, 'center');
    } else {
      text(ctx, STAGE_NAMES[stage], cx, r.y + 26, 13, '#e8dcc0', 'center');
    }
    drawCrop(ctx, bed.crop, stage, cx, cy, 62, state.night);
    text(ctx, CROPS[bed.crop].name, cx, r.y + r.h - 22, 12, '#e8dcc0', 'center');
  } else {
    text(ctx, 'empty · tilled', r.x + r.w / 2, r.y + r.h / 2 - 2, 15, '#d8c9a8', 'center');
    text(ctx, 'plant a seed (1-6)', r.x + r.w / 2, r.y + r.h / 2 + 20, 13, '#a98f6a', 'center');
  }
  if (bed.pest) {
    const bob = Math.sin(now / 160 + bed.index) * 4;
    text(ctx, bed.pest === 'aphid' ? '🐛' : '🐦', r.x + r.w - 26, r.y + 40 + bob, 30, '#ffffff', 'center');
    text(ctx, bed.pest === 'aphid' ? 'APHIDS!' : 'CROW!', r.x + r.w - 26, r.y + 58 + bob, 11, '#ff9a9a', 'center');
  }
  if (hover && hover.kind === 'bed' && hover.index === bed.index) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke();
  }
}

function drawCalendar(ctx, state, x, y, w) {
  // 28-day year strip: 4 seasons x 7 days, current day ringed.
  const cellW = (w - 8) / 28;
  const cellH = 26;
  for (let d = 1; d <= 28; d++) {
    const season = seasonForDay(d);
    const cx = x + 4 + (d - 1) * cellW;
    ctx.fillStyle = SEASON_COLORS[season.id];
    ctx.globalAlpha = d === state.day ? 1 : 0.45;
    rr(ctx, cx + 1, y, cellW - 2, cellH, 3); ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      rr(ctx, cx, y - 1, cellW, cellH + 2, 4); ctx.stroke();
    }
  }
  const season = seasonForDay(state.day);
  text(ctx, `${season.icon} ${season.name.toUpperCase()} · DAY ${state.day}/28 · day ${dayInSeason(state.day)} of 7`, x + 4, y + cellH + 17, 14, PALETTE.hudText, 'left');
  const bonus = SEASONS.find((s) => s.id === season.id);
  text(ctx, `Season bonus: ${CROPS[bonus.bonusCrop].name} ×${bonus.mult}`, x + w - 4, y + cellH + 17, 14, PALETTE.gold, 'right');
}

function drawHud(ctx, state, input, areas) {
  const W = 1280;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, W, LAYOUT.hudH);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, LAYOUT.hudH - 2, W, 2);
  // Title + day.
  text(ctx, '🌱 EMBERROOT', 16, 30, 26, PALETTE.accent, 'left');
  text(ctx, state.night ? '🌙 NIGHT' : weatherInfo(state.weather).icon + ' ' + weatherInfo(state.weather).label, 16, 52, 14, PALETTE.hudMuted, 'left');
  // Calendar strip (centre).
  drawCalendar(ctx, state, 250, 8, 560);
  // Coins, water, contract, mute (right).
  text(ctx, `🪙 ${state.coins}`, 850, 32, 28, PALETTE.gold, 'left');
  text(ctx, `💧 can ${state.canPours}/6 · barrel ${state.barrel}/10`, 850, 54, 13, PALETTE.water, 'left');
  const done = doneCount(state.contracts);
  text(ctx, `📜 CONTRACT ${done}/7`, 1060, 32, 22, done === 7 ? PALETTE.ok : PALETTE.hudText, 'left');
  const cur = currentContract(state.contracts);
  text(ctx, cur ? `${cur.n}: ${cur.text} (${cur.progress}/${cur.need})` : 'All contracts done!', 1060, 54, 13, PALETTE.hudMuted, 'left');
  areas.push({ kind: 'mute', x: 1240, y: 8, w: 30, h: 46 });
  text(ctx, '🔊', 1255, 38, 22, '#ffffff', 'center');
}

function drawPanel(ctx, state, input, areas) {
  const p = LAYOUT.panel;
  ctx.fillStyle = PALETTE.panelBg;
  rr(ctx, p.x, p.y, p.w, p.h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5;
  rr(ctx, p.x, p.y, p.w, p.h, 12); ctx.stroke();
  let y = p.y + 22;
  // Seeds.
  text(ctx, '🌰 SEEDS — click to buy 1', p.x + 16, y, 15, PALETTE.hudText, 'left');
  y += 8;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const rowY = y + 8;
    const sel = CROP_ORDER[input.seedIndex] === id;
    if (sel) {
      ctx.fillStyle = 'rgba(255,140,66,0.25)';
      rr(ctx, p.x + 8, rowY - 4, p.w - 16, 26, 6); ctx.fill();
    }
    drawCropIcon(ctx, id, p.x + 30, rowY + 9, 10);
    text(ctx, crop.name, p.x + 48, rowY + 14, 14, PALETTE.hudText, 'left');
    text(ctx, `${crop.days}d · ${crop.sell}🪙`, p.x + 168, rowY + 14, 12, PALETTE.hudMuted, 'left');
    text(ctx, `×${state.seeds[id] || 0}`, p.x + 248, rowY + 14, 15, '#ffffff', 'left');
    text(ctx, `buy ${crop.price}🪙`, p.x + p.w - 20, rowY + 14, 12, PALETTE.gold, 'right');
    areas.push({ kind: 'buy-seed', id, x: p.x + 8, y: rowY - 4, w: p.w - 16, h: 26 });
    y += 26;
  }
  y += 10;
  // Harvest.
  text(ctx, '🧺 HARVEST — click a row to sell all', p.x + 16, y, 15, PALETTE.hudText, 'left');
  y += 8;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const n = state.harvest[id] || 0;
    const rowY = y + 8;
    drawCropIcon(ctx, id, p.x + 30, rowY + 9, 10);
    text(ctx, crop.name, p.x + 48, rowY + 14, 14, n > 0 ? PALETTE.hudText : PALETTE.hudMuted, 'left');
    text(ctx, `×${n}`, p.x + 248, rowY + 14, 15, n > 0 ? '#ffffff' : PALETTE.hudMuted, 'left');
    if (n > 0) text(ctx, `sell ${n * crop.sell}🪙`, p.x + p.w - 20, rowY + 14, 12, PALETTE.gold, 'right');
    if (n > 0) areas.push({ kind: 'sell', id, x: p.x + 8, y: rowY - 4, w: p.w - 16, h: 24 });
    y += 24;
  }
  y += 8;
  // Contracts list.
  text(ctx, '📜 SEASON CONTRACTS', p.x + 16, y, 14, PALETTE.hudText, 'left');
  y += 6;
  for (const c of state.contracts) {
    const rowY = y + 8;
    text(ctx, c.done ? '✅' : (c === currentContract(state.contracts) ? '▶️' : '⬜'), p.x + 26, rowY + 11, 12, '#ffffff', 'left');
    text(ctx, `${c.n}. ${c.text}`, p.x + 48, rowY + 11, 12, c.done ? PALETTE.hudMuted : PALETTE.hudText, 'left');
    text(ctx, c.done ? `+${c.reward}🪙` : `${c.progress}/${c.need}`, p.x + p.w - 20, rowY + 11, 12, c.done ? PALETTE.ok : PALETTE.gold, 'right');
    y += 15;
  }
}

function drawGardener(ctx, state, input, x, y) {
  // The gardener, standing on the rooftop edge, holding the selected tool.
  // The watering can in hand is a criterion-1 element: it must be visible.
  ctx.save();
  ctx.translate(x, y);
  // Body: overalls + shirt.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, -16, -52, 32, 52, 8); ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(-16, -52, 32, 12);
  // Head + straw hat.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(0, -64, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(0, -74, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-11, -86, 22, 12);
  // Arm + tool in hand.
  ctx.strokeStyle = '#f0c8a0'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10, -44); ctx.lineTo(30, -30); ctx.stroke();
  if (input.tool === 'can') {
    ctx.fillStyle = '#4db2ff';
    rr(ctx, 26, -46, 30, 18, 4); ctx.fill();
    ctx.fillStyle = '#2b7fc4';
    ctx.fillRect(52, -42, 14, 5);
    ctx.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(66 + i * 3, -34 + i * 6, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'WATERING CAN', 40, 14, 11, PALETTE.water, 'left');
  } else if (input.tool === 'hoe') {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(28, -52); ctx.lineTo(48, -18); ctx.stroke();
    ctx.fillStyle = '#c0c8d0';
    ctx.fillRect(42, -22, 14, 10);
    text(ctx, 'HOE', 40, 14, 11, '#cbb98f', 'left');
  } else {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(28, -52); ctx.lineTo(44, -24); ctx.stroke();
    ctx.fillStyle = '#c0c8d0';
    ctx.beginPath(); ctx.moveTo(44, -24); ctx.lineTo(54, -12); ctx.lineTo(38, -10); ctx.closePath(); ctx.fill();
    text(ctx, 'TROWEL — whack pests!', 40, 14, 11, '#ff9a9a', 'left');
  }
  ctx.restore();
}

function drawToolbar(ctx, state, input, areas) {
  const t = LAYOUT.toolbar;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, t.y, 1280, t.h);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, t.y, 1280, 2);
  // Gardener with the tool in hand.
  drawGardener(ctx, state, input, 70, t.y + 108);
  // Tool buttons.
  const tools = [
    { id: 'hoe', label: '🪓 HOE', key: 'Q', hint: 'till / open' },
    { id: 'can', label: '💧 WATER', key: 'W', hint: 'water a bed' },
    { id: 'trowel', label: '🔨 TROWEL', key: 'E', hint: 'whack pests' },
  ];
  let bx = 150;
  for (const tool of tools) {
    const sel = input.tool === tool.id;
    ctx.fillStyle = sel ? PALETTE.accent : PALETTE.hudBgSoft;
    rr(ctx, bx, t.y + 16, 110, 56, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#ffffff' : PALETTE.hudLine; ctx.lineWidth = sel ? 2.5 : 1.5;
    rr(ctx, bx, t.y + 16, 110, 56, 8); ctx.stroke();
    text(ctx, tool.label, bx + 55, t.y + 40, 17, '#ffffff', 'center');
    text(ctx, `${tool.key} · ${tool.hint}`, bx + 55, t.y + 60, 11, PALETTE.hudMuted, 'center');
    areas.push({ kind: 'tool', id: tool.id, x: bx, y: t.y + 16, w: 110, h: 56 });
    bx += 122;
  }
  // Seed slots 1-6.
  text(ctx, 'SEEDS (click to select)', bx + 6, t.y + 30, 12, PALETTE.hudMuted, 'left');
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const sel = input.seedIndex === i;
    const sx = bx + i * 62;
    ctx.fillStyle = sel ? 'rgba(255,140,66,0.35)' : PALETTE.hudBgSoft;
    rr(ctx, sx, t.y + 38, 54, 54, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#ffffff' : PALETTE.hudLine; ctx.lineWidth = sel ? 2.5 : 1.5;
    rr(ctx, sx, t.y + 38, 54, 54, 8); ctx.stroke();
    drawCropIcon(ctx, id, sx + 27, t.y + 60, 12);
    text(ctx, `${i + 1}`, sx + 6, t.y + 52, 11, PALETTE.hudMuted, 'left');
    text(ctx, `×${state.seeds[id] || 0}`, sx + 27, t.y + 88, 12, '#ffffff', 'center');
    areas.push({ kind: 'seed', id, index: i, x: sx, y: t.y + 38, w: 54, h: 54 });
  }
  // Sleep + autopilot + help.
  const sx = bx + 6 * 62 + 16;
  ctx.fillStyle = '#5b4a8a';
  rr(ctx, sx, t.y + 16, 150, 56, 8); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  rr(ctx, sx, t.y + 16, 150, 56, 8); ctx.stroke();
  text(ctx, '🌙 SLEEP (Space)', sx + 75, t.y + 40, 17, '#ffffff', 'center');
  text(ctx, 'end the day → night', sx + 75, t.y + 60, 11, '#d8c9f0', 'center');
  areas.push({ kind: 'sleep', x: sx, y: t.y + 16, w: 150, h: 56 });
  const ax = sx + 162;
  ctx.fillStyle = PALETTE.hudBgSoft;
  rr(ctx, ax, t.y + 16, 96, 56, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine; ctx.lineWidth = 1.5;
  rr(ctx, ax, t.y + 16, 96, 56, 8); ctx.stroke();
  text(ctx, '▶ AUTO (A)', ax + 48, t.y + 40, 15, '#ffffff', 'center');
  text(ctx, 'autopilot plays', ax + 48, t.y + 60, 11, PALETTE.hudMuted, 'center');
  areas.push({ kind: 'autopilot', x: ax, y: t.y + 16, w: 96, h: 56 });
  // Message line (clear of the gardener's tool label at x < 230).
  text(ctx, state.message, 250, t.y + 118, 16, PALETTE.hudText, 'left');
  text(ctx, 'H help · M mute · click a bed to act with the selected tool', 250, t.y + 136, 12, PALETTE.hudMuted, 'left');
}

function drawTitle(ctx, state, areas, now) {
  ctx.fillStyle = 'rgba(10,12,20,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '🌱 EMBERROOT', 640, 170, 84, '#ffd166', 'center');
  text(ctx, 'the last rooftop garden', 640, 215, 30, '#f4ead8', 'center');
  text(ctx, '6 crops · 7 season contracts · 4 seasons · 12 beds · night glowberries', 640, 258, 20, '#bfe8ff', 'center');
  text(ctx, 'Grow ember-lit crops by day, moonlit glowberries by night —', 640, 300, 18, '#d8c9a8', 'center');
  text(ctx, 'the last green roof in a city that forgot how to grow.', 640, 326, 18, '#d8c9a8', 'center');
  // Buttons.
  const buttons = [
    { id: 'new', label: '🌱  NEW GARDEN', sub: 'start Day 1, Spring' },
    { id: 'continue', label: '▶  CONTINUE', sub: 'pick up your saved garden', disabled: !state.hasSave },
    { id: 'autopilot', label: '▶  AUTOPILOT', sub: 'watch the garden play itself' },
  ];
  let by = 380;
  for (const b of buttons) {
    ctx.fillStyle = b.disabled ? '#3a4a5c' : (b.id === 'new' ? PALETTE.accent : PALETTE.hudBgSoft);
    rr(ctx, 490, by, 300, 52, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    rr(ctx, 490, by, 300, 52, 10); ctx.stroke();
    text(ctx, b.label, 640, by + 24, 20, '#ffffff', 'center');
    text(ctx, b.sub, 640, by + 44, 12, '#d8c9a8', 'center');
    if (!b.disabled) areas.push({ kind: 'title', id: b.id, x: 490, y: by, w: 300, h: 52 });
    by += 64;
  }
  text(ctx, 'Mouse + keyboard · 1-6 seeds · Q/W/E tools · Space sleep · H help', 640, 620, 14, PALETTE.hudMuted, 'center');
}

function drawSummary(ctx, state, summary, areas) {
  ctx.fillStyle = 'rgba(10,12,20,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 390, y = 130, w = 500, h = 420;
  ctx.fillStyle = PALETTE.panelBg;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.night; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, `🌙 NIGHT ${summary.day} — ${summary.season}`, 640, y + 44, 26, PALETTE.night, 'center');
  text(ctx, `Weather was ${summary.weather}`, 640, y + 74, 15, PALETTE.hudMuted, 'center');
  const lines = [
    `🌙 Moonmelons drank the moonlight: +${summary.nightGrown} grew`,
    `☀️ Day crops grew at dawn: +${summary.dayGrown} beds`,
    summary.stalled > 0 ? `💧 ${summary.stalled} beds stalled — dry soil, water them` : '💧 No bed went thirsty',
    `🌱 ${summary.growing} crops growing · 🪙 ${summary.coins} coins`,
    `📜 Contract ${summary.contract}/7 in progress`,
  ];
  let ly = y + 120;
  for (const line of lines) {
    text(ctx, line, 640, ly, 17, PALETTE.hudText, 'center');
    ly += 34;
  }
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, 490, y + 320, 300, 52, 10); ctx.fill();
  text(ctx, '☀️  WAKE UP — DAY ' + (summary.day + 1), 640, y + 353, 20, '#ffffff', 'center');
  areas.push({ kind: 'wake', x: 490, y: y + 320, w: 300, h: 52 });
  text(ctx, 'Soil moisture carried over — watered beds keep growing.', 640, y + 400, 13, PALETTE.hudMuted, 'center');
}

function drawYearEnd(ctx, state, areas) {
  ctx.fillStyle = 'rgba(10,12,20,0.65)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '🌻 THE YEAR IS DONE', 640, 170, 48, '#ffd166', 'center');
  text(ctx, `28 days · ${state.stats.harvested} harvested · ${state.stats.earned} coins earned · ${doneCount(state.contracts)}/7 contracts`, 640, 225, 20, '#f4ead8', 'center');
  text(ctx, state.stats.earned >= 150 ? 'The rooftop feeds the whole block now. The city remembers green.' : 'A good first year. The soil remembers every seed.', 640, 265, 18, '#d8c9a8', 'center');
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, 490, 320, 300, 52, 10); ctx.fill();
  text(ctx, '🌱  NEW YEAR', 640, 353, 20, '#ffffff', 'center');
  areas.push({ kind: 'newyear', x: 490, y: 320, w: 300, h: 52 });
}

function drawHelp(ctx, state, areas) {
  ctx.fillStyle = 'rgba(10,12,20,0.7)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 340, y = 90, w = 600, h = 520;
  ctx.fillStyle = PALETTE.panelBg;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, 'HOW TO GARDEN', 640, y + 40, 26, '#ffd166', 'center');
  const lines = [
    ['🪓 Hoe (Q)', 'Till a bed. Locked beds cost 5 coins to open.'],
    ['🌰 Seeds (1-6)', 'Pick a seed, click a tilled bed to plant it.'],
    ['💧 Water (W)', 'One pour = +40% soil moisture. Moisture carries overnight.'],
    ['🌙 Sleep (Space)', 'Night grows moonmelons; dawn grows the rest. Dry beds stall.'],
    ['🧺 Harvest', 'Click a ripe bed (★ RIPE ★) or sell from the harvest list.'],
    ['🔨 Trowel (E)', 'Whack aphids and crows before they eat your work.'],
    ['📜 Contracts', 'Finish all 7 season contracts for bonus coins.'],
    ['🌧 Rain', 'Fills the barrel and waters every bed for free.'],
    ['🌿 Compost', '5 coins a bag: faster growth, and Emberpepper needs it.'],
  ];
  let ly = y + 84;
  for (const [a, b] of lines) {
    text(ctx, a, x + 30, ly, 17, PALETTE.hudText, 'left');
    text(ctx, b, x + 210, ly, 15, PALETTE.hudMuted, 'left');
    ly += 40;
  }
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, 540, y + 440, 200, 44, 8); ctx.fill();
  text(ctx, 'GOT IT', 640, y + 470, 18, '#ffffff', 'center');
  areas.push({ kind: 'close-help', x: 540, y: y + 440, w: 200, h: 44 });
}

// Main entry: draw the whole frame. `g` = { state, input, feel, areas, now, summary }.
export function renderGame(ctx, g) {
  const { state, input, feel, areas } = g;
  areas.length = 0;
  ctx.save();
  if (feel.shakeX || feel.shakeY) ctx.translate(feel.shakeX, feel.shakeY);
  drawSkyline(ctx, state, 1280, 720);
  // Bed hit areas first (under panels, so panels win the click).
  for (const bed of state.beds) {
    const r = bedRect(bed.index);
    areas.push({ kind: 'bed', index: bed.index, x: r.x, y: r.y, w: r.w, h: r.h });
  }
  for (const bed of state.beds) drawBed(ctx, state, bed, input.hover, g.now);
  drawPanel(ctx, state, input, areas);
  drawHud(ctx, state, input, areas);
  drawToolbar(ctx, state, input, areas);
  drawFeel(ctx, feel);
  // Overlays by screen.
  if (state.screen === 'title') drawTitle(ctx, state, areas, g.now);
  else if (state.screen === 'summary') drawSummary(ctx, state, g.summary, areas);
  else if (state.screen === 'yearend') drawYearEnd(ctx, state, areas);
  else if (state.screen === 'help') drawHelp(ctx, state, areas);
  ctx.restore();
}
