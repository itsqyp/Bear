import assert from "node:assert/strict";
import { once } from "node:events";
import WebSocket from "ws";

import { createHttpServer } from "./src/http/http-server.ts";
import { createWebSocketServer } from "./src/websocket/websocket-server.ts";
import { startHeartbeat } from "./src/websocket/heartbeat.ts";

import { roomManager } from "./src/rooms/room-manager.ts";

const TEST_TIMEOUT = 5000;

// --------------------------------------------------
// Test Helpers
// --------------------------------------------------

function waitForMessage(socket, predicate, timeout = TEST_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for WebSocket message."));
    }, timeout);

    function onMessage(data) {
      let message;

      try {
        message = JSON.parse(data.toString());
      } catch {
        return;
      }

      if (predicate(message)) {
        cleanup();
        resolve(message);
      }
    }

    function onError(error) {
      cleanup();
      reject(error);
    }

    function cleanup() {
      clearTimeout(timer);
      socket.off("message", onMessage);
      socket.off("error", onError);
    }

    socket.on("message", onMessage);
    socket.on("error", onError);
  });
}

async function connectClient(url) {
  const socket = new WebSocket(url);

  const established = waitForMessage(
    socket,
    (message) => message.type === "CONNECTION_ESTABLISHED",
  );

  await once(socket, "open");

  const message = await established;

  assert.equal(message.protocolVersion, 1);

  return socket;
}

