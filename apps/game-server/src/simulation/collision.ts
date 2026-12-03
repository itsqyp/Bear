import type { Player } from "../players/player.js";

import { gameConfig } from "../config/game.config.js";

// --------------------------------------------------
// Ground Collision
// --------------------------------------------------

export function resolveGroundCollision(player: Player): void {
  const groundY = gameConfig.physics.groundY;

  // Player has reached or crossed the ground.
  if (player.position.y <= groundY) {
    player.position.y = groundY;

    player.verticalVelocity = 0;

    player.isGrounded = true;

    return;
  }

  // Player is above the ground.
  player.isGrounded = false;
}
