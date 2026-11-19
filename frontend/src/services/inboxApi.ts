import type { InboxMessage, RawInboxMessage } from "../models/inbox.js";
import { makeApiRequest } from "./apiClient.js";

const LOWERCASE_TITLE_WORDS = new Set(["to", "from", "of", "for", "and", "the"]);

function titleFromType(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((word, index) =>
      index > 0 && LOWERCASE_TITLE_WORDS.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function toInboxMessage(message: RawInboxMessage): InboxMessage {
  return {
    id: String(message.id),
    title: titleFromType(message.type),
    content: message.content,
    isNew: !message.seen,
  };
}

export async function getInbox(): Promise<InboxMessage[]> {
  const messages = await makeApiRequest<RawInboxMessage[]>("messages");
  return messages.map(toInboxMessage);
}

export function markInboxMessageSeen(id: string): Promise<{ unreadCount: number }> {
  return makeApiRequest(`messages/${encodeURIComponent(id)}/seen`, { method: "PATCH" });
}
