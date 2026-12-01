// main.js — the game loop and wiring. One job: own the screens (title /
// play / summary / year-end / help), route every click and key to the one
// action it means, and keep the numbers honest by calling the modules.
// No game rule lives here that a module does not already own.
import { CANVAS_W, CANVAS_H, SEED, YEAR_DAYS, CROPS } from './config.js';
import { newGame, saveGame, loadGame, clearSave, advanceDay, snapshot } from './state.js';
import { newInput, selectedSeed, selectSeed, selectTool, hitAt, keyAction } from './input.js';
import { renderGame } from './render.js';
import {
  tillBed, plantSeed, waterBed, harvestBed, compostBed, refillCan,
  sellHarvest, buySeed, nightTick, dawnTick, bedIsRipe,
} from './garden.js';
import { spawnPests, pestOvernight, whackPest } from './pests.js';
import { onHarvest, onEarnings, claimReward, currentContract, doneCount } from './contracts.js';
import { buildDaySummary, seasonForDay } from './seasons.js';
import { newFeel, burst, waterSplash, floatText, shake, updateFeel } from './feel.js';
import { newAudio, sfx, startNightPad, stopNightPad, toggleMute } from './audio.js';
import { newAutopilot, autopilotTick } from './autopilot.js';
import { PALETTE } from './palette.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let state = newGame(SEED);
state.hasSave = !!loadGame();
const input = newInput();
const feel = newFeel();
const audio = newAudio();
const auto = newAutopilot();
const areas = [];
let summary = null;
let mode = 'tool'; // 'tool' | 'plant' — plant mode plants the selected seed
let lastFrame = performance.now();

function setMessage(msg) {
  state.message = msg;
  state.messageAt = performance.now();
}

function bedCenter(index) {
  const g = { x: 24, y: 76, bedW: 200, bedH: 138, gapX: 16, gapY: 14 };
  const col = index % 4, row = Math.floor(index / 4);
  return { x: g.x + col * (g.bedW + g.gapX) + g.bedW / 2, y: g.y + row * (g.bedH + g.gapY) + g.bedH / 2 };
}

function settleContracts(completed) {
  for (const c of completed) {
    const reward = claimReward(state, c);
    setMessage(`📜 Contract ${c.n} complete! +${reward} coins — ${c.title}`);
    sfx.contract(audio);
    floatText(feel, 640, 200, `CONTRACT ${c.n} DONE! +${reward} 🪙`, PALETTE.gold, true);
    shake(feel, 4);
  }
}

function checkEarningsContract() {
  settleContracts(onEarnings(state.contracts, state.totalEarned));
}

// --- The action handle: every way to act, used by clicks, keys AND the autopilot. ---
const game = {
  state,
  setTool(tool) { selectTool(input, tool); mode = 'tool'; },
  plant(cropId, bedIndex) {
    const bed = state.beds[bedIndex];
    const res = plantSeed(state, bed, cropId);
    if (res.ok) {
      state.stats.planted += 1;
      const c = bedCenter(bedIndex);
      burst(feel, c.x, c.y + 20, PALETTE.leaf, 10, 90);
      sfx.plant(audio);
      setMessage(res.msg);
    } else {
      sfx.error(audio);
      setMessage(res.msg);
    }
    return res;
  },
  bedAction(bedIndex, force) {
    const bed = state.beds[bedIndex];
    const c = bedCenter(bedIndex);
    if (force === 'harvest' || bedIsRipe(bed)) {
      const res = harvestBed(state, bed);
      if (res.ok) {
        burst(feel, c.x, c.y - 20, PALETTE.ripeGlow, 18, 140);
        floatText(feel, c.x, c.y - 40, `+1 ${CROPS[res.crop].name} · ${res.value}🪙`, PALETTE.gold, true);
        if (res.bonus) floatText(feel, c.x, c.y - 70, 'SEASON BONUS ×2!', PALETTE.gold);
        sfx.harvest(audio);
        setMessage(res.msg + (res.bonus ? ' (season bonus!)' : ''));
        settleContracts(onHarvest(state.contracts, res.crop));
        checkEarningsContract();
      } else { sfx.error(audio); setMessage(res.msg); }
      return res;
    }
    if (bed.pest) {
      const res = whackPest(state, bed);
      burst(feel, c.x, c.y - 20, '#ff9a9a', 16, 150);
      shake(feel, 5);
      sfx.pest(audio);
      setMessage(res.msg);
      return res;
    }
    if (mode === 'plant') return game.plant(selectedSeed(input), bedIndex);
    if (input.tool === 'hoe') {
      const res = tillBed(state, bed);
      if (res.ok) { burst(feel, c.x, c.y + 20, '#8a6a42', 10, 80); sfx.till(audio); }
      else sfx.error(audio);
      setMessage(res.msg);
      return res;
    }
    if (input.tool === 'can') {
      const res = waterBed(state, bed);
      if (res.ok) {
        state.stats.watered += 1;
        waterSplash(feel, c.x, c.y + 10);
        sfx.water(audio);
      } else sfx.error(audio);
      setMessage(res.msg);
      return res;
    }
    // trowel on a pest-free bed: nothing to whack.
    setMessage('No pest here — switch to the hoe or the can.');
    return { ok: false, msg: 'No pest here' };
  },
  buy(cropId) {
    const res = buySeed(state, cropId);
    if (res.ok) sfx.coin(audio); else sfx.error(audio);
    setMessage(res.msg);
    return res;
  },
  sell(cropId) {
    const res = sellHarvest(state, cropId);
    if (res.ok) { sfx.coin(audio); checkEarningsContract(); } else sfx.error(audio);
    setMessage(res.msg);
    return res;
  },
  refill() {
    const res = refillCan(state);
    if (res.ok) sfx.water(audio); else sfx.error(audio);
    setMessage(res.msg);
    return res;
  },
  compost(bedIndex) {
    const res = compostBed(state, state.beds[bedIndex]);
    if (res.ok) sfx.plant(audio); else sfx.error(audio);
    setMessage(res.msg);
    return res;
  },
  sleep() {
    if (state.screen !== 'play') return;
    sfx.sleep(audio);
    const report = advanceDay(state, {
      garden: { nightTick, dawnTick },
      pests: { spawnPests, pestOvernight },
    });
    summary = buildDaySummary(state, report.nightGrown, report.dawn);
    summary.stolen = report.stolen;
    summary.spawned = report.spawned;
    state.night = true;
    state.screen = 'summary';
    startNightPad(audio);
    saveGame(state);
    if (state.day > YEAR_DAYS) {
      state.screen = 'yearend';
      state.night = false;
      stopNightPad(audio);
      clearSave();
      state.hasSave = false;
    }
  },
  wake() {
    if (state.screen !== 'summary') return;
    state.screen = 'play';
    state.night = false;
    stopNightPad(audio);
    setMessage(`Day ${state.day} — ${seasonForDay(state.day).name}. The garden waits.`);
  },
  newGame() {
    state = newGame(SEED);
    game.state = state;
    state.hasSave = !!loadGame();
    state.screen = 'play';
    setMessage('Day 1 — Spring. Till a bed, plant a seed, water it.');
  },
};

