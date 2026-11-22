import { LogIn, LogOut } from "lucide-react";
import { Pill, Button, LinkButton } from "../ui.js";
import TeamLogo from "../team/TeamLogo.js";
import type { TournamentParticipant } from "../../models/tournament.js";
import type { MembershipState } from "../../models/team.js";

export default function ApprovedParticipantsList({
  participants,
  teamSizeLimit,
  currentUserId,
  teamMemberships,
  teamMembershipLoading,
  joiningTeamId,
  leavingTeamId,
  onRequestJoinTeam,
  onLeaveTeam,
  onTeamClick,
  onUserClick,
}: {
  participants: TournamentParticipant[];
  teamSizeLimit: number | null;
  currentUserId: number | undefined;
  teamMemberships: Record<number, MembershipState>;
  teamMembershipLoading: boolean;
  joiningTeamId: number | null;
  leavingTeamId: number | null;
  onRequestJoinTeam: (teamId: number) => void;
  onLeaveTeam: (teamId: number) => void;
  onTeamClick?: (teamId: number) => void;
  onUserClick?: (userId: number) => void;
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
        const membershipState = isTeam ? teamMemberships[participant.teamId] ?? null : null;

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
                {!teamMembershipLoading &&
                  (membershipState === "APPROVED" ? (
                    <Button
                      icon={LogOut}
                      onClick={() => onLeaveTeam(participant.teamId)}
                      size="sm"
                      className="tournament-participants__decline"
                      disabled={
                        leavingTeamId === participant.teamId ||
                        currentUserId === participant.teamLeaderId
                      }
                      title={
                        currentUserId === participant.teamLeaderId
                          ? "Team leaders cannot leave without transferring leadership"
                          : undefined
                      }
                    >
                      {leavingTeamId === participant.teamId ? "Leaving…" : "Leave"}
                    </Button>
                  ) : membershipState === "UNHANDLED" ? (
                    <Button size="sm" className="tournament-participants__approve" disabled>
                      Requested
                    </Button>
                  ) : (
                    <Button
                      icon={LogIn}
                      onClick={() => onRequestJoinTeam(participant.teamId)}
                      size="sm"
                      className="tournament-participants__approve"
                      disabled={
                        !currentUserId ||
                        joiningTeamId !== null ||
                        (teamSizeLimit !== null &&
                          participant.currentMemberCount >= teamSizeLimit)
                      }
                    >
                      {joiningTeamId === participant.teamId ? "Requesting…" : "Join"}
                    </Button>
                  ))}
              </div>
            }
            <Pill>Approved</Pill>
          </li>
        );
      })}
    </ul>
  );
}
