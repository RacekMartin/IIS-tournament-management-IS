import type { User, UserStat } from "../models/user.js";
import { ApiError } from "../errors/ApiError.js";
import { makeApiRequest } from "./apiClient.js";

const userPath = (userId: number | string) => `users/${encodeURIComponent(String(userId))}`;

export function getUser(userId: number | string): Promise<User> {
  return makeApiRequest(userPath(userId));
}

export async function getUserStats(userId: number | string): Promise<UserStat[] | null> {
  try {
    return await makeApiRequest(`${userPath(userId)}/stats`);
  } catch (error) {
    // The existing profile view treats an HTTP error for stats as optional,
    // but still reports network failures through its normal error state.
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export function updateUser(
  userId: number,
  draft: Pick<User, "firstName" | "lastName" | "email">,
): Promise<User> {
  return makeApiRequest(userPath(userId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  }, (status) => `Save failed: ${status}`);
}

export function promoteUserToAdmin(userId: number): Promise<User> {
  return makeApiRequest(`${userPath(userId)}/make-admin`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
  });
}

export function deleteUser(userId: number): Promise<User> {
  return makeApiRequest(userPath(userId), {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });
}

// GET /users?search=...
export function listUsers(search: string): Promise<User[]> {
  const text = search.trim();
  const path = text === "" ? "users" : "users?search=" + encodeURIComponent(text);
  return makeApiRequest<User[]>(path);
}
