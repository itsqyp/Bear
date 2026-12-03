import { randomUUID } from "node:crypto";

import type { Player } from "../players/player.js";

// --------------------------------------------------
// Room Types
// --------------------------------------------------

export type RoomStatus = "waiting" | "active" | "completed";

export interface Room {
  id: string;
  maxPlayers: number;
  players: Player[];
  status: RoomStatus;

  // Simulation state.
  tick: number;

  createdAt: number;
}

// --------------------------------------------------
// Room Creation Options
// --------------------------------------------------

export interface CreateRoomOptions {
  maxPlayers: number;
}

// --------------------------------------------------
// Room Factory
// --------------------------------------------------

export function createRoom(options: CreateRoomOptions): Room {
  if (
    !Number.isInteger(options.maxPlayers) ||
    options.maxPlayers < 2 ||
    options.maxPlayers > 8
  ) {
    throw new Error("Room capacity must be between 2 and 8 players.");
  }

  return {
    id: randomUUID(),
    maxPlayers: options.maxPlayers,
    players: [],
    status: "waiting",
    tick: 0,
    createdAt: Date.now(),
  };
}
