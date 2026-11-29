import WebSocket from "ws";

const socket = new WebSocket("ws://localhost:3001/ws");

socket.on("open", () => {
  console.log("Connected to Bear Game Server.");

  socket.send(
    JSON.stringify({
      type: "PING",
      timestamp: Date.now(),
    }),
  );
});

socket.on("message", (data) => {
  const message = JSON.parse(data.toString());

  console.log("Received:", message);

  if (message.type === "PONG") {
    console.log("PING/PONG test successful.");

    socket.close();
  }
});

socket.on("close", (code, reason) => {
  console.log("Connection closed:", code, reason.toString());
});

socket.on("error", (error) => {
  console.error("WebSocket error:", error.message);
});
