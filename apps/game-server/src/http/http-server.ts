import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";

import { connectionManager } from "../websocket/connection-manager.js";

import { serverConfig } from "../config/server.config.js";

// --------------------------------------------------
// HTTP request handler
// --------------------------------------------------

function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
  isShuttingDown: () => boolean,
  startedAt: number,
): void {
  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;

  // Health endpoint.
  if (pathname === "/health" && request.method === "GET") {
    response.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });

    response.end(
      JSON.stringify({
        status: isShuttingDown() ? "shutting_down" : "ok",
        serverId: serverConfig.serverId,
        connections: connectionManager.count,
        uptime: Math.floor((Date.now() - startedAt) / 1000),
      }),
    );

    return;
  }

  // Unknown endpoint.
  response.writeHead(404, {
    "Content-Type": "application/json",
  });

  response.end(
    JSON.stringify({
      error: "Not Found",
    }),
  );
}

// --------------------------------------------------
// HTTP server factory
// --------------------------------------------------

export function createHttpServer(isShuttingDown: () => boolean) {
  const startedAt = Date.now();

  return createServer((request, response) => {
    handleRequest(request, response, isShuttingDown, startedAt);
  });
}
