"use client";

import { useState } from "react";
import { GameConnection } from "@/lib/game/game-connection";
import { useGameStore } from "@/stores/game-store";

const DEFAULT_SERVER_URL = "ws://localhost:3001/ws";

export default function GameLobby() {
  const [connection] = useState(() => new GameConnection());

  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER_URL);
  const [playerName, setPlayerName] = useState("");
  const [roomIdInput, setRoomIdInput] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [formError, setFormError] = useState<string | null>(null);

  const connectionStatus = useGameStore((state) => state.connectionStatus);
  const serverReady = useGameStore((state) => state.serverReady);
  const connectionError = useGameStore((state) => state.connectionError);

  const roomId = useGameStore((state) => state.roomId);
  const playerId = useGameStore((state) => state.playerId);
  const roomCapacity = useGameStore((state) => state.maxPlayers);
  const players = useGameStore((state) => state.players);
  const tick = useGameStore((state) => state.tick);

  const isConnected = connectionStatus === "connected";
  const isInRoom = roomId !== null;

  function handleConnect() {
    setFormError(null);

    if (!serverUrl.trim()) {
      setFormError("Enter a game server URL.");
      return;
    }

    connection.connect(serverUrl.trim());
  }

  function handleDisconnect() {
    connection.disconnect();
  }

  function handleCreateRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = playerName.trim();

    if (trimmedName.length < 1 || trimmedName.length > 24) {
      setFormError("Player name must contain 1–24 characters.");
      return;
    }

    if (maxPlayers < 2 || maxPlayers > 8) {
      setFormError("Room capacity must be between 2 and 8.");
      return;
    }

    const success = connection.createRoom(trimmedName, maxPlayers);

    if (!success) {
      setFormError("Unable to send the create-room request.");
    }
  }

  function handleJoinRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = playerName.trim();
    const trimmedRoomId = roomIdInput.trim();

    if (trimmedName.length < 1 || trimmedName.length > 24) {
      setFormError("Player name must contain 1–24 characters.");
      return;
    }

    if (!trimmedRoomId) {
      setFormError("Enter a room ID.");
      return;
    }

    const success = connection.joinRoom(trimmedRoomId, trimmedName);

    if (!success) {
      setFormError("Unable to send the join-room request.");
    }
  }

  function handleLeaveRoom() {
    setFormError(null);

    if (!connection.leaveRoom()) {
      setFormError("Unable to leave the room.");
    }
  }

  return (
    <main className="min-h-screen bg-[#080b14] px-5 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-10 text-center">
          <h1 className="text-5xl font-bold tracking-wider">BEAR</h1>

          <p className="mt-3 text-sm text-gray-400">
            Multiplayer Survival Game
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Server Connection */}
          <section className="rounded-xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-5 text-xl font-semibold">Game Server</h2>

            <label className="mb-2 block text-sm text-gray-400">
              WebSocket Server URL
            </label>

            <input
              type="text"
              value={serverUrl}
              onChange={(event) => setServerUrl(event.target.value)}
              disabled={isConnected}
              placeholder="ws://localhost:3001/ws"
              className="mb-4 w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
            />

            <div className="mb-5 flex items-center gap-3">
              <span
                className={`h-3 w-3 rounded-full ${
                  serverReady
                    ? "bg-green-500"
                    : connectionStatus === "connecting" || isConnected
                      ? "bg-yellow-500"
                      : connectionStatus === "error"
                        ? "bg-red-500"
                        : "bg-gray-500"
                }`}
              />

              <span className="text-sm text-gray-300">
                {serverReady
                  ? "Connected and ready"
                  : connectionStatus === "connecting"
                    ? "Connecting..."
                    : isConnected
                      ? "Connected — waiting for handshake"
                      : connectionStatus === "error"
                        ? "Connection error"
                        : "Disconnected"}
              </span>
            </div>

            {!isConnected ? (
              <button
                type="button"
                onClick={handleConnect}
                disabled={connectionStatus === "connecting"}
                className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Connect to Server
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDisconnect}
                className="w-full rounded-lg bg-red-600 px-4 py-3 font-semibold transition hover:bg-red-500"
              >
                Disconnect
              </button>
            )}
          </section>

          {/* Player Information */}
          <section className="rounded-xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-5 text-xl font-semibold">Player Information</h2>

            <label className="mb-2 block text-sm text-gray-400">
              Player Name
            </label>

            <input
              type="text"
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
              maxLength={24}
              placeholder="Enter your player name"
              disabled={isInRoom}
              className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
            />

            <p className="mt-2 text-xs text-gray-500">
              Your name must contain 1–24 characters.
            </p>
          </section>

          {/* Create Room */}
          <section className="rounded-xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-5 text-xl font-semibold">Create Room</h2>

            <form onSubmit={handleCreateRoom}>
              <label className="mb-2 block text-sm text-gray-400">
                Maximum Players
              </label>

              <select
                value={maxPlayers}
                onChange={(event) => setMaxPlayers(Number(event.target.value))}
                disabled={!serverReady || isInRoom}
                className="mb-5 w-full rounded-lg border border-white/10 bg-[#111827] px-4 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
              >
                {[2, 3, 4, 5, 6, 7, 8].map((capacity) => (
                  <option key={capacity} value={capacity}>
                    {capacity} Players
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={!serverReady || isInRoom}
                className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Create Room
              </button>
            </form>
          </section>

          {/* Join Room */}
          <section className="rounded-xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="mb-5 text-xl font-semibold">Join Room</h2>

            <form onSubmit={handleJoinRoom}>
              <label className="mb-2 block text-sm text-gray-400">
                Room ID
              </label>

              <input
                type="text"
                value={roomIdInput}
                onChange={(event) => setRoomIdInput(event.target.value)}
                disabled={!serverReady || isInRoom}
                placeholder="Enter an existing room ID"
                className="mb-5 w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!serverReady || isInRoom}
                className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Join Room
              </button>
            </form>
          </section>
        </div>

        {/* Errors */}
        {(formError || connectionError) && (
          <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {formError || connectionError}
          </div>
        )}

        {/* Room Information */}
        <section className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Room Information</h2>

            {isInRoom && (
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold transition hover:bg-red-500"
              >
                Leave Room
              </button>
            )}
          </div>

          {!isInRoom ? (
            <p className="text-sm text-gray-400">
              You are not currently in a room.
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-400">Room ID</p>
                <p className="mt-1 break-all font-mono text-sm">{roomId}</p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Your Player ID</p>
                <p className="mt-1 break-all font-mono text-sm">{playerId}</p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Room Capacity</p>
                <p className="mt-1">
                  {roomCapacity ?? "Not available"} players
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Players in Latest Game State
                </p>
                <p className="mt-1">
                  {players.length}
                  {roomCapacity !== null ? ` / ${roomCapacity}` : ""}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Latest Server Tick</p>
                <p className="mt-1">{tick}</p>
              </div>

              {players.length > 0 && (
                <div>
                  <h3 className="mb-3 font-medium">Players</h3>

                  <div className="space-y-2">
                    {players.map((player) => (
                      <div
                        key={player.playerId}
                        className="rounded-lg bg-black/30 p-3"
                      >
                        <p className="font-medium">
                          {player.playerName}
                          {player.playerId === playerId && " (You)"}
                        </p>

                        <p className="text-xs text-gray-400">
                          Health: {player.health}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {players.length === 0 && (
                <p className="text-sm text-gray-500">
                  Waiting for the game server to send the first game state.
                </p>
              )}
            </div>
          )}
        </section>

        <footer className="mt-10 text-center text-xs text-gray-600">
          Bear Multiplayer — Development Lobby
        </footer>
      </div>
    </main>
  );
}
