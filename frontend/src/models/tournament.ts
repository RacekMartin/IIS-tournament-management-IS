export type TournamentState = "CREATED" | "IN_PROGRESS" | "ENDED" | "CANCELLED";

export type Tournament = {
  id: number;
  name: string;
  startAt: string; // the backend uses date stored as text not as ISO format
  state: TournamentState;
  isTeamTournament: boolean;
  maxParticipants: number;
  participantsCount: number;
};