import type { ServerMessage } from "@bear/shared";

import type { Room } from "./room.js";
import { connectionManager } from "../websocket/connection-manager.js";

export function broadcastRoomState(room: Room): void {
  const message: ServerMessage = {
    type: "ROOM_STATE",
    roomId: room.id,
    status: room.status,
    maxPlayers: room.maxPlayers,
    players: room.players.map((player) => ({
      playerId: player.id,
      playerName: player.name,
    })),
  };

  for (const player of room.players) {
    connectionManager.send(player.socket, message);
  }
}
