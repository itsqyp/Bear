import { WebSocket, WebSocketServer, type RawData } from "ws";

import { PROTOCOL_VERSION } from "@bear/shared";

import type { Server } from "node:http";

import { connectionManager } from "./connection-manager.js";

import { serverConfig } from "../config/server.config.js";

// --------------------------------------------------
// Message utilities
// --------------------------------------------------

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// --------------------------------------------------
// Incoming message handler
// --------------------------------------------------

function handleMessage(client: WebSocket, data: RawData): void {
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

    case "JOIN_ROOM":
    case "PLAYER_INPUT":
    case "LEAVE_ROOM": {
      connectionManager.sendError(
        client,
        "NOT_IMPLEMENTED",
        `${message.type} is not implemented yet.`,
      );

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

// --------------------------------------------------
// WebSocket server factory
// --------------------------------------------------

export function createWebSocketServer(
  httpServer: Server,
  isShuttingDown: () => boolean,
): WebSocketServer {
  const webSocketServer = new WebSocketServer({
    server: httpServer,
    path: serverConfig.websocketPath,
    maxPayload: serverConfig.maxPayload,
  });

  webSocketServer.on("connection", (socket) => {
    if (isShuttingDown()) {
      socket.close(1001, "Server shutting down");

      return;
    }

    const client = connectionManager.add(socket);

    console.log(
      `[WebSocket] Client connected. Active connections: ${connectionManager.count}`,
    );

    // WebSocket protocol-level heartbeat response.
    client.on("pong", () => {
      client.isAlive = true;
    });

    // Incoming messages.
    client.on("message", (data) => {
      handleMessage(client, data);
    });

    // Client disconnected.
    client.on("close", (code, reason) => {
      connectionManager.remove(client);

      console.log(
        `[WebSocket] Client disconnected. Code: ${code}, Reason: ${reason.toString() || "None"}. Active connections: ${connectionManager.count}`,
      );
    });

    // Connection error.
    client.on("error", (error) => {
      console.error("[WebSocket] Connection error:", error.message);
    });

    // Connection established.
    connectionManager.send(client, {
      type: "CONNECTION_ESTABLISHED",
      protocolVersion: PROTOCOL_VERSION,
      serverId: serverConfig.serverId,
    });
  });

  webSocketServer.on("error", (error) => {
    console.error("[WebSocket Server] Error:", error);
  });

  return webSocketServer;
}
