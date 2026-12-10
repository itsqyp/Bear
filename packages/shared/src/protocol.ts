export const PROTOCOL_VERSION = 1;

// --------------------------------------------------
// Common identifiers
// --------------------------------------------------

export type PlayerId = string;
export type RoomId = string;
export type ServerId = string;

// --------------------------------------------------
// Common game types
// --------------------------------------------------

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
}

export interface PlayerInput {
  sequence: number;
  movement: MovementInput;
  rotationY: number;
  jump: boolean;
}

// --------------------------------------------------
// Player state
// --------------------------------------------------

export interface PlayerSnapshot {
  playerId: PlayerId;
  playerName: string;

  position: Vector3;

  rotationY: number;

  health: number;
}

export type RoomStatus = "waiting" | "active" | "completed";

export interface RoomPlayerSnapshot {
  playerId: PlayerId;
  playerName: string;
}

// --------------------------------------------------
// Client -> Game Server messages
// --------------------------------------------------

export type ClientMessage =
  | { type: "PING"; timestamp: number }
  | {
      type: "CREATE_ROOM";
      playerName: string;
      maxPlayers: number;
    }
  | { type: "JOIN_ROOM"; roomId: RoomId; playerName: string }
  | { type: "PLAYER_INPUT"; input: PlayerInput }
  | { type: "LEAVE_ROOM" };

// --------------------------------------------------
// Game Server -> Client messages
// --------------------------------------------------

export type ServerMessage =
  | {
      type: "CONNECTION_ESTABLISHED";
      protocolVersion: typeof PROTOCOL_VERSION;
      serverId: ServerId;
    }
  | {
      type: "PONG";
      timestamp: number;
    }
  | {
      type: "ROOM_JOINED";
      roomId: RoomId;
      playerId: PlayerId;
    }
  | {
      type: "ROOM_LEFT";
      roomId: RoomId;
    }
  | {
      type: "GAME_STATE";
      roomId: RoomId;
      tick: number;
      serverTime: number;
      players: PlayerSnapshot[];
    }
  | {
      type: "ERROR";
      code: string;
      message: string;
    }
  | {
      type: "ROOM_CREATED";
      roomId: RoomId;
      playerId: PlayerId;
      maxPlayers: number;
    }
  | {
      type: "ROOM_STATE";
      roomId: RoomId;
      status: RoomStatus;
      maxPlayers: number;
      players: RoomPlayerSnapshot[];
    };
