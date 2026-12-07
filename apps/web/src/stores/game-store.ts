import { create } from "zustand";
import type { PlayerSnapshot, ServerMessage } from "@bear/shared";

export type ConnectionStatus =
  "disconnected" | "connecting" | "connected" | "error";

type GameStateMessage = Extract<ServerMessage, { type: "GAME_STATE" }>;

interface GameStore {
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  serverReady: boolean;

  roomId: string | null;
  playerId: string | null;
  maxPlayers: number | null;

  tick: number;
  serverTime: number | null;
  players: PlayerSnapshot[];

  setConnectionStatus: (status: ConnectionStatus) => void;
  setConnectionError: (error: string | null) => void;

  setRoom: (
    roomId: string,
    playerId: string,
    maxPlayers?: number | null,
  ) => void;

  setGameState: (message: GameStateMessage) => void;
  resetGameState: () => void;
  setServerReady: (ready: boolean) => void;
}

const initialState = {
  connectionStatus: "disconnected" as ConnectionStatus,
  connectionError: null,
  serverReady: false,
  roomId: null,
  playerId: null,
  maxPlayers: null,

  tick: 0,
  serverTime: null,
  players: [],
};

export const useGameStore = create<GameStore>()((set) => ({
  ...initialState,

  setConnectionStatus: (status) =>
    set({
      connectionStatus: status,
    }),

  setConnectionError: (error) =>
    set({
      connectionError: error,
    }),

  setRoom: (roomId, playerId, maxPlayers = null) =>
    set({
      roomId,
      playerId,
      maxPlayers,
      tick: 0,
      serverTime: null,
      players: [],
      connectionError: null,
    }),

  setGameState: (message) =>
    set((state) => {
      if (state.roomId !== null && state.roomId !== message.roomId) {
        return state;
      }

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

  resetGameState: () =>
    set({
      ...initialState,
      connectionStatus: "connected",
    }),
  setServerReady: (ready) =>
    set({
      serverReady: ready,
    }),
}));
