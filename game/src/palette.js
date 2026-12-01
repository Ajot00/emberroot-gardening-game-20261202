// palette.js — the one palette. Every colour the game draws comes from
// here, so the dusk-teal / ember-orange / glowberry-violet look stays
// consistent across beds, plants, sky and UI. One flavour system only:
// the night garden — so the palette is dusk first, green second.
export const PALETTE = {
  // Sky + city: the greyed-out city below the last green roof.
  skyDayTop: '#2e6f7e', skyDayBottom: '#8fc1b5',
  skyNightTop: '#171233', skyNightBottom: '#3b2a63',
  skylineFar: '#5d6b7a', skylineNear: '#3c4654',
  windowLit: '#ffd97a', windowDark: '#2a3242',
  // Soil + beds: the hero surface.
  soilDry: '#6b4a2f', soilWet: '#4a3220', soilRich: '#3d2c1e',
  bedEdge: '#2c1e12', bedWood: '#7a5230', bedWoodDark: '#5d3d22',
  // Crops, one unmistakable hue each (readable at every growth stage).
  sproutbean: '#7ed957', sunroot: '#ffb400', moonmelon: '#c9b8ff',
  glowberry: '#b967ff', emberpepper: '#ff5a2a', frostturnip: '#bfe8ff',
  // Leaves, stems, flowers.
  leaf: '#3f9e4d', leafDark: '#2b7a38', stem: '#2f7a33',
  flower: '#fff3b0', ripeGlow: '#ffe066',
  // UI: warm paper on dark slate, ember for action, violet for night.
  hudBg: '#1d2733', hudBgSoft: '#26313f', hudText: '#f4ead8',
  hudMuted: '#a9b4c0', hudLine: '#3a4a5c',
  panelBg: '#22303e', panelEdge: '#46586c',
  accent: '#ff8c42', accentSoft: '#ffb37a', gold: '#ffd166',
  danger: '#ff6b6b', ok: '#7ed957', night: '#b967ff',
  water: '#4db2ff', waterDark: '#2b7fc4',
  textDark: '#241a12', textLight: '#f4ead8',
};

// Season tints for the calendar strip and skyline accents.
export const SEASON_COLORS = {
  spring: '#7ed957', summer: '#ffb400', autumn: '#ff8c42', winter: '#bfe8ff',
};

// Growth-stage tints: sprout -> growing -> flowering -> ripe.
export function stageTint(cropId, stage) {
  const base = PALETTE[cropId] || '#7ed957';
  if (stage === 0) return '#8fd07a';
  if (stage === 1) return '#5cb85c';
  if (stage === 2) return base;
  return base;
}
