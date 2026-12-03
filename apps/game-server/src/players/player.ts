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

  position: Vector3;
  rotationY: number;
  health: number;

  // Latest input received from the client.
  input: {
    movement: MovementInput;
    rotationY: number;
  };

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
    },

    lastInputSequence: 0,

    joinedAt: Date.now(),
  };
}
