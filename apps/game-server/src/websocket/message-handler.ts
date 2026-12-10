import { WebSocket, type RawData } from "ws";

import type { MovementInput } from "@bear/shared";

import { connectionManager } from "./connection-manager.js";
import { playerManager } from "../players/player-manager.js";
import { roomManager } from "../rooms/room-manager.js";
import { broadcastRoomState } from "../rooms/room-state-broadcaster.js";
// --------------------------------------------------
// Message Validation
// --------------------------------------------------

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// --------------------------------------------------
// Remove Player From Current Room
// --------------------------------------------------

export function removePlayerFromRoom(socket: WebSocket) {
  const player = playerManager.getBySocket(socket);

  if (!player) {
    return null;
  }

  const roomId = player.roomId;

  if (roomId !== null) {
    // Keep a reference to the room before removing the player.
    const room = roomManager.getById(roomId);

    roomManager.removePlayer(roomId, player.id);
    playerManager.removeById(player.id);

    // Notify the remaining players.
    if (room) {
      broadcastRoomState(room);
    }

    return roomId;
  }

  playerManager.removeById(player.id);

  return null;
}

// --------------------------------------------------
// CREATE_ROOM
// --------------------------------------------------

function handleCreateRoom(
  client: WebSocket,
  message: Record<string, unknown>,
): void {
  if (
    typeof message.playerName !== "string" ||
    typeof message.maxPlayers !== "number"
  ) {
    connectionManager.sendError(
      client,
      "INVALID_CREATE_ROOM_REQUEST",
      "CREATE_ROOM requires a playerName and maxPlayers.",
    );
    return;
  }

  const playerName = message.playerName.trim();
  const maxPlayers = message.maxPlayers;

  if (!playerName || playerName.length > 24) {
    connectionManager.sendError(
      client,
      "INVALID_PLAYER_NAME",
      "Player name must contain between 1 and 24 characters.",
    );
    return;
  }

  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 8) {
    connectionManager.sendError(
      client,
      "INVALID_ROOM_CAPACITY",
      "Room capacity must be between 2 and 8 players.",
    );
    return;
  }

  if (playerManager.getBySocket(client)) {
    connectionManager.sendError(
      client,
      "ALREADY_IN_ROOM",
      "This connection already belongs to a player.",
    );
    return;
  }

  const room = roomManager.create({
    maxPlayers,
  });

  const player = playerManager.create({
    name: playerName,
    socket: client,
  });

  const added = roomManager.addPlayer(room.id, player);

  if (!added) {
    playerManager.removeById(player.id);
    roomManager.removeRoom(room.id);

    connectionManager.sendError(
      client,
      "ROOM_CREATION_FAILED",
      "Unable to add the creator to the new room.",
    );
    return;
  }

  // Confirm successful room creation.
  connectionManager.send(client, {
    type: "ROOM_CREATED",
    roomId: room.id,
    playerId: player.id,
    maxPlayers: room.maxPlayers,
  });

  // Broadcast the initial room state.
  broadcastRoomState(room);

  console.log(
    `[Room] Created room ${room.id} by ${player.name}. Capacity: ${room.maxPlayers}`,
  );
}

// --------------------------------------------------
// JOIN_ROOM
// --------------------------------------------------

function handleJoinRoom(
  client: WebSocket,
  message: Record<string, unknown>,
): void {
  if (
    typeof message.roomId !== "string" ||
    typeof message.playerName !== "string"
  ) {
    connectionManager.sendError(
      client,
      "INVALID_JOIN_REQUEST",
      "JOIN_ROOM requires a roomId and playerName.",
    );
    return;
  }

  const roomId = message.roomId.trim();
  const playerName = message.playerName.trim();

  if (!roomId) {
    connectionManager.sendError(
      client,
      "INVALID_ROOM_ID",
      "A valid room ID is required.",
    );
    return;
  }

  if (!playerName || playerName.length > 24) {
    connectionManager.sendError(
      client,
      "INVALID_PLAYER_NAME",
      "Player name must contain between 1 and 24 characters.",
    );
    return;
  }

  if (playerManager.getBySocket(client)) {
    connectionManager.sendError(
      client,
      "ALREADY_IN_ROOM",
      "This connection already belongs to a player.",
    );
    return;
  }

  const room = roomManager.getById(roomId);

  if (!room) {
    connectionManager.sendError(
      client,
      "ROOM_NOT_FOUND",
      "The requested room does not exist.",
    );
    return;
  }

  const player = playerManager.create({
    name: playerName,
    socket: client,
  });

  const added = roomManager.addPlayer(roomId, player);

  if (!added) {
    playerManager.removeById(player.id);

    connectionManager.sendError(
      client,
      "ROOM_UNAVAILABLE",
      "The room is full or is not accepting players.",
    );
    return;
  }

  // Confirm successful room joining.
  connectionManager.send(client, {
    type: "ROOM_JOINED",
    roomId: room.id,
    playerId: player.id,
  });

  // Broadcast the updated room state to every player.
  broadcastRoomState(room);

  console.log(
    `[Room] Player ${player.name} joined room ${room.id}. Players: ${room.players.length}/${room.maxPlayers}`,
  );
}
// --------------------------------------------------
// PLAYER_INPUT
// --------------------------------------------------

