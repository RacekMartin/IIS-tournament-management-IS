import { Button, Pill } from "../ui.js";
import TeamLogo from "../team/TeamLogo.js";
import type {
  TournamentParticipant,
  TournamentRequestState,
} from "../../models/tournament.js";

export default function UnapprovedParticipantsList({
  participants,
  onUpdateJoinRequestStatus,
}: {
  participants: TournamentParticipant[];
  onUpdateJoinRequestStatus: (
    participantId: number,
    state: TournamentRequestState,
  ) => Promise<void>;
}) {
  if (participants.length === 0) {
    return <p className="view__empty">No unapproved participants.</p>;
  }

  return (
    <ul className="tournament-participants">
      {participants.map((participant) => {
        const isTeam = "teamId" in participant;
        const participantId = isTeam ? participant.teamId : participant.id;
        const name = isTeam ? participant.name : participant.fullName;

        return (
          <li
            className="tournament-participants__item"
            key={`${isTeam ? "team" : "user"}-${participantId}`}
          >
            {isTeam && (
              <span className="tournament-participants__logo">
                <TeamLogo name={participant.name} logo={participant.logo} />
              </span>
            )}
            <div className="tournament-participants__info">
              <span className="tournament-participants__name">{name}</span>
              {isTeam ? (
                <>
                  <span className="tournament-participants__meta">
                    Team #{participant.teamId} · {participant.currentMemberCount} members
                  </span>
                  <span className="tournament-participants__meta">
                    Leader: {participant.teamLeaderFullName} (#{participant.teamLeaderId})
                  </span>
                </>
              ) : (
                <span className="tournament-participants__meta">
                  Participant #{participant.id}
                </span>
              )}
            </div>
            <div className="tournament-participants__actions">
              <Button
                onClick={() => onUpdateJoinRequestStatus(participantId, "APPROVED")}
                size="sm"
                className="tournament-participants__approve"
              >
                Approve
              </Button>
              <Button
                onClick={() => onUpdateJoinRequestStatus(participantId, "REJECTED")}
                size="sm"
                className="tournament-participants__decline"
              >
                Decline
              </Button>
            </div>
            <Pill>Pending approval</Pill>
          </li>
        );
      })}
    </ul>
  );
}
