import { connectionManager } from "./connection-manager.js";

// --------------------------------------------------
// Start heartbeat monitoring
// --------------------------------------------------

export function startHeartbeat(interval: number): NodeJS.Timeout {
  return setInterval(() => {
    const clients = connectionManager.getAll();

    for (const client of clients) {
      // The client failed to respond to the previous ping.
      if (!client.isAlive) {
        console.log("[Heartbeat] Removing unresponsive client.");

        connectionManager.remove(client);

        client.terminate();

        continue;
      }

      // Expect a response to the next ping.
      client.isAlive = false;

      client.ping();
    }
  }, interval);
}
