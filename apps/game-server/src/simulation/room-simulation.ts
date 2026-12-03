import type { Room } from "../rooms/room.js";

import { updatePlayerMovement } from "./movement.js";
import { updateVerticalPhysics } from "./vertical-physics.js";
import { resolveGroundCollision } from "./collision.js";

// --------------------------------------------------
// Room Simulation
// --------------------------------------------------

export function simulateRoom(room: Room, deltaTime: number): void {
  // Only simulate active rooms.
  if (room.status !== "active") {
    return;
  }

  // Validate simulation time.
  if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
    return;
  }

  // Update every player in the room.
  for (const player of room.players) {
    // 1. Horizontal movement.
    updatePlayerMovement(player, deltaTime);

    // 2. Gravity and jumping.
    updateVerticalPhysics(player, deltaTime);

    // 3. Ground collision.
    resolveGroundCollision(player);
  }

  // 4. Advance the room simulation tick.
  room.tick++;
}
