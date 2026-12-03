import assert from "node:assert/strict";

import { createRoom } from "./src/rooms/room.ts";
import { createPlayer } from "./src/players/player.ts";

import { broadcastRoomState } from "./src/simulation/state-broadcaster.ts";

// --------------------------------------------------
// Mock WebSocket
// --------------------------------------------------

function createMockSocket() {
  const messages = [];

  return {
    readyState: 1,

    messages,

    send(data) {
      messages.push(JSON.parse(data));
    },
  };
}

// --------------------------------------------------
// Test Setup
// --------------------------------------------------

const roomA = createRoom({ maxPlayers: 2 });
const roomB = createRoom({ maxPlayers: 2 });

roomA.status = "active";
roomB.status = "active";

roomA.tick = 10;
roomB.tick = 20;

// Create players for Room A.
const socketA1 = createMockSocket();
const socketA2 = createMockSocket();

const playerA1 = createPlayer({
  name: "BearOne",
  socket: socketA1,
});

const playerA2 = createPlayer({
  name: "BearTwo",
  socket: socketA2,
});

// Create players for Room B.
const socketB1 = createMockSocket();

const playerB1 = createPlayer({
  name: "BearThree",
  socket: socketB1,
});

// Add players to their respective rooms.
roomA.players.push(playerA1, playerA2);
roomB.players.push(playerB1);

// Configure different player positions.
playerA1.position = { x: 1, y: 0, z: 2 };
playerA2.position = { x: 3, y: 0, z: 4 };
playerB1.position = { x: 100, y: 0, z: 200 };

// --------------------------------------------------
// Test 1: Broadcast to Room A
// --------------------------------------------------

broadcastRoomState(roomA);

assert.equal(socketA1.messages.length, 1);
assert.equal(socketA2.messages.length, 1);

console.log("[PASS] Snapshot delivered to every player in Room A.");

// --------------------------------------------------
// Test 2: Verify Snapshot Structure
// --------------------------------------------------

const messageA = socketA1.messages[0];

assert.equal(messageA.type, "GAME_STATE");
assert.equal(messageA.roomId, roomA.id);
assert.equal(messageA.tick, 10);

assert.ok(Number.isFinite(messageA.serverTime));

assert.equal(messageA.players.length, 2);

assert.deepEqual(messageA.players[0].position, {
  x: 1,
  y: 0,
  z: 2,
});

assert.deepEqual(messageA.players[1].position, {
  x: 3,
  y: 0,
  z: 4,
});

console.log("[PASS] GAME_STATE snapshot contains correct data.");

// --------------------------------------------------
// Test 3: Verify Same Snapshot for Room A
// --------------------------------------------------

assert.deepEqual(socketA1.messages[0], socketA2.messages[0]);

console.log("[PASS] All players in Room A receive the same snapshot.");

// --------------------------------------------------
// Test 4: No Cross-Room Broadcasting
// --------------------------------------------------

assert.equal(socketB1.messages.length, 0);

broadcastRoomState(roomB);

assert.equal(socketB1.messages.length, 1);

assert.equal(socketA1.messages.length, 1);
assert.equal(socketA2.messages.length, 1);

const messageB = socketB1.messages[0];

assert.equal(messageB.roomId, roomB.id);
assert.equal(messageB.tick, 20);

assert.equal(messageB.players.length, 1);

assert.equal(messageB.players[0].playerId, playerB1.id);

assert.notEqual(messageB.roomId, messageA.roomId);

console.log("[PASS] Room B receives only its own snapshot.");

// --------------------------------------------------
// Test 5: Waiting Room Is Not Broadcast
// --------------------------------------------------

const waitingRoom = createRoom({ maxPlayers: 2 });
const waitingSocket = createMockSocket();

const waitingPlayer = createPlayer({
  name: "WaitingBear",
  socket: waitingSocket,
});

waitingRoom.players.push(waitingPlayer);

broadcastRoomState(waitingRoom);

assert.equal(waitingSocket.messages.length, 0);

console.log("[PASS] Waiting rooms are not broadcast.");

// --------------------------------------------------
// Test 6: Snapshot Is Independent of Player State
// --------------------------------------------------

playerA1.position.x = 999;

assert.equal(socketA1.messages[0].players[0].position.x, 1);

console.log("[PASS] Previously broadcast snapshots remain unchanged.");

// --------------------------------------------------
// Test Complete
// --------------------------------------------------

console.log("\nALL STATE BROADCASTER TESTS PASSED.");
