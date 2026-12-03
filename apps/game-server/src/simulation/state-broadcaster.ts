import type { Room } from "../rooms/room.js";

import type { PlayerSnapshot, ServerMessage } from "@bear/shared";

import { connectionManager } from "../websocket/connection-manager.js";

// --------------------------------------------------
// State Broadcaster
// --------------------------------------------------

export function broadcastRoomState(room: Room): void {
  // Only broadcast states for active rooms.
  if (room.status !== "active") {
    return;
  }

  // Create a snapshot of every player in the room.
  const players: PlayerSnapshot[] = room.players.map((player) => ({
    playerId: player.id,
    playerName: player.name,

    position: {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
    },

    rotationY: player.rotationY,
    health: player.health,
  }));

  // Construct the game-state message.
  const message: ServerMessage = {
    type: "GAME_STATE",
    roomId: room.id,
    tick: room.tick,
    serverTime: Date.now(),
    players,
  };

  // Broadcast the same snapshot to every player in this room.
  for (const player of room.players) {
    connectionManager.send(player.socket, message);
  }
}
