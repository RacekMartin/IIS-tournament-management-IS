import type { MembershipState, Team, TeamJoinRequest } from "../models/team.js";
import type { User } from "../models/user.js";
import { makeApiRequest, requestOk } from "./apiClient.js";

const teamPath = (teamId: number | string) => `team/${encodeURIComponent(String(teamId))}`;

export function getTeam(teamId: number | string): Promise<Team> {
  return makeApiRequest(teamPath(teamId));
}

export function getTeamMembership(teamId: number | string): Promise<{ joinRequestState: MembershipState }> {
  return makeApiRequest(
    `${teamPath(teamId)}/membership`,
    {},
    (status) => `Failed to load membership: ${status}`,
  );
}

export function getTeamJoinRequests(teamId: number): Promise<TeamJoinRequest[]> {
  return makeApiRequest(
    `${teamPath(teamId)}/join-requests`,
    {},
    (status) => `Failed to load join requests: ${status}`,
  );
}

export function getUsers(): Promise<User[]> {
  return makeApiRequest("users", {}, (status) => `Failed to load users: ${status}`);
}

export function uploadTeamLogo(teamId: number, file: File): Promise<Team> {
  const formData = new FormData();
  formData.append("logo", file);
  return makeApiRequest(
    `${teamPath(teamId)}/logo`,
    { method: "POST", body: formData },
    (status) => `Logo upload failed: ${status}`,
  );
}

export function updateTeam(
  teamId: number,
  values: { name: string; description: string | null },
): Promise<Team> {
  return makeApiRequest(
    teamPath(teamId),
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    },
    (status) => `Save failed: ${status}`,
  );
}

export function leaveTeam(teamId: number): Promise<void> {
  return requestOk(
    "team/leave",
    {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId }),
    },
    (status) => `Failed to leave team: ${status}`,
  );
}

export function requestToJoinTeam(teamId: number): Promise<void> {
  return requestOk(
    "team/request-join",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId }),
    },
    (status) => `Failed to request to join: ${status}`,
  );
}

export function updateTeamJoinRequest(
  teamId: number,
  userId: number,
  joinRequestState: "APPROVED" | "REJECTED",
): Promise<void> {
  return requestOk(
    `${teamPath(teamId)}/join-requests/${userId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ joinRequestState }),
    },
    (status) => `Failed to update request: ${status}`,
  );
}

export function deleteTeam(teamId: number | string): Promise<void> {
  return requestOk(
    teamPath(teamId),
    { method: "DELETE" },
    (status) => `Failed to delete team: ${status}`,
  );
}

export function addTeamMember(teamId: number, userId: number): Promise<void> {
  return requestOk(
    `${teamPath(teamId)}/add-members`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    },
    (status) => `Failed to add member: ${status}`,
  );
}

export function removeTeamMember(teamId: number, userId: number): Promise<void> {
  return requestOk(
    `${teamPath(teamId)}/members/${userId}`,
    { method: "DELETE" },
    (status) => `Failed to remove member: ${status}`,
  );
}

export function makeTeamLeader(teamId: number, userId: number): Promise<void> {
  return requestOk(
    `${teamPath(teamId)}/make-leader`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    },
    (status) => `Failed to make leader: ${status}`,
  );
}
