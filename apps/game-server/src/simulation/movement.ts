import type { Player } from "../players/player.js";

import { gameConfig } from "../config/game.config.js";

// --------------------------------------------------
// Movement Configuration
// --------------------------------------------------

const MOVEMENT_SPEED = gameConfig.movement.baseSpeed;

// --------------------------------------------------
// Update Player Movement
// --------------------------------------------------

export function updatePlayerMovement(player: Player, deltaTime: number): void {
  // Validate delta time.
  if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
    return;
  }

  // Update player rotation from the latest input.
  player.rotationY = player.input.rotationY;

  // Convert directional input into local movement axes.
  let moveX =
    Number(player.input.movement.right) - Number(player.input.movement.left);

  let moveZ =
    Number(player.input.movement.backward) -
    Number(player.input.movement.forward);

  // Calculate the movement vector's length.
  const magnitude = Math.hypot(moveX, moveZ);

  // Normalize movement to prevent diagonal speed advantage.
  if (magnitude > 1) {
    moveX /= magnitude;
    moveZ /= magnitude;
  }

  // Calculate movement using the player's rotation.
  const cos = Math.cos(player.rotationY);
  const sin = Math.sin(player.rotationY);

  const worldX = moveX * cos + moveZ * sin;
  const worldZ = -moveX * sin + moveZ * cos;

  // Calculate distance traveled during this update.
  const distance = MOVEMENT_SPEED * deltaTime;

  // Update authoritative player position.
  player.position.x += worldX * distance;
  player.position.z += worldZ * distance;
}
