import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

import { createServer } from "node:http";
import { WebSocketServer } from "ws";

import { PROTOCOL_VERSION } from "@bear/shared";

import { GameConnection } from "../web/src/lib/game/game-connection.ts";
import { useGameStore } from "../web/src/stores/game-store.ts";

// --------------------------------------------------
// Test Utilities
// --------------------------------------------------

async function waitFor(condition, timeout = 3000) {
  const start = Date.now();

  while (Date.now() - start < timeout) {
    if (condition()) {
      return;
    }

    await delay(10);
  }

  throw new Error("Timed out waiting for condition.");
}

// --------------------------------------------------
// Temporary WebSocket Server
// --------------------------------------------------

const httpServer = createServer();

const webSocketServer = new WebSocketServer({
  server: httpServer,
});

webSocketServer.on("connection", (socket, request) => {
  const protocolVersion =
    request.url === "/bad" ? PROTOCOL_VERSION + 1 : PROTOCOL_VERSION;

  // Send connection handshake.
  socket.send(
    JSON.stringify({
      type: "CONNECTION_ESTABLISHED",
      protocolVersion,
      serverId: "test-server",
    }),
  );

  socket.on("message", (data) => {
    const message = JSON.parse(data.toString());

    // Handle room joining.
    if (message.type === "JOIN_ROOM") {
      socket.send(
        JSON.stringify({
          type: "ROOM_JOINED",
          roomId: message.roomId,
          playerId: "test-player-123",
        }),
      );

      // Send authoritative game state.
      socket.send(
        JSON.stringify({
          type: "GAME_STATE",
          roomId: message.roomId,
          tick: 10,
          serverTime: Date.now(),
          players: [
            {
              playerId: "test-player-123",
              playerName: message.playerName,
              position: {
                x: 5,
                y: 0,
                z: 10,
              },
              rotationY: 1.5,
              health: 100,
            },
          ],
        }),
      );

      // Send a server error for testing.
      socket.send(
        JSON.stringify({
          type: "ERROR",
          code: "TEST_ERROR",
          message: "Test server error.",
        }),
      );
    }

    // Handle leaving the room.
    if (message.type === "LEAVE_ROOM") {
      socket.send(
        JSON.stringify({
          type: "ROOM_LEFT",
          roomId: "test-room-123",
        }),
      );
    }
  });
});

// --------------------------------------------------
// Start Temporary Server
// --------------------------------------------------

await new Promise((resolve) => {
  httpServer.listen(0, "127.0.0.1", resolve);
});

const address = httpServer.address();

const serverUrl = `ws://127.0.0.1:${address.port}`;

// --------------------------------------------------
// Test 1: WebSocket Connection
// --------------------------------------------------

const connection = new GameConnection();

connection.connect(serverUrl);

await waitFor(() => useGameStore.getState().connectionStatus === "connected");

console.log("[PASS] WebSocket connection established.");

// --------------------------------------------------
// Test 2: Protocol Version Validation
// --------------------------------------------------

await waitFor(() => connection["serverReady"] === true);

assert.equal(connection["serverReady"], true);

console.log("[PASS] Server protocol version validated.");

// --------------------------------------------------
// Test 3: Join Room
// --------------------------------------------------

const joined = connection.joinRoom("test-room-123", "TestBear");

assert.equal(joined, true);

await waitFor(() => useGameStore.getState().playerId === "test-player-123");

assert.equal(useGameStore.getState().roomId, "test-room-123");

console.log("[PASS] Player successfully joined the room.");

// --------------------------------------------------
// Test 4: Receive GAME_STATE
// --------------------------------------------------

await waitFor(() => useGameStore.getState().tick === 10);

const gameState = useGameStore.getState();

assert.equal(gameState.players.length, 1);

assert.equal(gameState.players[0].playerName, "TestBear");

assert.deepEqual(gameState.players[0].position, {
  x: 5,
  y: 0,
  z: 10,
});

assert.equal(gameState.players[0].health, 100);

console.log("[PASS] GAME_STATE received and processed.");

// --------------------------------------------------
// Test 5: Zustand Store Updated
// --------------------------------------------------

assert.equal(useGameStore.getState().tick, 10);

assert.equal(useGameStore.getState().players[0].rotationY, 1.5);

console.log("[PASS] Zustand contains authoritative game state.");

// --------------------------------------------------
// Test 6: Server Error Handling
// --------------------------------------------------

await waitFor(
  () =>
    useGameStore.getState().connectionError ===
    "TEST_ERROR: Test server error.",
);

console.log("[PASS] Server errors handled correctly.");

// --------------------------------------------------
// Test 7: Leave Room
// --------------------------------------------------

const left = connection.leaveRoom();

assert.equal(left, true);

await waitFor(
  () =>
    useGameStore.getState().roomId === null &&
    useGameStore.getState().connectionStatus === "connected",
);

assert.equal(useGameStore.getState().playerId, null);
assert.equal(useGameStore.getState().players.length, 0);

console.log("[PASS] Player successfully left the room.");

// --------------------------------------------------
// Test 8: Protocol Version Mismatch
// --------------------------------------------------

const invalidConnection = new GameConnection();

invalidConnection.connect(`${serverUrl}/bad`);

await waitFor(
  () =>
    useGameStore.getState().connectionError ===
    "Game server protocol version mismatch.",
);

console.log("[PASS] Protocol version mismatch rejected.");

// --------------------------------------------------
// Cleanup
// --------------------------------------------------

connection.disconnect();
invalidConnection.disconnect();

await new Promise((resolve) => {
  webSocketServer.close(resolve);
});

await new Promise((resolve) => {
  httpServer.close(resolve);
});

console.log("\nALL BROWSER NETWORKING TESTS PASSED.");
