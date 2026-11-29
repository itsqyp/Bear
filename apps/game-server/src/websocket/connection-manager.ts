import { WebSocket } from "ws";

import type { ServerMessage } from "@bear/shared";

// --------------------------------------------------
// Managed WebSocket
// --------------------------------------------------

export interface ManagedWebSocket extends WebSocket {
  isAlive: boolean;
}

// --------------------------------------------------
// Connection Manager
// --------------------------------------------------

class ConnectionManager {
  private readonly connections = new Set<ManagedWebSocket>();

  // Register a new connection.
  add(socket: WebSocket): ManagedWebSocket {
    const client = socket as ManagedWebSocket;

    client.isAlive = true;

    this.connections.add(client);

    return client;
  }

  // Remove a connection.
  remove(client: ManagedWebSocket): void {
    this.connections.delete(client);
  }

  // Get all active connections.
  getAll(): ManagedWebSocket[] {
    return [...this.connections];
  }

  // Get the number of active connections.
  get count(): number {
    return this.connections.size;
  }

  // Send a message to a client.
  send(client: WebSocket, message: ServerMessage): void {
    if (client.readyState !== WebSocket.OPEN) {
      return;
    }

    client.send(JSON.stringify(message));
  }

  // Send a standardized error message.
  sendError(client: WebSocket, code: string, message: string): void {
    this.send(client, {
      type: "ERROR",
      code,
      message,
    });
  }
}

// Export a shared instance.
export const connectionManager = new ConnectionManager();
