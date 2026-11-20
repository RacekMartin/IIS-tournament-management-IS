import { Pill } from "../ui.js";
import TeamLogo from "../team/TeamLogo.js";
import type { TournamentParticipant } from "../../models/tournament.js";

export default function UnapprovedParticipantsList({
  participants,
}: {
  participants: TournamentParticipant[];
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
            <Pill>Pending approval</Pill>
          </li>
        );
      })}
    </ul>
  );
}
