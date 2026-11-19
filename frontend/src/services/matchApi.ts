import { makeApiRequest } from "./apiClient";
import type { UserMatches } from "../models/match";

export function getUserMatches(userId: number, token: string | undefined): Promise<UserMatches> {
  return makeApiRequest<UserMatches>(`matches/${userId}`, {}, token);
}