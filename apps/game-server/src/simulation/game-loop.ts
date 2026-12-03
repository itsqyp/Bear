import { performance } from "node:perf_hooks";

import { gameConfig } from "../config/game.config.js";
import { roomManager } from "../rooms/room-manager.js";

import { simulateRoom } from "./room-simulation.js";

// --------------------------------------------------
// Game Loop
// --------------------------------------------------

export function startGameLoop(): NodeJS.Timeout {
  let previousTime = performance.now();

  console.log(`[GameLoop] Started at ${gameConfig.tickRate} ticks per second.`);

  return setInterval(() => {
    const currentTime = performance.now();

    // Calculate elapsed time in seconds.
    const deltaTime = (currentTime - previousTime) / 1000;

    previousTime = currentTime;

    // Simulate every room independently.
    for (const room of roomManager.getAll()) {
      try {
        simulateRoom(room, deltaTime);
      } catch (error) {
        console.error(
          `[GameLoop] Simulation failed for room ${room.id}:`,
          error,
        );
      }
    }
  }, gameConfig.tickInterval);
}
