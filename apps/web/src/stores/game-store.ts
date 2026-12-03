import { create } from "zustand";

import type { PlayerSnapshot, ServerMessage } from "@bear/shared";

// --------------------------------------------------
// Game State Types
// --------------------------------------------------

export type ConnectionStatus =
  "disconnected" | "connecting" | "connected" | "error";

type GameStateMessage = Extract<ServerMessage, { type: "GAME_STATE" }>;

// --------------------------------------------------
// Game Store Interface
// --------------------------------------------------

interface GameStore {
  // Connection state.
  connectionStatus: ConnectionStatus;
  connectionError: string | null;

  // Room state.
  roomId: string | null;
  playerId: string | null;

  // Authoritative game state.
  tick: number;
  serverTime: number | null;
  players: PlayerSnapshot[];

  // Actions.
  setConnectionStatus: (status: ConnectionStatus) => void;
  setConnectionError: (error: string | null) => void;

  setRoom: (roomId: string, playerId: string) => void;

  setGameState: (message: GameStateMessage) => void;

  resetGameState: () => void;
}

// --------------------------------------------------
// Initial State
// --------------------------------------------------

const initialState = {
  connectionStatus: "disconnected" as ConnectionStatus,
  connectionError: null,

  roomId: null,
  playerId: null,

  tick: 0,
  serverTime: null,
  players: [],
};

// --------------------------------------------------
// Game Store
// --------------------------------------------------

export const useGameStore = create<GameStore>()((set) => ({
  ...initialState,

  // Update connection status.
  setConnectionStatus: (status) =>
    set({
      connectionStatus: status,
      connectionError: status === "error" ? undefined : null,
    }),

  // Update connection error.
  setConnectionError: (error) =>
    set({
      connectionError: error,
    }),

  // Set the current room and local player.
  setRoom: (roomId, playerId) =>
    set({
      roomId,
      playerId,

      tick: 0,
      serverTime: null,
      players: [],
    }),

  // Store the latest authoritative server snapshot.
  setGameState: (message) =>
    set((state) => {
      // Ignore snapshots from another room.
      if (state.roomId !== null && state.roomId !== message.roomId) {
        return state;
      }

      // Ignore outdated snapshots.
      if (message.tick < state.tick) {
        return state;
      }

      return {
        roomId: message.roomId,
        tick: message.tick,
        serverTime: message.serverTime,
        players: message.players,
      };
    }),

  // Reset room and simulation state.
  resetGameState: () =>
    set({
      ...initialState,
    }),
}));
