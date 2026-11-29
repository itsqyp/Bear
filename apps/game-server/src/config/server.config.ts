function getPort(): number {
  const port = Number(process.env.GAME_SERVER_PORT ?? 3001);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("GAME_SERVER_PORT must be a valid port number.");
  }

  return port;
}

export const serverConfig = {
  host: process.env.GAME_SERVER_HOST ?? "0.0.0.0",

  port: getPort(),

  serverId: process.env.GAME_SERVER_ID ?? "local-game-server",

  websocketPath: "/ws",

  heartbeatInterval: 30_000,

  shutdownTimeout: 10_000,

  maxPayload: 16 * 1024,
} as const;
