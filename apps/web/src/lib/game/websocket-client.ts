import type { ClientMessage } from "@bear/shared";

// --------------------------------------------------
// WebSocket Client Types
// --------------------------------------------------

export interface WebSocketClientCallbacks {
  onOpen?: () => void;

  onMessage?: (data: string) => void;

  onClose?: (code: number, reason: string) => void;

  onError?: (event: Event) => void;

  onStatusChange?: (
    status: "connecting" | "connected" | "disconnected" | "error",
  ) => void;
}

// --------------------------------------------------
// WebSocket Client
// --------------------------------------------------

export class WebSocketClient {
  private socket: WebSocket | null = null;

  constructor(private readonly callbacks: WebSocketClientCallbacks = {}) {}

  // ------------------------------------------------
  // Connect
  // ------------------------------------------------

  connect(url: string): void {
    // Prevent duplicate connections.
    if (
      this.socket &&
      (this.socket.readyState === WebSocket.CONNECTING ||
        this.socket.readyState === WebSocket.OPEN)
    ) {
      return;
    }

    try {
      this.callbacks.onStatusChange?.("connecting");

      const socket = new WebSocket(url);

      this.socket = socket;

      socket.onopen = () => {
        if (this.socket !== socket) return;

        this.callbacks.onStatusChange?.("connected");
        this.callbacks.onOpen?.();
      };

      socket.onmessage = (event: MessageEvent) => {
        if (this.socket !== socket) return;

        if (typeof event.data !== "string") {
          console.warn("[WebSocket] Received a non-text message.");

          return;
        }

        this.callbacks.onMessage?.(event.data);
      };

      socket.onclose = (event: CloseEvent) => {
        if (this.socket !== socket) return;

        this.socket = null;

        this.callbacks.onStatusChange?.("disconnected");

        this.callbacks.onClose?.(event.code, event.reason);
      };

      socket.onerror = (event: Event) => {
        if (this.socket !== socket) return;

        this.callbacks.onStatusChange?.("error");
        this.callbacks.onError?.(event);
      };
    } catch (error) {
      this.socket = null;

      this.callbacks.onStatusChange?.("error");

      console.error("[WebSocket] Failed to establish connection:", error);
    }
  }

  // ------------------------------------------------
  // Send Message
  // ------------------------------------------------

  send(message: ClientMessage): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }

    this.socket.send(JSON.stringify(message));

    return true;
  }

  // ------------------------------------------------
  // Disconnect
  // ------------------------------------------------

  disconnect(code = 1000, reason = "Client disconnected"): void {
    if (!this.socket) {
      return;
    }

    if (
      this.socket.readyState === WebSocket.CONNECTING ||
      this.socket.readyState === WebSocket.OPEN
    ) {
      this.socket.close(code, reason);
    }
  }

  // ------------------------------------------------
  // Connection Status
  // ------------------------------------------------

  get isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}