async function waitForCondition(condition, timeout = TEST_TIMEOUT) {
  const startedAt = Date.now();

  while (!condition()) {
    if (Date.now() - startedAt > timeout) {
      throw new Error("Timed out waiting for expected condition.");
    }

    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

function sendAndWait(socket, outgoingMessage, predicate) {
  const response = waitForMessage(socket, predicate);

  socket.send(JSON.stringify(outgoingMessage));

  return response;
}

// --------------------------------------------------
// Test Setup
// --------------------------------------------------

const httpServer = createHttpServer(() => false);

const webSocketServer = createWebSocketServer(httpServer, () => false);

const heartbeatInterval = startHeartbeat(30_000);

const clients = [];

let room;

async function startTestServer() {
  httpServer.listen(0, "127.0.0.1");

  await once(httpServer, "listening");

  const address = httpServer.address();

  if (!address || typeof address === "string") {
    throw new Error("Could not determine test server port.");
  }

  return `ws://127.0.0.1:${address.port}/ws`;
}

// --------------------------------------------------
// Main Integration Test
// --------------------------------------------------

async function runTests() {
  console.log("\n----------------------------------------");
  console.log("Bear WebSocket Integration Test");
  console.log("----------------------------------------\n");

  const url = await startTestServer();

  console.log("[Setup] Temporary game server started.");

  // Create a room that accepts exactly two players.
  room = roomManager.create({
    maxPlayers: 2,
  });

  console.log(`[Setup] Room created: ${room.id}`);
  console.log(`[Setup] Room capacity: ${room.maxPlayers}`);

  // ------------------------------------------------
  // Test 1: Connect three clients
  // ------------------------------------------------

  const client1 = await connectClient(url);
  const client2 = await connectClient(url);
  const client3 = await connectClient(url);

  clients.push(client1, client2, client3);

  console.log("[PASS] Three WebSocket clients connected.");

  // ------------------------------------------------
  // Test 2: First player joins
  // ------------------------------------------------

  const player1Joined = sendAndWait(
    client1,
    {
      type: "JOIN_ROOM",
      roomId: room.id,
      playerName: "Player One",
    },
    (message) => message.type === "ROOM_JOINED",
  );

  const player1Response = await player1Joined;

  assert.equal(player1Response.roomId, room.id);
  assert.equal(room.players.length, 1);

  const player1Id = player1Response.playerId;

  console.log("[PASS] First player joined the room.");

  // ------------------------------------------------
  // Test 3: Second player joins
  // ------------------------------------------------

  const player2Response = await sendAndWait(
    client2,
    {
      type: "JOIN_ROOM",
      roomId: room.id,
      playerName: "Player Two",
    },
    (message) => message.type === "ROOM_JOINED",
  );

  assert.equal(player2Response.roomId, room.id);
  assert.equal(room.players.length, 2);

  const player2Id = player2Response.playerId;

  console.log("[PASS] Second player joined the room.");

  // ------------------------------------------------
  // Test 4: Third player is rejected
  // ------------------------------------------------

  const fullRoomResponse = await sendAndWait(
    client3,
    {
      type: "JOIN_ROOM",
      roomId: room.id,
      playerName: "Player Three",
    },
    (message) => message.type === "ERROR",
  );

  assert.equal(fullRoomResponse.code, "ROOM_UNAVAILABLE");
  assert.equal(room.players.length, 2);

  console.log("[PASS] Third player rejected because room is full.");

  // ------------------------------------------------
  // Test 5: Player sends movement input
  // ------------------------------------------------

  client1.send(
    JSON.stringify({
      type: "PLAYER_INPUT",
      input: {
        sequence: 1,
        movement: {
          forward: true,
          backward: false,
          left: false,
          right: false,
        },
        rotationY: 1.25,
        jump: false,
      },
    }),
  );

  await waitForCondition(() => {
    const player = room.players.find((existing) => existing.id === player1Id);

    return player?.lastInputSequence === 1;
  });

  const player1 = room.players.find((player) => player.id === player1Id);

  assert.ok(player1);
  assert.equal(player1.input.movement.forward, true);
  assert.equal(player1.input.movement.backward, false);
  assert.equal(player1.input.rotationY, 1.25);

  console.log("[PASS] Player movement input received and stored.");

  // ------------------------------------------------
  // Test 6: Duplicate input is ignored
  // ------------------------------------------------

  client1.send(
    JSON.stringify({
      type: "PLAYER_INPUT",
      input: {
        sequence: 1,
        movement: {
          forward: false,
          backward: true,
          left: false,
          right: false,
        },
        rotationY: 2,
        jump: false,
      },
    }),
  );

  await new Promise((resolve) => setTimeout(resolve, 100));

  assert.equal(player1.lastInputSequence, 1);
  assert.equal(player1.input.movement.forward, true);

  console.log("[PASS] Duplicate input packet ignored.");

  // ------------------------------------------------
  // Test 7: Player leaves the room
  // ------------------------------------------------

  const playerLeftResponse = await sendAndWait(
    client1,
    {
      type: "LEAVE_ROOM",
    },
    (message) => message.type === "ROOM_LEFT",
  );

  assert.equal(playerLeftResponse.roomId, room.id);

  assert.equal(
    room.players.some((player) => player.id === player1Id),
    false,
  );

  assert.equal(room.players.length, 1);

  console.log("[PASS] Player successfully left the room.");

  // ------------------------------------------------
  // Test 8: Unexpected disconnection
  // ------------------------------------------------

  const client2Closed = once(client2, "close");

  client2.close();

  await client2Closed;

  await waitForCondition(() => room.players.length === 0);

  assert.equal(
    room.players.some((player) => player.id === player2Id),
    false,
  );

  console.log("[PASS] Disconnected player automatically removed.");

  // ------------------------------------------------
  // Test 9: Room remains available
  // ------------------------------------------------

  assert.equal(room.status, "waiting");
  assert.equal(room.players.length, 0);

  console.log("[PASS] Empty room remains available.");

  console.log("\n----------------------------------------");
  console.log("ALL INTEGRATION TESTS PASSED");
  console.log("----------------------------------------\n");
}

// --------------------------------------------------
// Cleanup
// --------------------------------------------------

async function cleanup() {
  console.log("[Cleanup] Closing test resources...");

  clearInterval(heartbeatInterval);

  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.close();
    } else if (client.readyState === WebSocket.CONNECTING) {
      client.terminate();
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 100));

  if (room) {
    roomManager.removeRoom(room.id);
  }

  await new Promise((resolve) => {
    webSocketServer.close(() => resolve());
  });

  if (httpServer.listening) {
    await new Promise((resolve, reject) => {
      httpServer.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}

// --------------------------------------------------
// Execute
// --------------------------------------------------

try {
  await runTests();
} catch (error) {
  console.error("\n[FAIL] Integration test failed:");
  console.error(error);

  process.exitCode = 1;
} finally {
  await cleanup();
}
