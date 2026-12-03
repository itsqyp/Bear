// --------------------------------------------------
// Game Simulation Configuration
// --------------------------------------------------

export const gameConfig = {
  // Simulation frequency.
  tickRate: 20,

  // Duration of one simulation tick in milliseconds.
  tickInterval: 1000 / 20,

  // Player movement configuration.
  movement: {
    // Baseline movement speed in world units per second.
    baseSpeed: 6,
  },
} as const;
