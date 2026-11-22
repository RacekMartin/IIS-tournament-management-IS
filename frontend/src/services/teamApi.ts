import type { Team } from "../models/team.js";
import type { User } from "../models/user.js";
import { makeApiRequest } from "./apiClient.js";

const teamPath = (teamId: number | string) => `team/${encodeURIComponent(String(teamId))}`;

export function getTeam(teamId: number | string): Promise<Team> {
  return makeApiRequest(teamPath(teamId));
}

export function getUsers(): Promise<User[]> {
  return makeApiRequest("users");
}