function isMovementInput(value: unknown): value is MovementInput {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.forward === "boolean" &&
    typeof value.backward === "boolean" &&
    typeof value.left === "boolean" &&
    typeof value.right === "boolean"
  );
}

function handlePlayerInput(
  client: WebSocket,
  message: Record<string, unknown>,
): void {
  if (!isObject(message.input)) {
    connectionManager.sendError(
      client,
      "INVALID_PLAYER_INPUT",
      "PLAYER_INPUT requires a valid input object.",
    );
    return;
  }

  const input = message.input;

  if (
    !Number.isSafeInteger(input.sequence) ||
    typeof input.sequence !== "number" ||
    input.sequence < 1 ||
    !isMovementInput(input.movement) ||
    typeof input.rotationY !== "number" ||
    !Number.isFinite(input.rotationY) ||
    typeof input.jump !== "boolean"
  ) {
    connectionManager.sendError(
      client,
      "INVALID_PLAYER_INPUT",
      "Player input contains invalid values.",
    );
    return;
  }

  const player = playerManager.getBySocket(client);

  if (!player || player.roomId === null) {
    connectionManager.sendError(
      client,
      "NOT_IN_ROOM",
      "You must join a room before sending player input.",
    );
    return;
  }

  // Ignore outdated or duplicate input packets.
  if (input.sequence <= player.lastInputSequence) {
    return;
  }

  // Detect a new jump-button press.
  if (input.jump && !player.input.jump) {
    player.jumpRequested = true;
  }

  player.input = {
    movement: input.movement,
    rotationY: input.rotationY,
    jump: input.jump,
  };

  player.lastInputSequence = input.sequence;
}

// --------------------------------------------------
// LEAVE_ROOM
// --------------------------------------------------

function handleLeaveRoom(client: WebSocket): void {
  const roomId = removePlayerFromRoom(client);

  if (roomId === null) {
    connectionManager.sendError(
      client,
      "NOT_IN_ROOM",
      "This connection is not currently in a room.",
    );
    return;
  }

  connectionManager.send(client, {
    type: "ROOM_LEFT",
    roomId,
  });

  console.log(`[Room] Player left room ${roomId}.`);
}

// --------------------------------------------------
// Main Message Handler
// --------------------------------------------------

export function handleMessage(client: WebSocket, data: RawData): void {
  let message: unknown;

  try {
    message = JSON.parse(data.toString());
  } catch {
    connectionManager.sendError(
      client,
      "INVALID_JSON",
      "Message must contain valid JSON.",
    );
    return;
  }

  if (!isObject(message) || typeof message.type !== "string") {
    connectionManager.sendError(
      client,
      "INVALID_MESSAGE",
      "Message must contain a valid message type.",
    );
    return;
  }

  switch (message.type) {
    case "PING": {
      if (
        typeof message.timestamp !== "number" ||
        !Number.isFinite(message.timestamp)
      ) {
        connectionManager.sendError(
          client,
          "INVALID_TIMESTAMP",
          "PING requires a valid timestamp.",
        );
        return;
      }

      connectionManager.send(client, {
        type: "PONG",
        timestamp: message.timestamp,
      });

      break;
    }

    case "CREATE_ROOM": {
      handleCreateRoom(client, message);
      break;
    }

    case "JOIN_ROOM": {
      handleJoinRoom(client, message);
      break;
    }

    case "PLAYER_INPUT": {
      handlePlayerInput(client, message);
      break;
    }

    case "LEAVE_ROOM": {
      handleLeaveRoom(client);
      break;
    }

    default: {
      connectionManager.sendError(
        client,
        "UNKNOWN_MESSAGE",
        "The server does not recognize this message type.",
      );
    }
  }
}
