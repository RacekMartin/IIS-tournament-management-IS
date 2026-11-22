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

// GET /users?search=...&role=...
export function listUsers(search: string, role: string): Promise<User[]> {
  const params = new URLSearchParams();
  if (search.trim() !== "") {
    params.set("search", search.trim());
  }
  if (role !== "") {
    params.set("role", role);
  }

  const query = params.toString();
  const path = query === "" ? "users" : "users?" + query;

  return makeApiRequest<User[]>(path);
}
