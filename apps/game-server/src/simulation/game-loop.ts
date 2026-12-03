import { performance } from "node:perf_hooks";

import { gameConfig } from "../config/game.config.js";
import { roomManager } from "../rooms/room-manager.js";

import { simulateRoom } from "./room-simulation.js";
import { broadcastRoomState } from "./state-broadcaster.js";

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

    // Process every room independently.
    for (const room of roomManager.getAll()) {
      try {
        // 1. Update the authoritative room simulation.
        simulateRoom(room, deltaTime);

        // 2. Broadcast the updated room state.
        broadcastRoomState(room);
      } catch (error) {
        console.error(`[GameLoop] Failed to process room ${room.id}:`, error);
      }
    }
  }, gameConfig.tickInterval);
}
