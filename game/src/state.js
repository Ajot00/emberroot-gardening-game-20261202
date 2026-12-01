// state.js — the game state. One job: hold every number the game shows
// (coins, seeds, harvest, beds, day, contracts, water) and save/load it.
// Nothing on screen is a fake counter: the HUD reads this object, and this
// object alone. Save is localStorage, guarded — a blocked store never
// breaks the game.
import { SEED, START_COINS, START_SEEDS, BARREL_MAX, CAN_POURS } from './config.js';
import { makeRng } from './rng.js';
import { newGarden, bedIsRipe } from './garden.js';
import { newContracts } from './contracts.js';
import { seasonForDay, rollWeather } from './seasons.js';

export const SAVE_KEY = 'emberroot-save-v1';

export function newGame(seed = SEED) {
  const rng = makeRng(seed);
  const state = {
    seed,
    day: 1,
    season: 'spring',
    weather: rollWeather(rng),
    coins: START_COINS,
    totalEarned: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    beds: newGarden(),
    contracts: newContracts(),
    contractIndex: 0,
    canPours: CAN_POURS,
    barrel: 6,
    compostBags: 1,
    rng,
    stats: { planted: 0, harvested: 0, sold: 0, earned: 0, watered: 0, pestsCleared: 0, daysSlept: 0 },
    screen: 'title', // title | play | summary | yearend | help
    night: false, // true while the night summary is up
    message: 'Welcome to the last rooftop garden.',
    messageAt: 0,
  };
  state.season = seasonForDay(1).id;
  return state;
}

// Advance to the next day. Runs the night tick, pest spawns, the dawn tick,
// weather roll and barrel refill. Returns a report for the summary panel.
export function advanceDay(state, parts) {
  const { nightTick, dawnTick } = parts.garden;
  const { spawnPests, pestOvernight } = parts.pests;
  const nightGrown = nightTick(state);
  const stolen = pestOvernight(state);
  const dawn = dawnTick(state, state.weather === 'rainy' ? { rain: true } : null);
  const spawned = spawnPests(state);
  state.day += 1;
  state.season = seasonForDay(state.day).id;
  state.weather = rollWeather(state.rng);
  state.barrel = state.weather === 'rainy' ? BARREL_MAX : Math.min(BARREL_MAX, state.barrel + 2);
  state.stats.daysSlept += 1;
  return { nightGrown, stolen, dawn, spawned, day: state.day, season: state.season, weather: state.weather };
}

export function saveGame(state) {
  try {
    const data = {
      day: state.day, coins: state.coins, totalEarned: state.totalEarned,
      seeds: state.seeds, harvest: state.harvest, beds: state.beds,
      contracts: state.contracts, canPours: state.canPours, barrel: state.barrel,
      compostBags: state.compostBags, stats: state.stats, seed: state.seed,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const state = newGame(data.seed || SEED);
    Object.assign(state, {
      day: data.day, coins: data.coins, totalEarned: data.totalEarned,
      seeds: data.seeds, harvest: data.harvest, beds: data.beds,
      contracts: data.contracts, canPours: data.canPours, barrel: data.barrel,
      compostBags: data.compostBags, stats: data.stats,
    });
    state.season = seasonForDay(state.day).id;
    state.screen = 'title';
    return state;
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* store unavailable */ }
}

// A flat snapshot for the HUD, the capture script and the summary panel.
export function snapshot(state) {
  return {
    day: state.day, season: state.season, weather: state.weather,
    coins: state.coins, totalEarned: state.totalEarned,
    seeds: { ...state.seeds }, harvest: { ...state.harvest },
    canPours: state.canPours, barrel: state.barrel,
    contractsDone: state.contracts.filter((c) => c.done).length,
    contractsTotal: state.contracts.length,
    currentContract: state.contracts.find((c) => !c.done) || null,
    beds: state.beds.map((b) => ({
      index: b.index, unlocked: b.unlocked, tilled: b.tilled, compost: b.compost,
      crop: b.crop, progress: b.progress, moisture: b.moisture, pest: b.pest,
      ripe: bedIsRipe(b),
    })),
    ripeCount: state.beds.filter((b) => bedIsRipe(b)).length,
    pestCount: state.beds.filter((b) => b.pest).length,
    screen: state.screen, night: state.night,
    stats: { ...state.stats },
  };
}
