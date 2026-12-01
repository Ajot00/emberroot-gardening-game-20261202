// feel.js — particles, floating numbers, screen shake. One job: make
// every action answer at once, on the same frame the player acts.
// No game logic lives here — only juice, driven by events from main.js.
import { PALETTE } from './palette.js';

export function newFeel() {
  return { particles: [], floats: [], shake: 0, shakeX: 0, shakeY: 0 };
}

export function burst(feel, x, y, color, n = 14, speed = 120) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    feel.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0.6 + Math.random() * 0.4, max: 1, size: 2 + Math.random() * 4, color,
    });
  }
}

export function waterSplash(feel, x, y) {
  for (let i = 0; i < 10; i++) {
    feel.particles.push({
      x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 50,
      life: 0.5, max: 0.5, size: 2 + Math.random() * 3, color: PALETTE.water,
    });
  }
}

export function floatText(feel, x, y, text, color = PALETTE.gold, big = false) {
  feel.floats.push({ x, y, text, color, life: 1.1, max: 1.1, big });
}

export function shake(feel, amount = 6) {
  feel.shake = Math.max(feel.shake, amount);
}

export function updateFeel(feel, dt) {
  for (const p of feel.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  feel.particles = feel.particles.filter((p) => p.life > 0);
  for (const f of feel.floats) {
    f.life -= dt;
    f.y -= 42 * dt;
  }
  feel.floats = feel.floats.filter((f) => f.life > 0);
  if (feel.shake > 0) {
    feel.shake = Math.max(0, feel.shake - dt * 22);
    feel.shakeX = (Math.random() - 0.5) * feel.shake;
    feel.shakeY = (Math.random() - 0.5) * feel.shake;
  } else {
    feel.shakeX = 0; feel.shakeY = 0;
  }
}

export function drawFeel(ctx, feel) {
  for (const p of feel.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of feel.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.max));
    ctx.font = f.big ? 'bold 30px system-ui, sans-serif' : 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,16,10,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
