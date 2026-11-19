export type MatchSide = {
  team: {
    id: number;
    name: string;
  } | null;
  user: {
    lastName: string;
  } | null;
} | null;

export type Match = {
  round: number;
  position: number;
  startAt: string | null;
  lengthMinutes: number | null;
  sideAPts: number | null;
  sideBPts: number | null;
  tournament: {
    id: number;
    name: string;
    isTeamTournament: boolean;
  };
  sideA: MatchSide;
  sideB: MatchSide;
};

export type UserMatches = {
  upcoming: Match[];
  results: Match[];
};