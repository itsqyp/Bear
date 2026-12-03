import type { Server } from "node:http";

import { serverConfig } from "./config/server.config.js";

import { createHttpServer } from "./http/http-server.js";

import { createWebSocketServer } from "./websocket/websocket-server.js";

import { connectionManager } from "./websocket/connection-manager.js";

import { startHeartbeat } from "./websocket/heartbeat.js";

import { startGameLoop } from "./simulation/game-loop.js";

// --------------------------------------------------
// Server state
// --------------------------------------------------

let shuttingDown = false;

let httpServer: Server | undefined;

let heartbeatInterval: NodeJS.Timeout | undefined;

let gameLoopInterval: NodeJS.Timeout | undefined;

// --------------------------------------------------
// Start game server
// --------------------------------------------------

export function startGameServer(): void {
  httpServer = createHttpServer(() => shuttingDown);

  const webSocketServer = createWebSocketServer(httpServer, () => shuttingDown);

  // Start WebSocket heartbeat.
  heartbeatInterval = startHeartbeat(serverConfig.heartbeatInterval);

  // Start the game simulation loop.
  gameLoopInterval = startGameLoop();

  httpServer.on("error", (error) => {
    console.error("[HTTP Server] Error:", error);
  });

  httpServer.listen(serverConfig.port, serverConfig.host, () => {
    console.log("----------------------------------------");
    console.log("Bear Game Server");
    console.log("----------------------------------------");
    console.log(`Server ID: ${serverConfig.serverId}`);
    console.log(`HTTP: http://localhost:${serverConfig.port}`);
    console.log(`Health: http://localhost:${serverConfig.port}/health`);
    console.log(
      `WebSocket: ws://localhost:${serverConfig.port}${serverConfig.websocketPath}`,
    );
    console.log(`Protocol Version: 1`);
    console.log("----------------------------------------");
  });

  // ------------------------------------------------
  // Graceful shutdown
  // ------------------------------------------------

  function shutdown(signal: string): void {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;

    console.log(`\n[Server] Received ${signal}. Shutting down...`);

    // Stop the game simulation loop.
    if (gameLoopInterval) {
      clearInterval(gameLoopInterval);
    }

    // Stop WebSocket heartbeat.
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
    }

    // Stop accepting new HTTP connections.
    httpServer?.close(() => {
      console.log("[Server] HTTP server closed.");
    });

    // Ask connected clients to disconnect.
    for (const client of connectionManager.getAll()) {
      client.close(1001, "Server shutting down");
    }

    // Close the WebSocket server.
    webSocketServer.close(() => {
      console.log("[Server] WebSocket server closed.");
    });

    // Force termination if clients do not disconnect.
    const shutdownTimer = setTimeout(() => {
      console.warn("[Server] Shutdown timeout reached.");

      for (const client of connectionManager.getAll()) {
        client.terminate();
      }

      httpServer?.closeAllConnections();
    }, serverConfig.shutdownTimeout);

    shutdownTimer.unref();

    httpServer?.on("close", () => {
      clearTimeout(shutdownTimer);

      console.log("[Server] Shutdown complete.");
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("SIGTERM", () => shutdown("SIGTERM"));
}
