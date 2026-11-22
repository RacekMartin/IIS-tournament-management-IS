import { ArrowLeft, CalendarDays, Check, GitFork, LogIn, Pencil, Play, UserPlus, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../layout/PageHeader.js";
import ApprovedParticipantsList from "../components/tournament/ApprovedParticipantsList.js";
import AssignOrganizerForm from "../components/tournament/AssignOrganizerForm.js";
import EditTournamentForm from "../components/tournament/EditTournamentForm.js";
import TournamentBracket from "../components/tournament/TournamentBracket.js";
import UnapprovedParticipantsList from "../components/tournament/UnapprovedParticipantsList.js";
import { Button } from "../components/ui.js";
import { useTournamentDetailViewModel } from "../viewmodels/useTournamentDetailViewModel.js";
import { useState } from "react";
import CreateTeamForm from "../components/team/CreateTeamForm.js";
import type {
  TournamentRequestState,
  TournamentState,
} from "../models/tournament.js";
import "./TournamentDetailPage.css";

function formatStatus(status: TournamentState | TournamentRequestState): string {
  if (status === "CREATED") {
    return "registration opened";
  }

  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function TournamentDetailPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const navigate = useNavigate();
  const {
    currentUser,
    tournament,
    isEditPopupVisible,
    setIsEditPopupVisible,
    isAssignOrganizerPopupVisible,
    handleOpenAssignOrganizer,
    handleCloseAssignOrganizer,
    organizerSearch,
    organizerSearchResults,
    selectedOrganizer,
    organizerSearchLoading,
    organizerSubmitting,
    organizerError,
    handleOrganizerSearchChange,
    handleSelectOrganizer,
    loading,
    error,
    canViewUnapprovedParticipants: hasOrganizerRights,
    unapprovedParticipants,
    unapprovedParticipantsLoading,
    unapprovedParticipantsError,
    handleUpdateJoinRequestStatus,
    handleTournamentJoinClickUser,
    tournamentJoinSubmitting,
    tournamentJoinError,
    tournamentJoinSubmitted,
    handleTournamentStateUpdate,
    tournamentStateSubmitting,
    tournamentStateError,
    handleSaveNewTournamentInfo,
    handlePromoteUserToOrganizer,
    bracketGenerationSubmitting,
    bracketGenerationError,
    handleGenerateTournamentBracket,
    matchScoreSubmitting,
    matchScoreError,
    handleUpdateMatchScore,
    teamMemberships,
    teamMembershipLoading,
    teamMembershipError,
    joiningTeamId,
    teamJoinError,
    leavingTeamId,
    teamLeaveError,
    handleRequestJoinTeam,
    handleLeaveTournamentTeam,
  } = useTournamentDetailViewModel(tournamentId);

  const [isCreateTeamOpen, setIsCreateTeamOpen] = useState<boolean>(false);

  return (
    <>
      <PageHeader
        title={
          <span className="tournament-detail__title">
            <span>{tournament?.name ?? "Tournament details"}</span>
            {tournament && (
              <span className="pill tournament-detail__status">
                {formatStatus(tournament.state)}
              </span>
            )}
          </span>
        }
        description="Tournament information and participants."
      />

      <div className="view__body tournament-detail">
        <Link className="tournament-detail__back" to="/tournaments">
          <ArrowLeft size={16} aria-hidden="true" />
          All tournaments
        </Link>

        {loading ? (
          <p className="view__empty" role="status">Loading tournament…</p>
        ) : error ? (
          <p className="view__empty" role="alert">{error}</p>
        ) : !tournament ? (
          <p className="view__empty">Tournament not found.</p>
        ) : (
          <>
            <div className="tournament-detail__actions" aria-label="Tournament actions">
              <Button
                icon={LogIn}
                className="tournament-detail__join"
                disabled={
                  !currentUser ||
                  tournamentJoinSubmitting ||
                  (tournament.isTeamTournament === false &&
                    (tournamentJoinSubmitted ||
                      tournament.participants.some(
                        (participant) =>
                          "id" in participant && participant.id === currentUser.id,
                      ))) ||
                  tournament.maxParticipants === tournament.participants.length
                }
                title={!currentUser ? "Sign in to join this tournament" : undefined}
                onClick={() => {
                  if (tournament.isTeamTournament === false) {
                    void handleTournamentJoinClickUser(currentUser?.id);
                  } else {
                    setIsCreateTeamOpen(true);
                  }
                }}
              >
                {tournament.isTeamTournament === false && tournamentJoinSubmitting
                  ? "Joining…"
                  : tournament.isTeamTournament === false &&
                    (tournamentJoinSubmitted ||
                      tournament.participants.some(
                        (participant) =>
                          "id" in participant && participant.id === currentUser?.id,
                      ))
                    ? "Joined"
                    : "Join tournament"}
              </Button>
              {hasOrganizerRights && (
                <Button
                  icon={Pencil}
                  aria-expanded={isEditPopupVisible}
                  onClick={() => setIsEditPopupVisible(true)}
                >
                  Edit tournament
                </Button>
              )}
              {(currentUser?.isAdmin || currentUser?.id === tournament.creatorId) && (
                <Button
                  icon={UserPlus}
                  aria-expanded={isAssignOrganizerPopupVisible}
                  onClick={handleOpenAssignOrganizer}
                >
                  Assign organizer
                </Button>
              )}
              {hasOrganizerRights && (
                <>
                  <Button
                    icon={Play}
                    className="tournament-detail__start"
                    disabled={
                      tournamentStateSubmitting ||
                      tournament.state !== "CREATED"
                    }
                    onClick={() => void handleTournamentStateUpdate("IN_PROGRESS")}
                  >
                    {tournamentStateSubmitting ? "Updating…" : "Start tournament"}
                  </Button>
                  <Button
                    icon={X}
                    className="tournament-detail__cancel"
                    disabled={
                      tournamentStateSubmitting ||
                      tournament.state === "CANCELLED" ||
                      tournament.state === "ENDED"
                    }
                    onClick={() => void handleTournamentStateUpdate("CANCELLED")}
                  >
                    Cancel tournament
                  </Button>
                  <Button
                    icon={Check}
                    className="tournament-detail__end"
                    disabled={
                      tournamentStateSubmitting ||
                      tournament.state !== "IN_PROGRESS"
                    }
                    onClick={() => void handleTournamentStateUpdate("ENDED")}
                  >
                    End tournament
                  </Button>
                  {
                    tournament.state === "CREATED" && <Button
                      icon={GitFork}
                      className="tournament-detail__bracket"
                      disabled={bracketGenerationSubmitting}
                      onClick={() => void handleGenerateTournamentBracket()}
                    >
                      {bracketGenerationSubmitting ? "Generating…" : "Generate bracket"}
                    </Button>
                  }
                </>
              )}
            </div>
            {tournamentJoinError && (
              <p className="tournament-detail__join-error" role="alert">
                {tournamentJoinError}
              </p>
            )}
            {tournamentStateError && (
              <p className="tournament-detail__join-error" role="alert">
                {tournamentStateError}
              </p>
            )}
            {bracketGenerationError && (
              <p className="tournament-detail__join-error" role="alert">
                {bracketGenerationError}
              </p>
            )}
            {teamMembershipError && (
              <p className="tournament-detail__join-error" role="alert">
                {teamMembershipError}
              </p>
            )}
            {teamJoinError && (
              <p className="tournament-detail__join-error" role="alert">
                {teamJoinError}
              </p>
            )}
            {teamLeaveError && (
              <p className="tournament-detail__join-error" role="alert">
                {teamLeaveError}
              </p>
            )}

            <section className="tournament-detail__summary" aria-label="Tournament overview">
              <div className="tournament-detail__intro">
                <h2 className="tournament-detail__section-title">Tournament Description</h2>
                <p className="tournament-detail__description">
                  {tournament.description || "No description provided."}
                </p>
              </div>

              <div className="tournament-detail__date">
                <CalendarDays size={30} aria-hidden="true" />
                <div>
                  <span className="tournament-detail__label">Starts</span>
                  <time dateTime={tournament.startAt}>
                    {new Date(tournament.startAt).toLocaleString()}
                  </time>
                </div>
              </div>
            </section>

            <section className="tournament-panel" aria-labelledby="tournament-info-title">
              <header className="tournament-panel__header">
                <h2 id="tournament-info-title">Tournament information</h2>
              </header>

              <dl className="tournament-info">
                <div>
                  <dt>Format</dt>
                  <dd>{tournament.isTeamTournament ? "Team tournament" : "Individual tournament"}</dd>
                </div>
                <div>
                  <dt>Tournament status</dt>
                  <dd>{formatStatus(tournament.state)}</dd>
                </div>
                <div>
                  <dt>Approval status</dt>
                  <dd>{formatStatus(tournament.permissionRequestState)}</dd>
                </div>
                <div>
                  <dt>Maximum participants</dt>
                  <dd>{tournament.maxParticipants}</dd>
                </div>
                {tournament.isTeamTournament && (
                  <div>
                    <dt>Maximum team size</dt>
                    <dd>{tournament.teamSize ?? "Not set"}</dd>
                  </div>
                )}
                <div>
                  <dt>Automatic approval</dt>
                  <dd>{tournament.autoApproveOn ? "On" : "Off"}</dd>
                </div>
                <div>
                  <dt>Created by</dt>
                  <dd>
                    {tournament.creator.firstName} {tournament.creator.lastName}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="tournament-panel" aria-labelledby="tournament-bracket-title">
              <header className="tournament-panel__header">
                <h2 id="tournament-bracket-title">Tournament bracket</h2>
              </header>
              {matchScoreError && (
                <p className="tournament-detail__join-error" role="alert">
                  {matchScoreError}
                </p>
              )}
              <TournamentBracket
                tournament={tournament}
                canUpdateScores={hasOrganizerRights}
                matchScoreSubmitting={matchScoreSubmitting}
                onUpdateScore={handleUpdateMatchScore}
              />
            </section>

            <section className="tournament-panel" aria-labelledby="participants-title">
              <header className="tournament-panel__header">
                <div>
                  <h2 id="participants-title">Participants</h2>
                  <p>{tournament.participants.length} approved</p>
                </div>
              </header>

              <ApprovedParticipantsList
                participants={tournament.participants}
                teamSizeLimit={tournament.isTeamTournament ? tournament.teamSize : null}
                currentUserId={currentUser?.id}
                teamMemberships={teamMemberships}
                teamMembershipLoading={teamMembershipLoading}
                joiningTeamId={joiningTeamId}
                leavingTeamId={leavingTeamId}
                onRequestJoinTeam={(teamId) => void handleRequestJoinTeam(teamId)}
                onLeaveTeam={(teamId) => void handleLeaveTournamentTeam(teamId)}
                onTeamClick={(teamId) => navigate("/team/" + teamId)}
                onUserClick={(userId) => navigate("/profile/" + userId)}
              />

              {hasOrganizerRights && (
                <div className="tournament-participants__section">
                  <h3 className="tournament-participants__section-title">
                    Unapproved participants
                    {!unapprovedParticipantsLoading && ` (${unapprovedParticipants.length})`}
                  </h3>
                  {unapprovedParticipantsLoading ? (
                    <p className="view__empty" role="status">Loading unapproved participants…</p>
                  ) : unapprovedParticipantsError ? (
                    <p className="view__empty" role="alert">{unapprovedParticipantsError}</p>
                  ) : (
                    <UnapprovedParticipantsList
                      participants={unapprovedParticipants}
                      onUpdateJoinRequestStatus={handleUpdateJoinRequestStatus}
                      onTeamClick={(teamId) => navigate("/team/" + teamId)}
                      onUserClick={(userId) => navigate("/profile/" + userId)}
                    />
                  )}
                </div>
              )}
            </section>

            {isCreateTeamOpen && tournament.isTeamTournament && tournament.teamSize !== null && (
              <CreateTeamForm
                tournamentId={tournament.id}
                teamSize={tournament.teamSize}
                onClose={() => setIsCreateTeamOpen(false)}
              />
            )}
            
          </>
        )}
      </div>
      {hasOrganizerRights && tournament && isEditPopupVisible && (
        <EditTournamentForm
          tournament={tournament}
          onClose={() => setIsEditPopupVisible(false)}
          onSave={handleSaveNewTournamentInfo}
        />
      )}
      {currentUser &&
        tournament &&
        (currentUser.isAdmin || currentUser.id === tournament.creatorId) &&
        isAssignOrganizerPopupVisible && (
          <AssignOrganizerForm
            onClose={handleCloseAssignOrganizer}
            search={organizerSearch}
            searchResults={organizerSearchResults}
            selectedOrganizer={selectedOrganizer}
            searchLoading={organizerSearchLoading}
            submitting={organizerSubmitting}
            error={organizerError}
            onSearchChange={handleOrganizerSearchChange}
            onSelectOrganizer={handleSelectOrganizer}
            onAssign={handlePromoteUserToOrganizer}
          />
        )}
    </>
  );
}
