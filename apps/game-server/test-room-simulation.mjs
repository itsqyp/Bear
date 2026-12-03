import assert from "node:assert/strict";

import { createRoom } from "./src/rooms/room.ts";
import { createPlayer } from "./src/players/player.ts";
import { simulateRoom } from "./src/simulation/room-simulation.ts";

// --------------------------------------------------
// Test Setup
// --------------------------------------------------

const room = createRoom({
  maxPlayers: 2,
});

const player = createPlayer({
  name: "TestBear",
  socket: {},
});

room.players.push(player);

// --------------------------------------------------
// Test 1: Waiting Room
// --------------------------------------------------

simulateRoom(room, 0.05);

assert.equal(room.tick, 0);

console.log("[PASS] Waiting rooms are not simulated.");

// --------------------------------------------------
// Test 2: Active Room Movement and Jumping
// --------------------------------------------------

room.status = "active";

player.input.movement.forward = true;
player.input.rotationY = 0;
player.input.jump = true;
player.jumpRequested = true;

simulateRoom(room, 0.05);

// Horizontal movement.
assert.ok(player.position.z < 0);

// Vertical movement.
assert.ok(player.position.y > 0);

// Jump velocity should be positive.
assert.ok(player.verticalVelocity > 0);

// Grounded state should be false.
assert.equal(player.isGrounded, false);

// Tick should advance once.
assert.equal(room.tick, 1);

console.log("[PASS] Horizontal movement works.");
console.log("[PASS] Jumping and gravity work.");
console.log("[PASS] Room tick advances correctly.");

// --------------------------------------------------
// Test 3: Ground Collision
// --------------------------------------------------

player.input.movement.forward = false;
player.input.jump = false;

player.position.y = 0.1;
player.verticalVelocity = -5;
player.isGrounded = false;
player.jumpRequested = false;

simulateRoom(room, 0.05);

assert.equal(player.position.y, 0);
assert.equal(player.verticalVelocity, 0);
assert.equal(player.isGrounded, true);

assert.equal(room.tick, 2);

console.log("[PASS] Ground collision works.");
console.log("[PASS] Player cannot fall below ground.");

// --------------------------------------------------
// Test 4: Invalid Delta Time
// --------------------------------------------------

const previousTick = room.tick;
const previousPosition = { ...player.position };

simulateRoom(room, 0);
simulateRoom(room, -0.05);
simulateRoom(room, Number.NaN);

assert.equal(room.tick, previousTick);
assert.deepEqual(player.position, previousPosition);

console.log("[PASS] Invalid delta time is ignored.");

// --------------------------------------------------
// Test Complete
// --------------------------------------------------

console.log("\nALL ROOM SIMULATION TESTS PASSED.");
