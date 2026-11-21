import { CircleCheck, CircleDashed, CircleDot, CircleX, User, Users } from "lucide-react";
import { Button } from "../ui.js";
import type { Tournament, TournamentState } from "../../models/tournament.js";
import { useState } from "react";
import "./tournaments.css";

type TournamentRowProps = {
  tournament: Tournament;
  onOpen: () => void;
  // "Grant perm" button is shown only for the admin
  onGrantPermission?: () => void;
  // "Decline" button is shown only for the admin
  onDeclinePermission?: () => void;
};

// Each state of tournament is represented by different icons from lucide-react library
function StateIcon({ state }: { state: TournamentState }) {
  if (state === "IN_PROGRESS") {
    return (
      <span className="tournament-state tournament-state-progress" title="In progress">
        <CircleDot size={22} />
      </span>
    );
  }
  else if (state === "ENDED") {
    return (
      <span className="tournament-state tournament-state-ended" title="Ended">
        <CircleCheck size={22} />
      </span>
    );
  }
  else if (state === "CANCELLED") {
    return (
      <span className="tournament-state tournament-state-cancelled" title="Cancelled">
        <CircleX size={22} />
      </span>
    );
  }
  return (
    <span className="tournament-state tournament-state-waiting" title="Waiting to start">
      <CircleDashed size={22} />
    </span>
  );
}

// BE sends the date as ISO string, the page shows it as local time
function formatDate(isoText: string): string {
  return new Date(isoText).toLocaleDateString("cs-CZ");
}

// Each tournament state icon is acompanied by text
function statusText(tournament: Tournament): string {
  if (tournament.state === "CREATED") {
    return "starts: " + formatDate(tournament.startAt);
  }
  if (tournament.state === "IN_PROGRESS") {
    return "in progress";
  }
  if (tournament.state === "ENDED") {
    return "ended";
  }
  return "cancelled";
}

export default function TournamentRow({ tournament, onOpen, onGrantPermission, onDeclinePermission }: TournamentRowProps) {
  // Date.now() must not be called directly while rendering
  // useState with a function calls it only once
  const [now] = useState(() => Date.now());
  // A tournament that has already started can only be declined
  const hasStarted = new Date(tournament.startAt).getTime() <= now;

  return (
    <div className="tournament-row" onClick={onOpen}>
      <StateIcon state={tournament.state} />

      <span className="tournament-name">{tournament.name}</span>
      <span className="tournament-status">{statusText(tournament)}</span>

      <span className="tournament-count">
        {tournament.participantsCount}/{tournament.maxParticipants}
      </span>

      <span
        className="tournament-type"
        title={tournament.isTeamTournament ? "Team tournament" : "Single player tournament"}
      >
        {tournament.isTeamTournament ? <Users size={20} /> : <User size={20} />}
      </span>

      {(onGrantPermission || onDeclinePermission) && (
        // the click on the buttons must not open the detail of the tournament
        <span className="tournament-actions" onClick={(event) => event.stopPropagation()}>
          {onGrantPermission && (
            <Button
              size="sm"
              disabled={hasStarted}
              title={hasStarted ? "The start date has already passed" : undefined}
              onClick={onGrantPermission}>
              Grant perm
            </Button>
          )}
          {onDeclinePermission && (
            <Button size="sm" onClick={onDeclinePermission}>
              Decline
            </Button>
          )}
        </span>
      )}
    </div>
  );
}
