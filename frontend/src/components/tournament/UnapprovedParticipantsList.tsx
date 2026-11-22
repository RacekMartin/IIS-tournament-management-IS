import { Button, Pill, LinkButton } from "../ui.js";
import TeamLogo from "../team/TeamLogo.js";
import type {
  TournamentParticipant,
  TournamentRequestState,
} from "../../models/tournament.js";

export default function UnapprovedParticipantsList({
  participants,
  onUpdateJoinRequestStatus,
  onTeamClick,
  onUserClick,
}: {
  participants: TournamentParticipant[];
  onUpdateJoinRequestStatus: (
    participantId: number,
    state: TournamentRequestState,
  ) => Promise<void>;
  onTeamClick?: (teamId: number) => void;
  onUserClick?: (userId: number) => void;
}) {
  if (participants.length === 0) {
    return <p className="view__empty">No unapproved participants.</p>;
  }

  return (
    <ul className="tournament-participants">
      {participants.map((participant) => {
        const isTeam = "teamId" in participant;
        const participantId = participant.participantId;
        const name = isTeam ? participant.name : participant.fullName;

        return (
          <li
            className="tournament-participants__item"
            key={`${isTeam ? "team" : "user"}-${participantId}`}
          >
            {isTeam && (
              <button
                type="button"
                className="tournament-participants__logo"
                aria-label={onTeamClick ? `Open team ${participant.name}` : undefined}
                title={onTeamClick ? `Open team ${participant.name}` : undefined}
                onClick={onTeamClick ? () => onTeamClick(participant.teamId) : undefined}
              >
                <TeamLogo name={participant.name} logo={participant.logo} />
              </button>
            )}
            <div className="tournament-participants__info">
              {isTeam && onTeamClick ? (
                <LinkButton onClick={() => onTeamClick(participant.teamId)}>
                  {name}
                </LinkButton>
              ) : !isTeam && onUserClick ? (
                <LinkButton onClick={() => onUserClick(participant.id)}>
                  {name}
                </LinkButton>
              ) : (
                <span className="tournament-participants__name">{name}</span>
              )}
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
