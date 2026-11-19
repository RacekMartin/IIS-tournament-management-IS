import { useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext.js";
import { readInboxEvents } from "../services/inboxEventsApi.js";

type InboxEvent = { unreadCount: number };
type Options = { onNewMessage?: (unreadCount: number) => void };

// Uses fetch rather than EventSource so the request can include the Bearer
// token added by apiFetch. The server identifies the user from that token.
export function useInboxEventsViewModel({ onNewMessage }: Options = {}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const onNewMessageRef = useRef(onNewMessage);
  const authContext = useAuth();
  const accessToken = authContext.accessToken;

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function connect() {
      while (!signal.aborted) {
        try {
          if (!accessToken) return;
          const result = await readInboxEvents(signal, accessToken, (event, data) => {
            if (event !== "sync" && event !== "new-message") return;
            const count = parseUnread(data);
            if (count === null) return;

            setUnreadCount(count);
            if (event === "new-message") onNewMessageRef.current?.(count);
          });
          if (result === "unauthorized") return;
        } catch (error) {
          if (signal.aborted) return;
          console.error("Inbox event stream disconnected", error);
        }

        if (!signal.aborted) await waitBeforeReconnect(signal);
      }
    }

    void connect();
    return () => controller.abort();
  }, [accessToken]);

  return { unreadCount, setUnreadCount };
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
