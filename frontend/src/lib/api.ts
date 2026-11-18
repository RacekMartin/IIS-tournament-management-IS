import { apiUrl } from "../config.js";

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}, token: string): Promise<Response> {
  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(input, { ...init, headers });
}
