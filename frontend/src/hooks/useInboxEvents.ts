import { useEffect, useRef, useState } from "react";

const API_BASE = "http://localhost:8000/api/v1";

type InboxEvent = { unreadCount: number };

// TODO: Change once auth is implemented
type Options = {
  userId?: number;
  onNewMessage?: (unreadCount: number) => void;
};

// Subscribes to the backend's Server-Sent Events stream and returns the number
// of unread inbox messages
export function useInboxEvents({ userId, onNewMessage }: Options = {}) {
  const [unreadCount, setUnreadCount] = useState(0);

  // Keep the latest callback without restarting the stream on every render.
  const onNewMessageRef = useRef(onNewMessage);

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  });

  useEffect(() => {
    if (userId == null) return;

    // Cookie-based auth is expected in the future. `EventSource` sends cookies
    // automatically on same-origin requests (and cross-origin with
    // `new EventSource(url, { withCredentials: true })`), so no extra wiring is
    // needed here once the `userId` query param is removed.
    const source = new EventSource(`${API_BASE}/events?userId=${userId}`);

    source.addEventListener("sync", (e) => {
      const count = parseUnread(e);
      if (count !== null) setUnreadCount(count);
    });

    source.addEventListener("new-message", (e) => {
      const count = parseUnread(e);
      if (count !== null) {
        setUnreadCount(count);
        onNewMessageRef.current?.(count);
      }
    });

    // "ping" events are ignored; EventSource reconnects automatically on drop.

    return () => source.close();
  }, [userId]);

  return { unreadCount, setUnreadCount };
}

function parseUnread(e: MessageEvent): number | null {
  try {
    const data = JSON.parse(e.data) as InboxEvent;
    return Number.isInteger(data.unreadCount) ? data.unreadCount : null;
  } catch {
    return null;
  }
}
