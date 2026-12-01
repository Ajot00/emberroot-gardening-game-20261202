// input.js — mouse + keyboard. One job: turn clicks and keys into game
// actions, and remember what the player is holding (tool + seed) and
// hovering. Every action is clickable — no keyboard-only action exists.
import { CROP_ORDER, KEYS } from './config.js';

export function newInput() {
  return {
    tool: 'can', // hoe | can | trowel
    seedIndex: 0, // index into CROP_ORDER
    hover: null, // { kind, index } of the hovered hit area
    mouse: { x: 0, y: 0, down: false },
  };
}

export function selectedSeed(input) {
  return CROP_ORDER[input.seedIndex];
}

export function selectSeed(input, index) {
  input.seedIndex = ((index % CROP_ORDER.length) + CROP_ORDER.length) % CROP_ORDER.length;
}

export function selectTool(input, tool) {
  if (tool === 'hoe' || tool === 'can' || tool === 'trowel') input.tool = tool;
}

// A hit area: { kind, x, y, w, h, index?, id? }. Returns the topmost area
// containing (x, y), or null. Areas are registered by the renderer each
// frame, so clicks always match what is drawn.
export function hitAt(areas, x, y) {
  for (let i = areas.length - 1; i >= 0; i--) {
    const a = areas[i];
    if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return a;
  }
  return null;
}

// Key handling: returns an action name for main.js to execute, or null.
export function keyAction(input, key) {
  const k = key.toLowerCase();
  if (KEYS.seeds.includes(k)) {
    selectSeed(input, Number(k) - 1);
    return { type: 'seed', index: Number(k) - 1 };
  }
  if (k === KEYS.hoe) { selectTool(input, 'hoe'); return { type: 'tool', tool: 'hoe' }; }
  if (k === KEYS.can) { selectTool(input, 'can'); return { type: 'tool', tool: 'can' }; }
  if (k === KEYS.trowel) { selectTool(input, 'trowel'); return { type: 'tool', tool: 'trowel' }; }
  if (k === KEYS.sleep) return { type: 'sleep' };
  if (k === KEYS.help) return { type: 'help' };
  if (k === KEYS.mute) return { type: 'mute' };
  if (k === KEYS.autopilot) return { type: 'autopilot' };
  if (k === 'enter') return { type: 'confirm' };
  if (k === 'escape') return { type: 'close' };
  return null;
}
