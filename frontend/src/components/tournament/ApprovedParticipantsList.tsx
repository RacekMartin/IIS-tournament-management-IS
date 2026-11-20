import { Pill, Button } from "../ui.js";
import TeamLogo from "../team/TeamLogo.js";
import type { TournamentParticipant } from "../../models/tournament.js";

export default function ApprovedParticipantsList({
  participants,
  teamSizeLimit,
}: {
  participants: TournamentParticipant[];
  teamSizeLimit: number | null;
}) {
  if (participants.length === 0) {
    return <p className="view__empty">No approved participants yet.</p>;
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
                    Team #{participant.teamId}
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
            {
              isTeam &&
              <div className="tournament-participants__actions">
                <span className="tournament-participants__member-count">
                  {participant.currentMemberCount}
                  {teamSizeLimit !== null ? ` / ${teamSizeLimit}` : ""} members
                </span>
                <Button
                  onClick={() => { }}
                  size="sm"
                  className="tournament-participants__approve"
                  disabled={teamSizeLimit === participant.currentMemberCount}
                >
                  Join
                </Button>
              </div>
            }
            <Pill>Approved</Pill>
          </li>
        );
      })}
    </ul>
  );
}
