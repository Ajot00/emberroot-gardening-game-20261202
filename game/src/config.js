// config.js — EMBERROOT tuning: every number the game runs on lives here.
// One place, one job: change a number here and the whole game follows it.
// Fixed default seed makes every run reproducible (same seed + same inputs
// = same garden), which is what the autopilot and the screenshots rely on.
export const GAME_TITLE = 'EMBERROOT';
export const GAME_SUBTITLE = 'the last rooftop garden';
export const SEED = 20261202;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const YEAR_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const BED_COUNT = 12;
export const BED_UNLOCK_COST = 5; // coins to unlock beds 7-12 (first 6 are open)
export const CAN_POURS = 6; // watering-can capacity, pours per fill
export const BARREL_MAX = 10; // rain-barrel capacity
export const BARREL_REFILL = 2; // barrel refill each dawn (full on rain days)
export const WATER_PER_POUR = 40; // moisture added by one pour (0-100)
export const MOISTURE_LOSS_PER_DAY = 25; // moisture a bed loses overnight
export const RAIN_MOISTURE = 20; // moisture rain adds to every bed
export const COMPOST_COST = 5; // coins for one bag of compost
export const START_COINS = 30;
export const START_SEEDS = {
  sproutbean: 6, sunroot: 4, moonmelon: 2, glowberry: 3, emberpepper: 2, frostturnip: 2,
};

// Crop table: days = days to ripe; price = seed cost; sell = harvest value;
// bonus = season multiplier { season, mult }; regrow = harvests before replant;
// nightOnly / winterOnly = planting or growth restriction.
export const CROPS = {
  sproutbean: {
    id: 'sproutbean', name: 'Sproutbean', days: 1, price: 2, sell: 5,
    bonus: { season: 'spring', mult: 2 }, regrow: 0, nightOnly: false, winterOnly: false,
    needsCompost: false, blurb: 'Fast cash. In the ground today, on the plate tomorrow.',
  },
  sunroot: {
    id: 'sunroot', name: 'Sunroot', days: 2, price: 4, sell: 10,
    bonus: { season: 'summer', mult: 2 }, regrow: 0, nightOnly: false, winterOnly: false,
    needsCompost: false, blurb: 'The rooftop staple. Loves a long summer afternoon.',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', days: 3, price: 8, sell: 26,
    bonus: { season: 'autumn', mult: 2 }, regrow: 0, nightOnly: true, winterOnly: false,
    needsCompost: false, blurb: 'Grows only after dark. Drink the moonlight, pay in silver.',
  },
  glowberry: {
    id: 'glowberry', name: 'Glowberry', days: 2, price: 6, sell: 12,
    bonus: { season: 'autumn', mult: 2 }, regrow: 3, nightOnly: false, winterOnly: false,
    needsCompost: false, blurb: 'Pick it and it grows back. Three harvests, one planting.',
  },
  emberpepper: {
    id: 'emberpepper', name: 'Emberpepper', days: 4, price: 10, sell: 34,
    bonus: { season: 'summer', mult: 3 }, regrow: 0, nightOnly: false, winterOnly: false,
    needsCompost: true, blurb: 'Slow, hot, worth it. Only roots in composted soil.',
  },
  frostturnip: {
    id: 'frostturnip', name: 'Frostturnip', days: 3, price: 7, sell: 22,
    bonus: { season: 'winter', mult: 3 }, regrow: 0, nightOnly: false, winterOnly: true,
    needsCompost: false, blurb: 'Winter only. Sweetens in the frost, sleeps in the heat.',
  },
};
export const CROP_ORDER = ['sproutbean', 'sunroot', 'moonmelon', 'glowberry', 'emberpepper', 'frostturnip'];

// Seasons: 7 days each, 28-day year. bonusCrop is the family the season rewards.
export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌱', bonusCrop: 'sproutbean', mult: 2, days: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'summer', name: 'Summer', icon: '☀️', bonusCrop: 'sunroot', mult: 2, days: [8, 9, 10, 11, 12, 13, 14] },
  { id: 'autumn', name: 'Autumn', icon: '🍂', bonusCrop: 'glowberry', mult: 2, days: [15, 16, 17, 18, 19, 20, 21] },
  { id: 'winter', name: 'Winter', icon: '❄️', bonusCrop: 'frostturnip', mult: 3, days: [22, 23, 24, 25, 26, 27, 28] },
];

// The 7 numbered season contracts. kind: harvest (count of a crop) or coins.
export const CONTRACTS = [
  { n: 1, title: 'First Sprouts', text: 'Harvest 4 Sproutbean', kind: 'harvest', crop: 'sproutbean', need: 4, reward: 8 },
  { n: 2, title: 'Sunroot Supper', text: 'Harvest 6 Sunroot', kind: 'harvest', crop: 'sunroot', need: 6, reward: 14 },
  { n: 3, title: 'Moonlit Melons', text: 'Harvest 3 Moonmelon', kind: 'harvest', crop: 'moonmelon', need: 3, reward: 20 },
  { n: 4, title: 'Berry Lanterns', text: 'Harvest 8 Glowberry', kind: 'harvest', crop: 'glowberry', need: 8, reward: 18 },
  { n: 5, title: 'Ember Feast', text: 'Harvest 2 Emberpepper', kind: 'harvest', crop: 'emberpepper', need: 2, reward: 26 },
  { n: 6, title: 'Frost Table', text: 'Harvest 4 Frostturnip', kind: 'harvest', crop: 'frostturnip', need: 4, reward: 22 },
  { n: 7, title: 'Rooftop Ledger', text: 'Earn 150 coins in total', kind: 'coins', need: 150, reward: 30 },
];

// Weather: rolled once per day from the seeded RNG. Rain refills the barrel.
export const WEATHER = {
  sunny: { label: 'Sunny', rain: false, icon: '☀' },
  cloudy: { label: 'Cloudy', rain: false, icon: '☁' },
  rainy: { label: 'Rainy', rain: true, icon: '🌧' },
};

// Pests: aphids stall a bed, crows steal ripe crops. Spawned by the seeded RNG.
export const PESTS = {
  aphid: { name: 'Aphid swarm', hp: 1, damage: 'stalls growth', icon: '🐛' },
  crow: { name: 'Crow', hp: 1, damage: 'steals ripe crops', icon: '🐦' },
};
export const APHID_SPAWN_CHANCE = 0.45; // per night, at most one swarm
export const CROW_SPAWN_CHANCE = 0.35; // per night, only when a crop is ripe
export const CROW_STEAL_DAYS = 1; // a crow left alone steals after this many nights

// Keyboard map (every action is clickable too — no keyboard-only action).
export const KEYS = {
  seeds: ['1', '2', '3', '4', '5', '6'],
  hoe: 'q', can: 'w', trowel: 'e', sleep: ' ', help: 'h', mute: 'm', autopilot: 'a',
};
