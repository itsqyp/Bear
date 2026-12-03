import { WebSocket, WebSocketServer } from "ws";

import { PROTOCOL_VERSION } from "@bear/shared";
import type { Server } from "node:http";

import { connectionManager } from "./connection-manager.js";
import { handleMessage, removePlayerFromRoom } from "./message-handler.js";
import { serverConfig } from "../config/server.config.js";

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
      const roomId = removePlayerFromRoom(client);

      if (roomId !== null) {
        console.log(`[Room] Disconnected player removed from room ${roomId}.`);
      }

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
