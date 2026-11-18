import { useOutletContext } from "react-router-dom";
import { Check, Search, X } from "lucide-react";
import { Pill } from "../components/ui.js";
import PageHeader from "../layout/PageHeader.js";
import "./pages.css";
import { useInboxViewModel } from "../viewmodels/useInboxViewModel.js";

export type InboxOutletContext = {
  userId?: number;
  refreshSignal: number;
  onMarkedSeen: (unreadCount: number) => void;
};

export default function InboxPage() {
  const context = useOutletContext<InboxOutletContext>();
  const vm = useInboxViewModel(context);

  if (context.userId == null) {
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
            value={vm.query}
            onChange={(event) => vm.setQuery(event.target.value)}
          />
          {vm.query && (
            <button
              type="button"
              className="search__clear"
              aria-label="Clear search"
              onClick={() => vm.setQuery("")}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        {vm.loading ? (
          <p className="inbox__empty">Loading…</p>
        ) : vm.error ? (
          <p className="view__empty inbox__empty">{vm.error}</p>
        ) : vm.filteredMessages.length === 0 ? (
          <p className="inbox__empty">
            {vm.messages.length === 0
              ? "No messages."
              : `No messages match “${vm.query.trim()}”.`}
          </p>
        ) : (
          <div className="inbox" aria-live="polite">
            {vm.filteredMessages.map((message) => (
              <article
                key={message.id}
                className={"msg" + (message.isNew ? " msg--new" : "")}
              >
                <div className="msg__head">
                  <div className="msg__title">
                    {message.title}
                    {message.isNew && <Pill>New</Pill>}
                  </div>

                  <label className="check">
                    <span>Mark as seen</span>
                    <input
                      type="checkbox"
                      checked={!message.isNew}
                      disabled={!message.isNew}
                      onChange={(event) => {
                        if (event.target.checked) void vm.markSeen(message.id);
                      }}
                    />
                    <span className="check__box">
                      <Check size={16} strokeWidth={3} aria-hidden="true" />
                    </span>
                  </label>
                </div>

                <div className="msg__body">{message.content}</div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
