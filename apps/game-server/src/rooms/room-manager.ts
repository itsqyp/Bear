import { createRoom, type CreateRoomOptions, type Room } from "./room.js";

import type { Player } from "../players/player.js";

// --------------------------------------------------
// Room Manager
// --------------------------------------------------

class RoomManager {
  // Store independent rooms using their unique IDs.
  private readonly rooms = new Map<string, Room>();

  // ------------------------------------------------
  // Create room
  // ------------------------------------------------

  create(options: CreateRoomOptions): Room {
    const room = createRoom(options);

    this.rooms.set(room.id, room);

    return room;
  }

  // ------------------------------------------------
  // Find room by ID
  // ------------------------------------------------

  getById(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  // ------------------------------------------------
  // Get all rooms
  // ------------------------------------------------

  getAll(): Room[] {
    return Array.from(this.rooms.values());
  }

  // ------------------------------------------------
  // Find a room with available capacity
  // ------------------------------------------------

  findAvailable(): Room | undefined {
    return this.getAll().find(
      (room) =>
        room.status === "waiting" && room.players.length < room.maxPlayers,
    );
  }

  // ------------------------------------------------
  // Add player to room
  // ------------------------------------------------

  addPlayer(roomId: string, player: Player): boolean {
    const room = this.rooms.get(roomId);

    if (!room) {
      return false;
    }

    if (room.status !== "waiting") {
      return false;
    }

    if (room.players.length >= room.maxPlayers) {
      return false;
    }

    if (player.roomId !== null) {
      return false;
    }

    if (room.players.some((existing) => existing.id === player.id)) {
      return false;
    }

    room.players.push(player);
    player.roomId = room.id;

    return true;
  }

  // ------------------------------------------------
  // Remove player from room
  // ------------------------------------------------

  removePlayer(roomId: string, playerId: string): Player | undefined {
    const room = this.rooms.get(roomId);

    if (!room) {
      return undefined;
    }

    const playerIndex = room.players.findIndex(
      (player) => player.id === playerId,
    );

    if (playerIndex === -1) {
      return undefined;
    }

    const [player] = room.players.splice(playerIndex, 1);

    player.roomId = null;

    return player;
  }

  // ------------------------------------------------
  // Start room
  // ------------------------------------------------

  startRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);

    if (!room || room.status !== "waiting") {
      return false;
    }

    if (room.players.length < 2) {
      return false;
    }

    room.status = "active";

    return true;
  }

  // ------------------------------------------------
  // Complete room
  // ------------------------------------------------

  completeRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);

    if (!room || room.status !== "active") {
      return false;
    }

    room.status = "completed";

    return true;
  }

  // ------------------------------------------------
  // Remove room
  // ------------------------------------------------

  removeRoom(roomId: string): Room | undefined {
    const room = this.rooms.get(roomId);

    if (!room) {
      return undefined;
    }

    // Players must not retain references to a room
    // after that room is removed.
    for (const player of room.players) {
      player.roomId = null;
    }

    this.rooms.delete(roomId);

    return room;
  }

  // ------------------------------------------------
  // Remove all completed rooms
  // ------------------------------------------------

  removeCompletedRooms(): number {
    const completedRooms = this.getAll().filter(
      (room) => room.status === "completed",
    );

    for (const room of completedRooms) {
      this.removeRoom(room.id);
    }

    return completedRooms.length;
  }

  // ------------------------------------------------
  // Room count
  // ------------------------------------------------

  get count(): number {
    return this.rooms.size;
  }
}

// --------------------------------------------------
// Shared room manager instance
// --------------------------------------------------

export const roomManager = new RoomManager();
