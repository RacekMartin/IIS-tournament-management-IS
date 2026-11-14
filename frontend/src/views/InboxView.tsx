import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Check, Search, X } from "lucide-react";
import { Pill } from "../components/ui";
import PageHeader from "../layout/PageHeader";
import "./views.css";
import { apiErrorMessage } from "../lib/errors.js";
import { apiFetch } from "../lib/api.js";

const API_BASE = "http://localhost:8000/api/v1";
export type InboxMessage = {
  id: string;
  title: string;
  content: string;
  isNew: boolean;
};

export type InboxOutletContext = {
  userId?: number;
  refreshSignal: number;
  onMarkedSeen: (unreadCount: number) => void;
};

type RawMessage = {
  id: number;
  type: string;
  content: string;
  seen: boolean;
  createdAt: string;
};

// Small words kept lowercase when rendering a MessageType as a title.
const LOWERCASE = new Set(["to", "from", "of", "for", "and", "the"]);

function titleFromType(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((word, i) =>
      i > 0 && LOWERCASE.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

function toInboxMessage(m: RawMessage): InboxMessage {
  return {
    id: String(m.id),
    title: titleFromType(m.type),
    content: m.content,
    isNew: !m.seen,
  };
}

export default function InboxView() {
  const { userId, refreshSignal, onMarkedSeen } = useOutletContext<InboxOutletContext>();

  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (userId == null) return;

    let cancelled = false; // ignore the result if we unmounted/navigated away

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const res = await apiFetch(`${API_BASE}/messages`);
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        // Responses are wrapped in `{ data }` by the backend.
        const { data }: { data: RawMessage[] } = await res.json();
        if (!cancelled) setMessages(data.map(toInboxMessage));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [userId, refreshSignal]); // refetch when new messages arrive

  async function markSeen(id: string) {
    try {
      const res = await apiFetch(`${API_BASE}/messages/${id}/seen`, {
        method: "PATCH",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Request failed: ${res.status}`));
      }
      const { data } = (await res.json()) as { data: { unreadCount: number } };
      const unreadCount = data.unreadCount;

      setMessages((msgs) => msgs.map((m) => (m.id === id ? { ...m, isNew: false } : m)));
      onMarkedSeen(unreadCount);
    } catch (e) {
      console.error("Failed to mark message as seen", e);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => `${m.title} ${m.content}`.toLowerCase().includes(q));
  }, [messages, query]);

  if (userId == null) {
    return (
      <>
        <PageHeader title="Inbox" description="Sign in to view your messages and notifications." />
        <div className="view__body">
          <p className="view__empty inbox__empty">Your inbox is available after you sign in.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Inbox"
        description="Messages and notifications about your tournaments and teams."
      />

      <div className="view__body">
        <div className="search">
          <Search className="search__icon" size={18} aria-hidden="true" />
          <input
            className="search__input"
            type="text"
            role="searchbox"
            autoComplete="off"
            placeholder="Search messages"
            aria-label="Search messages"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="search__clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        {loading ? (
          <p className="inbox__empty">Loading…</p>
        ) : error ? (
          <p className="view__empty inbox__empty">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="inbox__empty">
            {messages.length === 0 ? "No messages." : `No messages match “${query.trim()}”.`}
          </p>
        ) : (
          <div className="inbox" aria-live="polite">
            {filtered.map((m) => (
              <article key={m.id} className={"msg" + (m.isNew ? " msg--new" : "")}>
                <div className="msg__head">
                  <div className="msg__title">
                    {m.title}
                    {m.isNew && <Pill>New</Pill>}
                  </div>

                  <label className="check">
                    <span>Mark as seen</span>
                    <input
                      type="checkbox"
                      checked={!m.isNew}
                      disabled={!m.isNew}
                      onChange={(e) => {
                        if (e.target.checked) markSeen(m.id);
                      }}
                    />
                    <span className="check__box">
                      <Check size={16} strokeWidth={3} aria-hidden="true" />
                    </span>
                  </label>
                </div>

                <div className="msg__body">{m.content}</div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
