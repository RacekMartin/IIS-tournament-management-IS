import type { MembershipState, Team, TeamJoinRequest } from "../models/team.js";
import type { User } from "../models/user.js";
import { makeApiRequest, type ProtectedApiRequest, type ProtectedRequestOk } from "./apiClient.js";

const teamPath = (teamId: number | string) => `team/${encodeURIComponent(String(teamId))}`;

export function getTeam(teamId: number | string): Promise<Team> {
  return makeApiRequest(teamPath(teamId));
}

export function getTeamMembership(
  teamId: number | string,
  request: ProtectedApiRequest,
): Promise<{ joinRequestState: MembershipState }> {
  return request<{ joinRequestState: MembershipState }>(`${teamPath(teamId)}/membership`, {});
}

export function getTeamJoinRequests(teamId: number, request: ProtectedApiRequest): Promise<TeamJoinRequest[]> {
  return request<TeamJoinRequest[]>(`${teamPath(teamId)}/join-requests`, {});
}

export function getUsers(): Promise<User[]> {
  return makeApiRequest("users");
}

export function uploadTeamLogo(teamId: number, file: File, request: ProtectedApiRequest): Promise<Team> {
  const formData = new FormData();
  formData.append("logo", file);
  return request<Team>(`${teamPath(teamId)}/logo`, { method: "POST", body: formData });
}

export function updateTeam(
  teamId: number,
  values: { name: string; description: string | null },
  request: ProtectedApiRequest,
): Promise<Team> {
  return request<Team>(teamPath(teamId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
}

export function leaveTeam(teamId: number, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk("team/leave", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ teamId }),
  });
}

export function requestToJoinTeam(teamId: number, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk("team/request-join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ teamId }),
  });
}

export function updateTeamJoinRequest(
  teamId: number,
  userId: number,
  joinRequestState: "APPROVED" | "REJECTED",
  requestOk: ProtectedRequestOk,
): Promise<void> {
  return requestOk(`${teamPath(teamId)}/join-requests/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ joinRequestState }),
  });
}

export function deleteTeam(teamId: number | string, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk(teamPath(teamId), { method: "DELETE" });
}

export function addTeamMember(teamId: number, userId: number, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk(`${teamPath(teamId)}/add-members`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
}

export function removeTeamMember(teamId: number, userId: number, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk(`${teamPath(teamId)}/members/${userId}`, { method: "DELETE" });
}

export function makeTeamLeader(teamId: number, userId: number, requestOk: ProtectedRequestOk): Promise<void> {
  return requestOk(`${teamPath(teamId)}/make-leader`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
}
