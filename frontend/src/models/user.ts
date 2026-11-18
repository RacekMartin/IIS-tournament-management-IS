export type CurrentUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin: boolean;
};

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin?: boolean;
  isDeleted?: boolean;
};

export type UserStat = {
  tournamentId: number;
  tournamentName: string;
  position: number | null;
};
