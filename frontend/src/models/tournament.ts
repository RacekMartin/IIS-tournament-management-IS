export type TournamentState = "CREATED" | "IN_PROGRESS" | "ENDED" | "CANCELLED";
export type TournamentRequestState = "APPROVED" | "REJECTED" | "UNHANDLED";

export type TournamentInfoUpdate = {
  name: string;
  description: string;
  startAt: string;
  maxParticipants: number;
  teamSize?: number;
  autoApproveOn: boolean;
};

export type Tournament = {
  id: number;
  name: string;
  startAt: string; // the backend uses date stored as text not as ISO format
  state: TournamentState;
  isTeamTournament: boolean;
  maxParticipants: number;
  participantsCount: number;
};


export type TournamentCreator = {
  id: number;
  firstName: string;
  lastName: string;
};

export type IndividualTournamentParticipant = {
  participantId: number;
  id: number;
  fullName: string;
};

export type TeamTournamentParticipant = {
  participantId: number;
  teamId: number;
  name: string;
  logo: string | null;
  currentMemberCount: number;
  teamLeaderId: number;
  teamLeaderFullName: string;
};

export type TournamentParticipant =
  | IndividualTournamentParticipant
  | TeamTournamentParticipant;

export type TournamentMatch = {
  tournamentId: number;
  round: number;
  position: number;
  startAt: string | null;
  lengthMinutes: number | null;
  sideAPts: number | null;
  sideBPts: number | null;
  note: string | null;
  sideAId: number | null;
  sideBId: number | null;
};

type TournamentDetailBase = {
  id: number;
  name: string;
  description: string | null;
  startAt: string;
  maxParticipants: number;
  permissionRequestState: TournamentRequestState;
  state: TournamentState;
  autoApproveOn: boolean;
  creatorId: number;
  organizerId: number | null;
  creator: TournamentCreator;
  matches: TournamentMatch[];
};

export type TournamentDetail =
  | (TournamentDetailBase & {
      isTeamTournament: true;
      teamSize: number | null;
      participants: TeamTournamentParticipant[];
    })
  | (TournamentDetailBase & {
      isTeamTournament: false;
      participants: IndividualTournamentParticipant[];
    });
