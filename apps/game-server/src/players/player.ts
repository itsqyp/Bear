import { randomUUID } from "node:crypto";
import type { WebSocket } from "ws";

import type { Vector3 } from "@bear/shared";

// --------------------------------------------------
// Player configuration
// --------------------------------------------------

export interface CreatePlayerOptions {
  name: string;
  socket: WebSocket;
}

// --------------------------------------------------
// Player model
// --------------------------------------------------

export interface Player {
  id: string;

  name: string;

  socket: WebSocket;

  roomId: string | null;

  position: Vector3;

  rotationY: number;

  health: number;

  lastInputSequence: number;

  joinedAt: number;
}

// --------------------------------------------------
// Player factory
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

    lastInputSequence: 0,

    joinedAt: Date.now(),
  };
}
