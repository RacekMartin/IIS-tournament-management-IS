import { useEffect, useRef, useState } from "react";
import { apiFetch, hasDevAutoLogin } from "../lib/api.js";

const API_BASE = "http://localhost:8000/api/v1";

type InboxEvent = { unreadCount: number };
type Options = { onNewMessage?: (unreadCount: number) => void };

// Uses fetch rather than EventSource so the request can include the Bearer
// token added by apiFetch. The server identifies the user from that token.
export function useInboxEvents({ onNewMessage }: Options = {}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const onNewMessageRef = useRef(onNewMessage);

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  });

  useEffect(() => {
    // This temporary auth setup only has a token in local development.
    if (!hasDevAutoLogin) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function connect() {
      while (!signal.aborted) {
        try {
          const response = await apiFetch(`${API_BASE}/events`, {
            headers: { Accept: "text/event-stream" },
            signal,
          });

          // Don't retry an expired/missing token in a tight reconnect loop.
          if (response.status === 401 || response.status === 403) return;
          if (!response.ok) throw new Error(`Event stream failed: ${response.status}`);
          if (!response.body) throw new Error("Event stream response has no body");

          await readEventStream(response.body, signal, (event, data) => {
            if (event !== "sync" && event !== "new-message") return;
            const count = parseUnread(data);
            if (count === null) return;

            setUnreadCount(count);
            if (event === "new-message") onNewMessageRef.current?.(count);
          });
        } catch (error) {
          if (signal.aborted) return;
          console.error("Inbox event stream disconnected", error);
        }

        if (!signal.aborted) await waitBeforeReconnect(signal);
      }
    }

    void connect();
    return () => controller.abort();
  }, []);

  return { unreadCount, setUnreadCount };
}

async function readEventStream(
  stream: ReadableStream<Uint8Array>,
  signal: AbortSignal,
  onEvent: (event: string, data: string) => void,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let eventName = "message";
  let dataLines: string[] = [];

  const dispatch = () => {
    if (dataLines.length > 0) onEvent(eventName, dataLines.join("\n"));
    eventName = "message";
    dataLines = [];
  };

  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let newlineIndex = buffer.indexOf("\n");
      while (newlineIndex !== -1) {
        let line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);

        if (line === "") {
          dispatch();
        } else if (!line.startsWith(":")) {
          const colonIndex = line.indexOf(":");
          const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
          let value = colonIndex === -1 ? "" : line.slice(colonIndex + 1);
          if (value.startsWith(" ")) value = value.slice(1);

          if (field === "event") eventName = value;
          if (field === "data") dataLines.push(value);
        }

        newlineIndex = buffer.indexOf("\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parseUnread(data: string): number | null {
  try {
    const event = JSON.parse(data) as InboxEvent;
    return Number.isInteger(event.unreadCount) ? event.unreadCount : null;
  } catch {
    return null;
  }
}

function waitBeforeReconnect(signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();

  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      signal.removeEventListener("abort", finish);
      resolve();
    };

    const timeout = setTimeout(finish, 1_000);
    signal.addEventListener("abort", finish, { once: true });
  });
}
