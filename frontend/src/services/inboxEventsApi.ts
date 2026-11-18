import { apiUrl } from "../config.js";
import { apiFetch } from "../lib/api.js";

export async function readInboxEvents(
  signal: AbortSignal,
  accessToken: string,
  onEvent: (event: string, data: string) => void,
): Promise<"unauthorized" | void> {
  const response = await apiFetch(apiUrl("events"), {
    headers: { Accept: "text/event-stream" },
    signal,
  }, accessToken);

  // Avoid retrying an expired or missing token in a tight reconnect loop.
  if (response.status === 401 || response.status === 403) return "unauthorized";
  if (!response.ok) throw new Error(`Event stream failed: ${response.status}`);
  if (!response.body) throw new Error("Event stream response has no body");

  await readEventStream(response.body, signal, onEvent);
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
