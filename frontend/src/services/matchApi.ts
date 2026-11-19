import { requestData } from "./apiClient";
import type { UserMatches } from "../models/match";

export function getUserMatches(userId: number, token: string | undefined): Promise<UserMatches> {
  return requestData<UserMatches>(`matches/${userId}`, {}, token);
}