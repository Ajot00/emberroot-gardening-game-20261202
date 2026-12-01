// autopilot.js — the attract-mode autopilot. One job: play the REAL game
// through the same actions a player uses (till, plant, water, harvest,
// whack, buy, sell, sleep), so the title screen is alive and the
// screenshot states are reached by playing, never by staging. It is a
// game feature, not a scene selector: it knows nothing about screenshots.
import { CROPS, CROP_ORDER } from './config.js';
import { bedIsRipe } from './garden.js';

export function newAutopilot() {
  return { on: false, step: 0, waitUntil: 0, plan: [] };
}

// One tick: perform the next highest-priority real action. `game` is the
// action handle main.js passes in (bed, buy, sell, sleep, wake, tools).
export function autopilotTick(auto, game, now) {
  if (!auto.on) return;
  if (now < auto.waitUntil) return;
  auto.waitUntil = now + 150; // one real action every 150 ms
  const s = game.state;
  if (s.screen === 'summary') { game.wake(); return; }
  if (s.screen === 'yearend') { game.newGame(); return; }
  if (s.screen !== 'play') return;

  // 1. Whack pests first — they eat the work.
  const pestBed = s.beds.find((b) => b.pest);
  if (pestBed) { game.setTool('trowel'); game.bedAction(pestBed.index); return; }

  // 2. Harvest anything ripe (glowberry regrows, so this also re-plants nothing).
  const ripeBed = s.beds.find((b) => bedIsRipe(b));
  if (ripeBed) { game.bedAction(ripeBed.index, 'harvest'); return; }

  // 3. Open a locked bed when the open garden is full and coins allow.
  // (Late priority: early coins stay for seeds, so Day 1 still shows coins.)
  const locked = s.beds.find((b) => !b.unlocked);
  const openFree = s.beds.find((b) => b.unlocked && (!b.tilled || !b.crop));
  if (locked && !openFree && s.coins >= 5) { game.setTool('hoe'); game.bedAction(locked.index); return; }

  // 4. Till an untilled open bed.
  const untilled = s.beds.find((b) => b.unlocked && !b.tilled && !b.crop);
  if (untilled) { game.setTool('hoe'); game.bedAction(untilled.index); return; }

  // 5. Plant a seed in an empty tilled bed — stagger crops so the garden
  // always shows several growth stages at once.
  const empty = s.beds.find((b) => b.tilled && !b.crop);
  if (empty) {
    const pick = pickSeedForBed(s, empty);
    if (pick) { game.plant(pick, empty.index); return; }
  }

  // 6. Water the thirstiest planted bed.
  const thirsty = s.beds
    .filter((b) => b.crop && b.moisture < 60)
    .sort((a, b) => a.moisture - b.moisture)[0];
  if (thirsty && s.canPours > 0) { game.setTool('can'); game.bedAction(thirsty.index); return; }

  // 7. Refill the can at the barrel.
  if (s.canPours < 3 && s.barrel > 0) { game.refill(); return; }

  // 8. Sell harvest stock to fund seeds (keep one of each for the shelf).
  for (const id of CROP_ORDER) {
    if ((s.harvest[id] || 0) >= 3) { game.sell(id); return; }
  }

  // 9. Buy a seed we are out of, cheapest first, when coins allow.
  for (const id of CROP_ORDER) {
    if ((s.seeds[id] || 0) === 0 && s.coins >= CROPS[id].price) { game.buy(id); return; }
  }

  // 10. Compost one empty bed for the emberpepper, once.
  const compostTarget = s.beds.find((b) => b.tilled && !b.crop && !b.compost);
  if (compostTarget && s.coins >= 12 && s.seeds.emberpepper > 0) { game.compost(compostTarget.index); return; }

  // 11. Nothing left to do today: sleep.
  game.sleep();
}

// Choose a seed for an empty bed: rotate through the crops by bed index so
// the garden holds a spread, preferring the season bonus crop.
function pickSeedForBed(state, bed) {
  const seasonBonus = { spring: 'sproutbean', summer: 'sunroot', autumn: 'glowberry', winter: 'frostturnip' }[state.season];
  const rotation = [...CROP_ORDER];
  const start = bed.index % rotation.length;
  const ordered = [];
  for (let i = 0; i < rotation.length; i++) ordered.push(rotation[(start + i) % rotation.length]);
  // Season bonus crop leads only on every third bed, so the garden shows a
  // spread of crops (and growth stages) instead of one monoculture.
  if (bed.index % 3 === 0) ordered.sort((a, b) => (a === seasonBonus ? -1 : b === seasonBonus ? 1 : 0));
  for (const id of ordered) {
    if ((state.seeds[id] || 0) <= 0) continue;
    const crop = CROPS[id];
    if (crop.needsCompost && !bed.compost) continue;
    if (crop.winterOnly && state.season !== 'winter') continue;
    return id;
  }
  return null;
}
