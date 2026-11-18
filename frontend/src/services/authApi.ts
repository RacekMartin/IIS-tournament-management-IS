import type { CurrentUser } from "../models/user.js";
import { ApiError } from "../errors/ApiError.js";
import { requestData } from "./apiClient.js";

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    return await requestData<CurrentUser>(
      "auth/me",
      {},
      (status) => `Could not load the current user (${status}).`,
    );
  } catch (error) {
    // The layout has always treated an unauthenticated session as signed out.
    if (error instanceof ApiError && error.statusCode === 401) return null;
    throw error;
  }
}
