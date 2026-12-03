// --------------------------------------------------
// Game Simulation Configuration
// --------------------------------------------------

export const gameConfig = {
  // Simulation frequency.
  tickRate: 20,

  // Duration of one simulation tick in milliseconds.
  tickInterval: 1000 / 20,

  // Horizontal movement configuration.
  movement: {
    baseSpeed: 6,
  },

  // Vertical physics configuration.
  physics: {
    gravity: 24,
    jumpVelocity: 9,
    groundY: 0,
  },
} as const;
