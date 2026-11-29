import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { WebSocket, WebSocketServer } from "ws";

import {
  PROTOCOL_VERSION,
  type ClientMessage,
  type ServerMessage,
} from "@bear/shared";

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const HOST = process.env.GAME_SERVER_HOST ?? "0.0.0.0";
const PORT = Number(process.env.GAME_SERVER_PORT ?? 3001);

const SERVER_ID = process.env.GAME_SERVER_ID ?? "local-game-server";

const WEBSOCKET_PATH = "/ws";

const HEARTBEAT_INTERVAL = 30_000;
const SHUTDOWN_TIMEOUT = 10_000;
const MAX_PAYLOAD = 16 * 1024;

// --------------------------------------------------
// Server state
// --------------------------------------------------

interface ManagedWebSocket extends WebSocket {
  isAlive: boolean;
}

const connections = new Set<ManagedWebSocket>();

const startedAt = Date.now();

let shuttingDown = false;

// --------------------------------------------------
// Message utilities
// --------------------------------------------------

function sendMessage(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState !== WebSocket.OPEN) {
    return;
  }

  socket.send(JSON.stringify(message));
}

function sendError(socket: WebSocket, code: string, message: string): void {
  sendMessage(socket, {
    type: "ERROR",
    code,
    message,
  });
}

// --------------------------------------------------
// HTTP server
// --------------------------------------------------

function handleHttpRequest(
  request: IncomingMessage,
  response: ServerResponse,
): void {
  if (request.url === "/health" && request.method === "GET") {
    response.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });

    response.end(
      JSON.stringify({
        status: shuttingDown ? "shutting_down" : "ok",
        serverId: SERVER_ID,
        connections: connections.size,
        uptime: Math.floor((Date.now() - startedAt) / 1000),
      }),
    );

    return;
  }

  response.writeHead(404, {
    "Content-Type": "application/json",
  });

  response.end(
    JSON.stringify({
      error: "Not Found",
    }),
  );
}

const httpServer = createServer(handleHttpRequest);

// --------------------------------------------------
// WebSocket server
// --------------------------------------------------

const webSocketServer = new WebSocketServer({
  server: httpServer,
  path: WEBSOCKET_PATH,
  maxPayload: MAX_PAYLOAD,
});

webSocketServer.on("connection", (socket) => {
  if (shuttingDown) {
    socket.close(1001, "Server shutting down");
    return;
  }

  const client = socket as ManagedWebSocket;

  client.isAlive = true;

  connections.add(client);

  console.log(
    `[WebSocket] Client connected. Active connections: ${connections.size}`,
  );

  // Respond to WebSocket protocol-level heartbeat checks.
  client.on("pong", () => {
    client.isAlive = true;
  });

  // Handle incoming messages.
  client.on("message", (data) => {
    let message: unknown;

    try {
      message = JSON.parse(data.toString());
    } catch {
      sendError(client, "INVALID_JSON", "Message must contain valid JSON.");

      return;
    }

    if (
      typeof message !== "object" ||
      message === null ||
      !("type" in message) ||
      typeof message.type !== "string"
    ) {
      sendError(
        client,
        "INVALID_MESSAGE",
        "Message must contain a valid message type.",
      );

      return;
    }

    const clientMessage = message as ClientMessage;

    switch (clientMessage.type) {
      case "PING": {
        if (
          typeof clientMessage.timestamp !== "number" ||
          !Number.isFinite(clientMessage.timestamp)
        ) {
          sendError(
            client,
            "INVALID_TIMESTAMP",
            "PING requires a valid timestamp.",
          );

          return;
        }

        sendMessage(client, {
          type: "PONG",
          timestamp: clientMessage.timestamp,
        });

        break;
      }

      case "JOIN_ROOM":
      case "PLAYER_INPUT":
      case "LEAVE_ROOM": {
        sendError(
          client,
          "NOT_IMPLEMENTED",
          `${clientMessage.type} is not implemented yet.`,
        );

        break;
      }

      default: {
        sendError(
          client,
          "UNKNOWN_MESSAGE",
          "The server does not recognize this message type.",
        );
      }
    }
  });

  // Handle normal disconnections.
  client.on("close", (code, reason) => {
    connections.delete(client);

    console.log(
      `[WebSocket] Client disconnected. Code: ${code}, Reason: ${reason.toString() || "None"}. Active connections: ${connections.size}`,
    );
  });

  // Handle connection errors.
  client.on("error", (error) => {
    console.error("[WebSocket] Connection error:", error.message);
  });

  // Inform the client that the connection is ready.
  sendMessage(client, {
    type: "CONNECTION_ESTABLISHED",
    protocolVersion: PROTOCOL_VERSION,
    serverId: SERVER_ID,
  });
});

// --------------------------------------------------
// WebSocket heartbeat
// --------------------------------------------------

const heartbeatInterval = setInterval(() => {
  for (const client of connections) {
    if (!client.isAlive) {
      console.log("[WebSocket] Terminating unresponsive client.");

      connections.delete(client);
      client.terminate();

      continue;
    }

    client.isAlive = false;
    client.ping();
  }
}, HEARTBEAT_INTERVAL);

// --------------------------------------------------
// WebSocket server errors
// --------------------------------------------------

webSocketServer.on("error", (error) => {
  console.error("[WebSocket Server] Error:", error);
});

// --------------------------------------------------
// Start server
// --------------------------------------------------

httpServer.listen(PORT, HOST, () => {
  console.log("----------------------------------------");
  console.log("Bear Game Server");
  console.log("----------------------------------------");
  console.log(`Server ID: ${SERVER_ID}`);
  console.log(`HTTP: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`WebSocket: ws://localhost:${PORT}${WEBSOCKET_PATH}`);
  console.log(`Protocol Version: ${PROTOCOL_VERSION}`);
  console.log("----------------------------------------");
});

// --------------------------------------------------
// Graceful shutdown
// --------------------------------------------------

function shutdown(signal: string): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`\n[Server] Received ${signal}. Shutting down...`);

  clearInterval(heartbeatInterval);

  // Stop accepting new HTTP connections.
  httpServer.close();

  // Ask connected clients to disconnect.
  for (const client of connections) {
    client.close(1001, "Server shutting down");
  }

  // Close the WebSocket server.
  webSocketServer.close(() => {
    console.log("[Server] WebSocket server closed.");
  });

  // Force termination if clients do not disconnect in time.
  const shutdownTimer = setTimeout(() => {
    console.warn("[Server] Shutdown timeout reached.");

    for (const client of connections) {
      client.terminate();
    }

    httpServer.closeAllConnections();

    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  shutdownTimer.unref();

  httpServer.on("close", () => {
    clearTimeout(shutdownTimer);

    console.log("[Server] HTTP server closed.");
    console.log("[Server] Shutdown complete.");
  });
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});
