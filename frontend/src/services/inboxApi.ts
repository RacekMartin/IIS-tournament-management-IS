import type { InboxMessage, RawInboxMessage } from "../models/inbox.js";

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

export function toInboxMessage(message: RawInboxMessage): InboxMessage {
  return {
    id: String(message.id),
    title: titleFromType(message.type),
    content: message.content,
    isNew: !message.seen,
  };
}
