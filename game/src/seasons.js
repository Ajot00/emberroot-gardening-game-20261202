// seasons.js — the 28-day calendar. One job: know what day it is, what
// season that is, what the season rewards, and what the weather does.
// The calendar is always on screen, and every number it shows comes from
// the same state the game logic uses — no fake counters.
import { SEASONS, WEATHER, YEAR_DAYS, DAYS_PER_SEASON } from './config.js';
import { doneCount, currentContract } from './contracts.js';

export function seasonForDay(day) {
  const idx = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - dayInSeason(day);
}

// Roll the day's weather from the seeded RNG: 55% sunny, 25% cloudy, 20% rain.
export function rollWeather(rng) {
  const r = rng.next();
  if (r < 0.55) return 'sunny';
  if (r < 0.8) return 'cloudy';
  return 'rainy';
}

export function weatherInfo(key) {
  return WEATHER[key] || WEATHER.sunny;
}

// Season bonus for a crop right now: the crop's own bonus season, or the
// calendar's featured crop. Returns the multiplier (1, 2 or 3).
export function seasonBonus(crop, day) {
  const season = seasonForDay(day);
  if (crop.bonus.season === season.id) return crop.bonus.mult;
  return 1;
}

// Build the day-end summary: what happened overnight, in plain numbers.
export function buildDaySummary(state, nightGrown, dawn) {
  const season = seasonForDay(state.day);
  return {
    day: state.day,
    season: season.name,
    weather: weatherInfo(state.weather).label,
    nightGrown: nightGrown.length,
    dayGrown: dawn.grown.length,
    stalled: dawn.stalled.length,
    growing: state.beds.filter((b) => b.crop).length,
    coins: state.coins,
    contract: currentContract(state.contracts) ? currentContract(state.contracts).n : 7,
    contractsDone: doneCount(state.contracts),
  };
}

export function isYearEnd(day) {
  return day >= YEAR_DAYS;
}
