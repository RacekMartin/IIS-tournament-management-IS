import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../contexts/AuthContext.js";
import { toInboxMessage } from "../services/inboxApi.js";
import type { InboxMessage, RawInboxMessage } from "../models/inbox.js";

type Options = {
  userId?: number;
  refreshSignal: number;
  onMarkedSeen: (unreadCount: number) => void;
};

export function useInboxViewModel({ userId, refreshSignal, onMarkedSeen }: Options) {
  const { makeProtectedApiRequest } = useAuth();
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (userId == null) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const raw = await makeProtectedApiRequest<RawInboxMessage[]>("messages");
        if (!cancelled) setMessages(raw.map(toInboxMessage));
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [userId, refreshSignal, makeProtectedApiRequest]);

  const markSeen = async (id: string) => {
    try {
      const { unreadCount } = await makeProtectedApiRequest<{ unreadCount: number }>(`messages/${encodeURIComponent(id)}/seen`, { method: "PATCH" });
      setMessages((current) =>
        current.map((message) => (message.id === id ? { ...message, isNew: false } : message)),
      );
      onMarkedSeen(unreadCount);
    } catch (cause) {
      // Preserve the existing behavior: failed mark-seen requests are logged,
      // while the current message remains unread in the UI.
      console.error("Failed to mark message as seen", cause);
    }
  };

  const filteredMessages = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return messages;
    return messages.filter((message) =>
      `${message.title} ${message.content}`.toLowerCase().includes(normalizedQuery),
    );
  }, [messages, query]);

  return { messages, filteredMessages, loading, error, query, setQuery, markSeen };
}
