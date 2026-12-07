import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:http";

import { createWebSocketServer } from "./src/websocket/websocket-server.ts";
import { roomManager } from "./src/rooms/room-manager.ts";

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
// Temporary Real Game Server
// --------------------------------------------------

const httpServer = createServer();

const webSocketServer = createWebSocketServer(httpServer, () => false);

await new Promise((resolve) => {
  httpServer.listen(0, "127.0.0.1", resolve);
});

const address = httpServer.address();

if (!address || typeof address === "string") {
  throw new Error("Failed to obtain temporary server address.");
}

const serverUrl = `ws://127.0.0.1:${address.port}/ws`;

console.log("[TEST] Temporary game server started.");

// --------------------------------------------------
// Browser Connection Helper
// --------------------------------------------------

async function createConnectedClient() {
  const connection = new GameConnection();

  connection.connect(serverUrl);

  await waitFor(() => connection["serverReady"] === true);

  return connection;
}

// --------------------------------------------------
// Test 1: Valid Room Creation
// --------------------------------------------------

const initialRoomCount = roomManager.count;

const connection = await createConnectedClient();

const sent = connection.createRoom("PlayerOne", 4);

assert.equal(sent, true);

await waitFor(() => useGameStore.getState().roomId !== null);

const state = useGameStore.getState();

assert.equal(state.maxPlayers, 4);
assert.ok(state.playerId);
assert.equal(state.connectionError, null);

const createdRoom = roomManager.getById(state.roomId);

assert.ok(createdRoom);
assert.equal(createdRoom.maxPlayers, 4);
assert.equal(createdRoom.players.length, 1);
assert.equal(createdRoom.players[0].name, "PlayerOne");
assert.equal(createdRoom.players[0].roomId, createdRoom.id);

assert.equal(roomManager.count, initialRoomCount + 1);

console.log("[PASS] Room successfully created.");
console.log("[PASS] Server generated a unique room ID.");
console.log("[PASS] Creator automatically joined the room.");
console.log("[PASS] Room capacity stored correctly in Zustand.");

// --------------------------------------------------
// Test Helper: Invalid Room Creation
// --------------------------------------------------

async function testInvalidRoomRequest(playerName, maxPlayers, expectedCode) {
  const invalidConnection = await createConnectedClient();

  useGameStore.getState().setConnectionError(null);

  const roomCountBefore = roomManager.count;

  assert.equal(invalidConnection.createRoom(playerName, maxPlayers), true);

  await waitFor(() => useGameStore.getState().connectionError !== null);

  const error = useGameStore.getState().connectionError;

  assert.ok(error.startsWith(`${expectedCode}:`));
  assert.equal(roomManager.count, roomCountBefore);

  invalidConnection.disconnect();
}

// --------------------------------------------------
// Test 2: Capacity Below Minimum
// --------------------------------------------------

await testInvalidRoomRequest("PlayerTwo", 1, "INVALID_ROOM_CAPACITY");

console.log("[PASS] Room capacity below 2 rejected.");

// --------------------------------------------------
// Test 3: Capacity Above Maximum
// --------------------------------------------------

await testInvalidRoomRequest("PlayerThree", 9, "INVALID_ROOM_CAPACITY");

console.log("[PASS] Room capacity above 8 rejected.");

// --------------------------------------------------
// Test 4: Empty Player Name
// --------------------------------------------------

await testInvalidRoomRequest("   ", 4, "INVALID_PLAYER_NAME");

console.log("[PASS] Empty player name rejected.");

// --------------------------------------------------
// Test 5: Player Name Too Long
// --------------------------------------------------

await testInvalidRoomRequest("A".repeat(25), 4, "INVALID_PLAYER_NAME");

console.log("[PASS] Player name longer than 24 characters rejected.");

// --------------------------------------------------
// Cleanup
// --------------------------------------------------

connection.disconnect();

await waitFor(() => createdRoom.players.length === 0);

roomManager.removeRoom(createdRoom.id);

for (const client of webSocketServer.clients) {
  client.terminate();
}

await new Promise((resolve) => {
  webSocketServer.close(resolve);
});

await new Promise((resolve, reject) => {
  httpServer.close((error) => {
    if (error) reject(error);
    else resolve();
  });
});

console.log("[TEST] Temporary game server stopped.");

console.log("\nALL BROWSER ROOM CREATION TESTS PASSED.");
