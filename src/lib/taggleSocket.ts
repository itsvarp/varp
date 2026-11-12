type SocketOptions<T> = {
  apiUrl: string;
  subscribeToId: string;
  eventType: "ACTIVITY_UPDATE" | "PRESENCE_UPDATE";
  onData: (data: T) => void;
};

function toWebSocketUrl(apiUrl: string): string {
  const base = apiUrl.replace(/\/+$/, "");
  if (base.startsWith("https://")) {
    return `wss://${base.slice("https://".length)}/socket`;
  }
  if (base.startsWith("http://")) {
    return `ws://${base.slice("http://".length)}/socket`;
  }
  return `${base}/socket`;
}

/** Subscribes to a Taggle gateway WebSocket stream with heartbeats and auto-reconnect. */
export function connectTaggleSocket<T>({
  apiUrl,
  subscribeToId,
  eventType,
  onData,
}: SocketOptions<T>): () => void {
  let closed = false;
  let ws: WebSocket | null = null;
  let heartbeatTimer: number | null = null;
  let reconnectTimer: number | null = null;
  let backoffMs = 1_000;

  function clearTimers() {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function scheduleReconnect() {
    if (closed) return;
    const delay = backoffMs;
    backoffMs = Math.min(backoffMs * 2, 30_000);
    reconnectTimer = window.setTimeout(connect, delay);
  }

  function connect() {
    if (closed) return;

    try {
      ws = new WebSocket(toWebSocketUrl(apiUrl));
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onmessage = (event) => {
      if (closed || typeof event.data !== "string") return;

      let msg: { op?: number; t?: string; d?: unknown };
      try {
        msg = JSON.parse(event.data) as { op?: number; t?: string; d?: unknown };
      } catch {
        return;
      }

      if (msg.op === 1) {
        backoffMs = 1_000;
        const interval =
          typeof (msg.d as { heartbeat_interval?: unknown })?.heartbeat_interval ===
          "number"
            ? Math.max(
                5_000,
                (msg.d as { heartbeat_interval: number }).heartbeat_interval,
              )
            : 30_000;

        ws?.send(
          JSON.stringify({
            op: 2,
            d: { subscribe_to_id: subscribeToId },
          }),
        );

        if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
        heartbeatTimer = window.setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: 3 }));
          }
        }, interval);
        return;
      }

      if (
        msg.op === 0 &&
        (msg.t === "INIT_STATE" || msg.t === eventType) &&
        msg.d != null
      ) {
        onData(msg.d as T);
      }
    };

    ws.onclose = () => {
      clearTimers();
      scheduleReconnect();
    };

    ws.onerror = () => {
      ws?.close();
    };
  }

  connect();

  return () => {
    closed = true;
    clearTimers();
    ws?.close();
  };
}
