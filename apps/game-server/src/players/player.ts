import { randomUUID } from "node:crypto";
import type { WebSocket } from "ws";

import type { MovementInput, Vector3 } from "@bear/shared";

// --------------------------------------------------
// Player Interfaces
// --------------------------------------------------

export interface CreatePlayerOptions {
  name: string;
  socket: WebSocket;
}

export interface Player {
  id: string;
  name: string;
  socket: WebSocket;

  roomId: string | null;

  // Position and rotation.
  position: Vector3;
  rotationY: number;

  // Health.
  health: number;

  // Latest client input.
  input: {
    movement: MovementInput;
    rotationY: number;
    jump: boolean;
  };

  // Vertical physics state.
  verticalVelocity: number;
  isGrounded: boolean;
  jumpRequested: boolean;

  // Input tracking.
  lastInputSequence: number;

  joinedAt: number;
}

// --------------------------------------------------
// Player Factory
// --------------------------------------------------

export function createPlayer(options: CreatePlayerOptions): Player {
  return {
    id: randomUUID(),
    name: options.name,
    socket: options.socket,

    roomId: null,

    position: {
      x: 0,
      y: 0,
      z: 0,
    },

    rotationY: 0,

    health: 100,

    input: {
      movement: {
        forward: false,
        backward: false,
        left: false,
        right: false,
      },
      rotationY: 0,
      jump: false,
    },

    verticalVelocity: 0,
    isGrounded: true,
    jumpRequested: false,

    lastInputSequence: 0,

    joinedAt: Date.now(),
  };
}
