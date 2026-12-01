// pests.js — aphids and crows, the garden's combat. One job: spawn pests
// by the seeded RNG, let the gardener whack them with the trowel, and make
// an ignored pest cost something real (stalled growth, stolen ripe crops).
import { APHID_SPAWN_CHANCE, CROW_SPAWN_CHANCE, CROW_STEAL_DAYS } from './config.js';
import { bedIsRipe } from './garden.js';

// Overnight pest spawns, rolled from the seeded RNG. Returns what appeared.
export function spawnPests(state) {
  const spawned = [];
  const freeBeds = state.beds.filter((b) => b.crop && !b.pest);
  if (freeBeds.length > 0 && state.rng.chance(APHID_SPAWN_CHANCE)) {
    const bed = state.rng.pick(freeBeds);
    bed.pest = 'aphid';
    bed.pestNights = 0;
    spawned.push({ type: 'aphid', bed: bed.index });
  }
  const ripeBeds = state.beds.filter((b) => bedIsRipe(b) && !b.pest);
  if (ripeBeds.length > 0 && state.rng.chance(CROW_SPAWN_CHANCE)) {
    const bed = state.rng.pick(ripeBeds);
    bed.pest = 'crow';
    bed.pestNights = 0;
    spawned.push({ type: 'crow', bed: bed.index });
  }
  return spawned;
}

// Whack a pest with the trowel. One hit clears it — instant feedback.
export function whackPest(state, bed) {
  if (!bed.pest) return { ok: false, msg: 'No pest here' };
  const type = bed.pest;
  bed.pest = null;
  bed.pestNights = 0;
  state.stats.pestsCleared += 1;
  if (type === 'crow') {
    state.coins += 2; // saved the crop: a small bounty
    state.stats.earned += 2;
    state.totalEarned += 2;
    return { ok: true, msg: 'Crow chased off! +2 coins saved', type };
  }
  return { ok: true, msg: 'Aphids squished — bed grows again', type };
}

// Overnight pest damage: a crow left alone steals a ripe crop; an aphid
// already stalls growth in the dawn tick. Returns what was lost.
export function pestOvernight(state) {
  const lost = [];
  for (const bed of state.beds) {
    if (!bed.pest) continue;
    bed.pestNights += 1;
    if (bed.pest === 'crow' && bed.pestNights >= CROW_STEAL_DAYS && bedIsRipe(bed)) {
      const stolen = bed.crop;
      bed.crop = null;
      bed.progress = 0;
      bed.pest = null;
      bed.pestNights = 0;
      lost.push({ type: 'crow', bed: bed.index, crop: stolen });
    }
  }
  return lost;
}

export function pestCount(state) {
  return state.beds.filter((b) => b.pest).length;
}
