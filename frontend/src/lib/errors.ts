// Turns a backend error response body into a message that can be shown to the user.

export function apiErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;

  const { message, errors } = body as { message?: unknown; errors?: unknown };

  if (typeof message === "string" && message.trim()) return message;

  const validationMessage = firstError(errors);
  return validationMessage ?? fallback;
}

function firstError(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstError(item);
      if (found) return found;
    }
    return null;
  }

  if (value && typeof value === "object") {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      const found = firstError(nested);
      if (found) return found;
    }
  }

  return null;
}
