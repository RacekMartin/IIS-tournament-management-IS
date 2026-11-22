import { apiUrl } from "../config.js";
import { ApiError } from "../errors/ApiError.js";
import { apiErrorMessage } from "../lib/errors.js";
import { apiFetch } from "../lib/api.js";

type DataResponse<T> = { data: T };
type ErrorFallback = string | ((status: number) => string);

const defaultFallback: ErrorFallback = (status) => `Request failed: ${status}`;

export async function makeApiRequest<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
  fallback: ErrorFallback = defaultFallback,
): Promise<T> {
  const response = await apiFetch(apiUrl(path), init, token);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      apiErrorMessage(body, typeof fallback === "function" ? fallback(response.status) : fallback),
      response.status,
    );
  }

  if ((!body || typeof body !== "object" || !("data" in body))) {
    throw new ApiError("The server returned an invalid response.", response.status);
  }

  return (body as DataResponse<T>).data;
}

export async function requestOk(
  path: string,
  init: RequestInit = {},
  fallback: ErrorFallback = defaultFallback,
): Promise<void> {
  const response = await apiFetch(apiUrl(path), init);
  if (response.ok) return;

  const body: unknown = await response.json().catch(() => null);
  throw new ApiError(
    apiErrorMessage(body, typeof fallback === "function" ? fallback(response.status) : fallback),
    response.status,
  );
}
