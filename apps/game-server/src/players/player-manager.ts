import type { WebSocket } from "ws";

import {
  createPlayer,
  type CreatePlayerOptions,
  type Player,
} from "./player.js";

// --------------------------------------------------
// Player Manager
// --------------------------------------------------

class PlayerManager {
  // Store players using their unique player IDs.
  private readonly players = new Map<string, Player>();

  // Find a player using their WebSocket connection.
  private readonly socketToPlayerId = new Map<WebSocket, string>();

  // ------------------------------------------------
  // Create player
  // ------------------------------------------------

  create(options: CreatePlayerOptions): Player {
    // Prevent multiple player records for one connection.
    if (this.socketToPlayerId.has(options.socket)) {
      throw new Error("A player already exists for this WebSocket connection.");
    }

    const player = createPlayer(options);

    this.players.set(player.id, player);

    this.socketToPlayerId.set(options.socket, player.id);

    return player;
  }

  // ------------------------------------------------
  // Find player by ID
  // ------------------------------------------------

  getById(playerId: string): Player | undefined {
    return this.players.get(playerId);
  }

  // ------------------------------------------------
  // Find player by WebSocket
  // ------------------------------------------------

  getBySocket(socket: WebSocket): Player | undefined {
    const playerId = this.socketToPlayerId.get(socket);

    if (!playerId) {
      return undefined;
    }

    return this.players.get(playerId);
  }

  // ------------------------------------------------
  // Remove player by ID
  // ------------------------------------------------

  removeById(playerId: string): Player | undefined {
    const player = this.players.get(playerId);

    if (!player) {
      return undefined;
    }

    this.players.delete(playerId);

    this.socketToPlayerId.delete(player.socket);

    return player;
  }

  // ------------------------------------------------
  // Remove player by WebSocket
  // ------------------------------------------------

  removeBySocket(socket: WebSocket): Player | undefined {
    const playerId = this.socketToPlayerId.get(socket);

    if (!playerId) {
      return undefined;
    }

    return this.removeById(playerId);
  }

  // ------------------------------------------------
  // Get all active players
  // ------------------------------------------------

  getAll(): Player[] {
    return Array.from(this.players.values());
  }

  // ------------------------------------------------
  // Active player count
  // ------------------------------------------------

  get count(): number {
    return this.players.size;
  }
}

// --------------------------------------------------
// Shared player manager instance
// --------------------------------------------------

export const playerManager = new PlayerManager();
