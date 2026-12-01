// garden.js — the beds. One job: everything that happens to a bed —
// tilling, planting, watering, soil moisture, growth, harvest, compost.
// Moisture carries between days: an unwatered bed dries out and its crop
// stalls, so water spent today is still working tomorrow.
import { BED_COUNT, BED_UNLOCK_COST, CROPS, WATER_PER_POUR, MOISTURE_LOSS_PER_DAY, RAIN_MOISTURE } from './config.js';
import { growthStage } from './crops.js';

export function newBed(index) {
  return {
    index,
    unlocked: index < 6, // first 6 beds are open; 7-12 cost coins to unlock
    tilled: false,
    compost: false, // composted soil: +1 growth/day and required by Emberpepper
    crop: null, // crop id or null
    progress: 0, // growth days accumulated
    regrowsLeft: 0, // glowberry harvests remaining before replanting
    moisture: 30, // soil moisture 0..100, carries between days
    pest: null, // 'aphid' | 'crow' | null
    pestNights: 0, // nights a pest has sat on this bed
  };
}

export function newGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(newBed(i));
  return beds;
}

export function bedIsRipe(bed) {
  if (!bed.crop) return false;
  return bed.progress >= CROPS[bed.crop].days;
}

export function bedStage(bed) {
  if (!bed.crop) return -1;
  return growthStage(bed.crop, bed.progress, CROPS[bed.crop].days);
}

// --- Actions: each returns { ok, msg, ... } so the UI can answer at once. ---

export function unlockBed(state, bed) {
  if (bed.unlocked) return { ok: false, msg: 'Bed already open' };
  if (state.coins < BED_UNLOCK_COST) return { ok: false, msg: `Need ${BED_UNLOCK_COST} coins to open this bed` };
  state.coins -= BED_UNLOCK_COST;
  bed.unlocked = true;
  return { ok: true, msg: `Bed ${bed.index + 1} opened!`, coins: -BED_UNLOCK_COST };
}

export function tillBed(state, bed) {
  if (!bed.unlocked) return unlockBed(state, bed);
  if (bed.tilled) return { ok: false, msg: 'Already tilled' };
  if (bed.crop) return { ok: false, msg: 'A crop is growing here' };
  bed.tilled = true;
  return { ok: true, msg: `Bed ${bed.index + 1} tilled` };
}

export function plantSeed(state, bed, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, msg: 'No such seed' };
  if (!bed.unlocked) return { ok: false, msg: 'Open this bed first (5 coins)' };
  if (!bed.tilled) return { ok: false, msg: 'Till the bed first (hoe)' };
  if (bed.crop) return { ok: false, msg: 'Something already grows here' };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, msg: `No ${crop.name} seeds — buy some` };
  if (crop.needsCompost && !bed.compost) return { ok: false, msg: 'Emberpepper needs composted soil' };
  if (crop.winterOnly && state.season !== 'winter') return { ok: false, msg: 'Frostturnip only grows in Winter' };
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.progress = 0;
  bed.regrowsLeft = crop.regrow;
  return { ok: true, msg: `${crop.name} planted`, crop: cropId };
}

export function waterBed(state, bed) {
  if (!bed.tilled) return { ok: false, msg: 'Till the bed first' };
  if (state.canPours <= 0) return { ok: false, msg: 'Can is empty — refill at the barrel' };
  if (bed.moisture >= 100) return { ok: false, msg: 'Soil is soaked already' };
  state.canPours -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
  return { ok: true, msg: `Watered (soil ${bed.moisture}%)`, moisture: bed.moisture };
}

export function harvestBed(state, bed) {
  if (!bed.crop) return { ok: false, msg: 'Nothing to harvest here' };
  if (!bedIsRipe(bed)) {
    const stage = bedStage(bed);
    return { ok: false, msg: `Not ripe yet — ${['Sprout', 'Growing', 'Flowering'][stage] || 'growing'}` };
  }
  const crop = CROPS[bed.crop];
  const seasonMult = state.season === crop.bonus.season ? crop.bonus.mult : 1;
  const value = crop.sell * seasonMult;
  state.harvest[bed.crop] = (state.harvest[bed.crop] || 0) + 1;
  state.stats.harvested += 1;
  // Coins arrive at the sale, not at the harvest: the crop goes into the
  // harvest inventory first (worth `value` coins when sold). totalEarned
  // only moves on sales, contract rewards and crow bounties, so no coin
  // is ever counted twice.
  const harvestedCrop = bed.crop;
  if (bed.regrowsLeft > 0) {
    // Glowberry: regrows without replanting, one stage back.
    bed.regrowsLeft -= 1;
    bed.progress = Math.max(0, crop.days - 1);
  } else {
    bed.crop = null;
    bed.progress = 0;
  }
  return { ok: true, msg: `Harvested 1 ${crop.name} (worth ${value} coins)`, crop: harvestedCrop, value, bonus: seasonMult > 1 };
}

