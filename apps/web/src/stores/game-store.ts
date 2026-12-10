import { create } from "zustand";

import type {
  PlayerSnapshot,
  RoomPlayerSnapshot,
  RoomStatus,
  ServerMessage,
} from "@bear/shared";

export type ConnectionStatus =
  "disconnected" | "connecting" | "connected" | "error";

type GameStateMessage = Extract<ServerMessage, { type: "GAME_STATE" }>;

type RoomStateMessage = Extract<ServerMessage, { type: "ROOM_STATE" }>;

interface GameStore {
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  serverReady: boolean;

  roomId: string | null;
  playerId: string | null;
  maxPlayers: number | null;
  roomStatus: RoomStatus | null;
  roomPlayers: RoomPlayerSnapshot[];

  tick: number;
  serverTime: number | null;
  players: PlayerSnapshot[];

  setConnectionStatus: (status: ConnectionStatus) => void;
  setConnectionError: (error: string | null) => void;
  setServerReady: (ready: boolean) => void;

  setRoom: (
    roomId: string,
    playerId: string,
    maxPlayers?: number | null,
  ) => void;

  setRoomState: (message: RoomStateMessage) => void;
  setGameState: (message: GameStateMessage) => void;

  resetGameState: () => void;
}

const initialState = {
  connectionStatus: "disconnected" as ConnectionStatus,
  connectionError: null,
  serverReady: false,

  roomId: null,
  playerId: null,
  maxPlayers: null,
  roomStatus: null,
  roomPlayers: [],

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

  setServerReady: (ready) =>
    set({
      serverReady: ready,
    }),

  setRoom: (roomId, playerId, maxPlayers = null) =>
    set({
      roomId,
      playerId,
      maxPlayers,
      roomStatus: "waiting",
      roomPlayers: [],
      tick: 0,
      serverTime: null,
      players: [],
      connectionError: null,
    }),

  setRoomState: (message) =>
    set((state) => {
      if (state.roomId !== message.roomId) {
        return state;
      }

      return {
        roomStatus: message.status,
        maxPlayers: message.maxPlayers,
        roomPlayers: message.players,
      };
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
}));
