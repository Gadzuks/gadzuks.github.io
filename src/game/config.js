// Tuning for the colony defense game. Distances are in layout units and are
// multiplied by the layout's scale (U) so the game plays the same on a phone
// and a wide monitor. Times are seconds.

export const START = { gold: 160, wood: 100 };

export const INCOME = {
  every: 1,
  commandGold: 2,
  commandWood: 1,
  cottageGold: 1.25,
};

export const UNITS = {
  soldier: {
    label: "Soldier",
    cost: { gold: 60, wood: 0 },
    train: 3.5,
    hp: 60,
    speed: 74,
    range: 200,
    damage: 10,
    rate: 1.05,
    accuracy: 0.9,
    radius: 9,
    veteranKills: 10,
  },
  sniper: {
    label: "Sniper",
    cost: { gold: 110, wood: 20 },
    train: 5.5,
    hp: 45,
    speed: 62,
    range: 400,
    damage: 48,
    rate: 2.3,
    accuracy: 0.97,
    radius: 9,
    veteranKills: 7,
  },
};

export const VETERAN = { rate: 0.72, hp: 30 };

export const TOWER = {
  cost: { gold: 90, wood: 50 },
  build: 3,
  hp: 320,
  range: 270,
  damage: 12,
  rate: 0.75,
  radius: 15,
};

export const ZOMBIES = {
  walker: { hp: 44, speed: 36, damage: 6, rate: 0.9, radius: 8, bounty: 4, wallMultiplier: 1 },
  runner: { hp: 30, speed: 100, damage: 5, rate: 0.55, radius: 7.5, bounty: 5, wallMultiplier: 1 },
  brute: { hp: 380, speed: 20, damage: 26, rate: 1.4, radius: 15, bounty: 25, wallMultiplier: 2.2 },
};

export const WALL = { hp: 320, stoneMultiplier: 2, upgradeCost: { gold: 150, wood: 110 }, rebuildWood: 30, woodPerHp: 0.1, repairTime: 1.3 };

// Footprints as on-screen half-width and half-depth (times U), used for
// collision so nothing stands on a roof
export const FOOTPRINTS = { command: [50, 19], cottage: [29, 13], tower: [13, 7] };

export const BUILDINGS = {
  command: { hp: 1000, radius: 52 },
  cottage: { hp: 260, radius: 28 },
};

export const WAVES = {
  total: 5,
  firstCountdown: 32,
  countdown: 26,
  trickleEvery: 6,
};

// The horde for wave n (1-based). Endless waves keep scaling.
export function waveComposition(n) {
  const scale = n > WAVES.total ? 1.22 ** (n - WAVES.total) : 1;
  return {
    walker: Math.round((14 + 8 * (n - 1)) * scale),
    runner: n >= 2 ? Math.round((4 + 4 * (n - 2)) * scale) : 0,
    brute: n >= 3 ? Math.round((2 + (n - 3)) * scale) : 0,
    duration: Math.min(30, 10 + 2.5 * n),
  };
}
