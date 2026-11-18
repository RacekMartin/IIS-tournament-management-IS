import type { User } from "./user.js";

export type TeamMember = {
  userId: number;
  teamId: number;
  user: User;
};

export type TeamJoinRequest = {
  userId: number;
  teamId: number;
  joinRequestState: "UNHANDLED";
  user: User;
};

export type Team = {
  id: number;
  name: string;
  description: string | null;
  logo: string | null;
  membersLimit: number;
  isDeleted: boolean;
  creatorId: number;
  leaderId: number;
  members: TeamMember[];
};

export type MembershipState = "APPROVED" | "UNHANDLED" | "REJECTED" | null;
