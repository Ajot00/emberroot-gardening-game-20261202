// contracts.js — the 7 numbered season contracts. One job: the mission
// list. Each contract names a concrete harvest or earnings goal, pays coins
// on completion, and unlocks the next. The counter (CONTRACT n/7) is in the
// HUD on every frame, backed by this real progress — never a fake number.
import { CONTRACTS } from './config.js';

export function newContracts() {
  return CONTRACTS.map((c) => ({ ...c, progress: 0, done: false }));
}

// Current contract: the first one not done, or null when all 7 are done.
export function currentContract(contracts) {
  return contracts.find((c) => !c.done) || null;
}

export function doneCount(contracts) {
  return contracts.filter((c) => c.done).length;
}

// Feed a harvest event into the contracts. Returns completed contracts.
export function onHarvest(contracts, cropId, count = 1) {
  const completed = [];
  for (const c of contracts) {
    if (c.done) continue;
    if (c.kind === 'harvest' && c.crop === cropId) {
      c.progress += count;
      if (c.progress >= c.need) { c.done = true; completed.push(c); }
    }
  }
  return completed;
}

// Feed total earnings into the coin contract. Returns completed contracts.
export function onEarnings(contracts, totalEarned) {
  const completed = [];
  for (const c of contracts) {
    if (c.done) continue;
    if (c.kind === 'coins') {
      c.progress = totalEarned;
      if (c.progress >= c.need) { c.done = true; completed.push(c); }
    }
  }
  return completed;
}

// Pay out a completed contract's reward. Returns the coins paid.
export function claimReward(state, contract) {
  state.coins += contract.reward;
  state.stats.earned += contract.reward;
  state.totalEarned += contract.reward;
  return contract.reward;
}
