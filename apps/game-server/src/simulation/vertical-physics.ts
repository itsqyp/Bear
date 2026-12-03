import type { Player } from "../players/player.js";

import { gameConfig } from "../config/game.config.js";

// --------------------------------------------------
// Vertical Physics
// --------------------------------------------------

export function updateVerticalPhysics(player: Player, deltaTime: number): void {
  if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
    return;
  }

  // Process jump request.
  if (player.jumpRequested) {
    if (player.isGrounded) {
      player.verticalVelocity = gameConfig.physics.jumpVelocity;
      player.isGrounded = false;
    }

    // Consume the request even if the player is airborne.
    player.jumpRequested = false;
  }

  // Apply gravity.
  player.verticalVelocity -= gameConfig.physics.gravity * deltaTime;

  // semi-implicit Euler integration step.

  // Update vertical position.
  player.position.y += player.verticalVelocity * deltaTime;
}