function toggleAutopilot() {
  auto.on = !auto.on;
  setMessage(auto.on ? '▶ Autopilot playing — press A to take over.' : '⏸ Autopilot off — the garden is yours.');
}

function dispatchHit(area) {
  if (!area) return;
  switch (area.kind) {
    case 'bed': game.bedAction(area.index); break;
    case 'tool': game.setTool(area.id); sfx.click(audio); break;
    case 'seed': selectSeed(input, area.index); mode = 'plant'; sfx.click(audio); setMessage(`Planting ${selectedSeed(input)} — click a tilled bed.`); break;
    case 'buy-seed': game.buy(area.id); break;
    case 'sell': game.sell(area.id); break;
    case 'sleep': game.sleep(); break;
    case 'autopilot': toggleAutopilot(); break;
    case 'mute': toggleMute(audio); setMessage(audio.muted ? '🔇 Muted.' : '🔊 Sound on.'); break;
    case 'title':
      if (area.id === 'new') game.newGame();
      else if (area.id === 'continue') {
        const saved = loadGame();
        if (saved) { state = saved; game.state = state; state.screen = 'play'; setMessage(`Welcome back — Day ${state.day}.`); }
      } else if (area.id === 'autopilot') { game.newGame(); auto.on = true; }
      break;
    case 'wake': game.wake(); break;
    case 'newyear': game.newGame(); break;
    case 'close-help': state.screen = 'play'; break;
    default: break;
  }
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  input.mouse.x = x; input.mouse.y = y;
  input.hover = hitAt(areas, x, y);
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  // First click wakes the audio context (browser gesture rule).
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  dispatchHit(hitAt(areas, x, y));
});

window.addEventListener('keydown', (e) => {
  if (e.key === ' ') e.preventDefault();
  const action = keyAction(input, e.key);
  if (!action) return;
  switch (action.type) {
    case 'seed': mode = 'plant'; setMessage(`Planting ${selectedSeed(input)} — click a tilled bed.`); break;
    case 'tool': mode = 'tool'; break;
    case 'sleep': game.sleep(); break;
    case 'help': state.screen = state.screen === 'help' ? 'play' : 'help'; break;
    case 'mute': toggleMute(audio); break;
    case 'autopilot': toggleAutopilot(); break;
    case 'confirm':
      if (state.screen === 'summary') game.wake();
      else if (state.screen === 'title') game.newGame();
      break;
    case 'close': if (state.screen === 'help') state.screen = 'play'; break;
    default: break;
  }
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  updateFeel(feel, dt);
  autopilotTick(auto, game, now);
  renderGame(ctx, { state, input, feel, areas, now, summary });
  requestAnimationFrame(frame);
}

// Read-only live snapshot for automation and debugging. It exposes state,
// never changes it, and selects no scene: the game is always the real game.
window.__emberroot = {
  version: 'emberroot-1.0.0',
  snapshot: () => snapshot(state),
  autopilot: (on) => { auto.on = !!on; return auto.on; },
  act: game,
  state: () => state,
};
requestAnimationFrame(frame);