export function compostBed(state, bed) {
  if (!bed.tilled) return { ok: false, msg: 'Till the bed first' };
  if (bed.compost) return { ok: false, msg: 'Already composted' };
  if (bed.crop) return { ok: false, msg: 'Compost an empty bed' };
  if (state.coins < 5) return { ok: false, msg: 'Need 5 coins for compost' };
  state.coins -= 5;
  bed.compost = true;
  return { ok: true, msg: 'Composted — crops grow faster here', coins: -5 };
}

export function refillCan(state) {
  if (state.barrel <= 0) return { ok: false, msg: 'Barrel is empty — wait for rain' };
  if (state.canPours >= 6) return { ok: false, msg: 'Can is already full' };
  const take = Math.min(state.barrel, 6 - state.canPours);
  state.barrel -= take;
  state.canPours += take;
  return { ok: true, msg: `Can refilled +${take} pours` };
}

// --- Day cycle: night tick (moonmelon only) then dawn tick (day crops). ---

// Night: moonmelons drink the moonlight. Only night crops advance here.
export function nightTick(state) {
  const grown = [];
  for (const bed of state.beds) {
    if (!bed.crop || bed.pest === 'aphid') continue;
    const crop = CROPS[bed.crop];
    if (crop.nightOnly && bed.moisture > 0 && bed.progress < crop.days) {
      bed.progress += 1;
      grown.push(bed.index);
    }
  }
  return grown;
}

// Dawn: day crops advance if their soil is still moist; soil dries out.
export function dawnTick(state, weather) {
  const grown = [];
  const stalled = [];
  for (const bed of state.beds) {
    if (!bed.crop) { bed.moisture = Math.max(0, bed.moisture - 10); continue; }
    const crop = CROPS[bed.crop];
    if (crop.nightOnly) { bed.moisture = Math.max(0, bed.moisture - MOISTURE_LOSS_PER_DAY); continue; }
    if (bed.pest === 'aphid') {
      stalled.push(bed.index);
      bed.moisture = Math.max(0, bed.moisture - MOISTURE_LOSS_PER_DAY);
      continue;
    }
    if (bed.moisture > 0 && bed.progress < crop.days) {
      bed.progress += 1 + (bed.compost ? 1 : 0);
      if (bed.progress > crop.days) bed.progress = crop.days;
      grown.push(bed.index);
    } else if (bed.progress < crop.days) {
      stalled.push(bed.index);
    }
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_LOSS_PER_DAY);
  }
  if (weather && weather.rain) {
    for (const bed of state.beds) bed.moisture = Math.min(100, bed.moisture + RAIN_MOISTURE);
  }
  return { grown, stalled };
}

// Sell one crop's whole harvest stock. Returns coins gained.
export function sellHarvest(state, cropId) {
  const n = state.harvest[cropId] || 0;
  if (n <= 0) return { ok: false, msg: `No ${CROPS[cropId].name} to sell` };
  const crop = CROPS[cropId];
  const seasonMult = state.season === crop.bonus.season ? crop.bonus.mult : 1;
  const value = n * crop.sell * seasonMult;
  state.harvest[cropId] = 0;
  state.coins += value;
  state.stats.earned += value;
  state.totalEarned += value;
  state.stats.sold += n;
  return { ok: true, msg: `Sold ${n} ${crop.name} for ${value} coins`, value };
}

export function buySeed(state, cropId, qty = 1) {
  const crop = CROPS[cropId];
  const cost = crop.price * qty;
  if (state.coins < cost) return { ok: false, msg: `Need ${cost} coins for ${qty} ${crop.name} seed` };
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + qty;
  return { ok: true, msg: `Bought ${qty} ${crop.name} seed`, coins: -cost };
}
