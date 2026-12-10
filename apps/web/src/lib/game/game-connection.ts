import { PROTOCOL_VERSION } from "@bear/shared";
import type { ClientMessage, ServerMessage } from "@bear/shared";

import { WebSocketClient } from "./websocket-client";
import { useGameStore } from "../../stores/game-store";

// --------------------------------------------------
// Game Connection
// --------------------------------------------------

export class GameConnection {
  private readonly client: WebSocketClient;

  private serverReady = false;

  constructor() {
    this.client = new WebSocketClient({
      onStatusChange: (status) => {
        useGameStore.getState().setConnectionStatus(status);

        if (status === "disconnected" || status === "error") {
          this.serverReady = false;
          useGameStore.getState().setServerReady(false);
        }
      },

      onMessage: (data) => {
        this.handleMessage(data);
      },

      onError: (event) => {
        console.error("[GameConnection] WebSocket error:", event);
      },

      onClose: (code, reason) => {
        console.log(
          `[GameConnection] Disconnected. Code: ${code}, Reason: ${reason}`,
        );

        this.serverReady = false;
        useGameStore.getState().setServerReady(false);
      },
    });
  }

  // ------------------------------------------------
  // Connect
  // ------------------------------------------------

  connect(url: string): void {
    this.client.connect(url);
  }

  // ------------------------------------------------
  // Create Room
  // ------------------------------------------------

  createRoom(playerName: string, maxPlayers: number): boolean {
    if (!this.serverReady) {
      console.warn(
        "[GameConnection] Cannot create room before server handshake.",
      );
      return false;
    }

    const message: ClientMessage = {
      type: "CREATE_ROOM",
      playerName,
      maxPlayers,
    };

    return this.client.send(message);
  }

  // ------------------------------------------------
  // Join Room
  // ------------------------------------------------

  joinRoom(roomId: string, playerName: string): boolean {
    if (!this.serverReady) {
      console.warn(
        "[GameConnection] Cannot join room before server handshake.",
      );

      return false;
    }

    const message: ClientMessage = {
      type: "JOIN_ROOM",
      roomId,
      playerName,
    };

    return this.client.send(message);
  }

  // ------------------------------------------------
  // Leave Room
  // ------------------------------------------------

  leaveRoom(): boolean {
    if (!this.serverReady) {
      return false;
    }

    const message: ClientMessage = {
      type: "LEAVE_ROOM",
    };

    return this.client.send(message);
  }

  // ------------------------------------------------
  // Disconnect
  // ------------------------------------------------

  disconnect(): void {
    this.serverReady = false;
    useGameStore.getState().setServerReady(false);

    this.client.disconnect();
  }

  // ------------------------------------------------
  // Handle Server Messages
  // ------------------------------------------------

  private handleMessage(data: string): void {
    let message: ServerMessage;

    try {
      const parsed: unknown = JSON.parse(data);

      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("type" in parsed) ||
        typeof parsed.type !== "string"
      ) {
        throw new Error("Invalid server message format.");
      }

      message = parsed as ServerMessage;
    } catch (error) {
      console.error("[GameConnection] Failed to parse server message:", error);
      return;
    }

    switch (message.type) {
      // --------------------------------------------
      // Connection Established
      // --------------------------------------------

      case "CONNECTION_ESTABLISHED": {
        if (message.protocolVersion !== PROTOCOL_VERSION) {
          console.error("[GameConnection] Protocol version mismatch.");

          useGameStore
            .getState()
            .setConnectionError("Game server protocol version mismatch.");

          this.client.disconnect(4002, "Protocol version mismatch");

          return;
        }

        this.serverReady = true;
        useGameStore.getState().setServerReady(true);

        console.log(
          `[GameConnection] Connected to server: ${message.serverId}`,
        );

        break;
      }

      // --------------------------------------------
      // Room Created
      // --------------------------------------------

      case "ROOM_CREATED": {
        useGameStore
          .getState()
          .setRoom(message.roomId, message.playerId, message.maxPlayers);

        console.log(
          `[GameConnection] Created room: ${message.roomId} (${message.maxPlayers} players)`,
        );

        break;
      }

      // --------------------------------------------
      // Room Joined
      // --------------------------------------------

      case "ROOM_JOINED": {
        useGameStore.getState().setRoom(message.roomId, message.playerId);

        console.log(`[GameConnection] Joined room: ${message.roomId}`);

        break;
      }

      // --------------------------------------------
      // Room State
      // --------------------------------------------

      case "ROOM_STATE": {
        useGameStore.getState().setRoomState(message);

        console.log(
          `[GameConnection] Room state updated: ${message.players.length}/${message.maxPlayers} players (${message.status})`,
        );

        break;
      }

      // --------------------------------------------
      // Room Left
      // --------------------------------------------

      case "ROOM_LEFT": {
        useGameStore.getState().resetGameState();

        useGameStore.getState().setConnectionStatus("connected");

        console.log(`[GameConnection] Left room: ${message.roomId}`);

        break;
      }

      // --------------------------------------------
      // Game State
      // --------------------------------------------

      case "GAME_STATE": {
        useGameStore.getState().setGameState(message);

        break;
      }

      // --------------------------------------------
      // Pong
      // --------------------------------------------

      case "PONG": {
        // Reserved for connection latency measurement.
        break;
      }

      // --------------------------------------------
      // Server Error
      // --------------------------------------------

      case "ERROR": {
        const errorMessage = `${message.code}: ${message.message}`;

        useGameStore.getState().setConnectionError(errorMessage);

        console.error("[GameConnection] Server error:", errorMessage);

        break;
      }

      default: {
        console.warn("[GameConnection] Unhandled server message:", message);
      }
    }
  }
}
