import { createPortal } from "react-dom";
import { Crown, ImagePlus, LogOut, Pencil, Plus, Save, Trash2, Undo2, UserMinus, X } from "lucide-react";
import { Button, IconButton, LinkButton, Pill, ConfirmModal } from "../components/ui.js";
import { useOutletContext, useParams } from "react-router-dom";
import TeamLogo from "../components/team/TeamLogo.js";
import type { CurrentUser } from "../models/user.js";
import { useTeamViewModel } from "../viewmodels/useTeamViewModel.js";
import "./pages.css";

// Accepted logo upload types, matching the MIME allow-list on the backend.
// SVG is excluded because it can contain executable scripts.
const LOGO_ACCEPT = ".png,.jpg,.jpeg,.webp,.gif";

function fullName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`.trim();
}


export default function TeamPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { currentUser, refreshSignal } = useOutletContext<{
    currentUser: CurrentUser | null;
    refreshSignal: number;
  }>();
  const vm = useTeamViewModel({ teamId, currentUser, refreshSignal });
  const {
    team,
    teamMembers,
    usersError,
    loading,
    error,
    membershipState,
    membershipLoading,
    membershipSubmitting,
    membershipError,
    joinRequests,
    joinRequestsLoading,
    joinRequestsError,
    isEditing,
    draft,
    setDraft,
    editError,
    isMemberModalOpen,
    memberSearch,
    setMemberSearch,
    memberError,
    confirm,
    atLimit,
    isLeader,
    canManageJoinRequests,
    canEditTeam,
    canDeleteTeam,
    isMember,
    filteredUsers,
    startEdit,
    cancelEdit,
    confirmSaveEdit,
    confirmLeave,
    confirmDeleteTeam,
    confirmMakeLeader,
    confirmRemoveMember,
    onRequestToJoin,
    onUpdateJoinRequest,
    openMemberModal,
    closeMemberModal,
    onUserClick,
    addMember,
    confirmOk,
    closeConfirm,
  } = vm;

  if (loading) return <p className="team">Loading…</p>;
  if (error) return <p className="view__empty team">{error}</p>;
  if (!team) return <p className="view__empty team">Team not found.</p>;

  return (
    <div className="view__body team">
      <div className="team__top">
        <div className="team__logo">
          <TeamLogo key={team.logo ?? "no-logo"} name={team.name} logo={team.logo} />
          {isEditing && (
            <label className="team__logo-overlay">
              <ImagePlus aria-hidden="true" />
              <span>{draft.logoFile ? "Change logo" : "Upload logo"}</span>
              {draft.logoFile && (
                <span className="team__logo-overlay-name">{draft.logoFile.name}</span>
              )}
              <input
                type="file"
                accept={LOGO_ACCEPT}
                hidden
                onChange={(e) =>
                  setDraft((d) => ({ ...d, logoFile: e.target.files?.[0] ?? null }))
                }
              />
            </label>
          )}
        </div>

        <div className="team__info">
          <div className="row-between">
            <div className="title-row">
              {isEditing ? (
                <>
                  <IconButton icon={Save} label="Save changes" size="sm" onClick={confirmSaveEdit} />
                  <IconButton icon={Undo2} label="Undo changes" size="sm" onClick={cancelEdit} />
                </>
              ) : (
                <>
                  <h1>{team.name}</h1>
                  {canEditTeam && (<IconButton icon={Pencil} label="Edit team" size="sm" onClick={startEdit}/>) }
                </>
              )}
            </div>
            <div className="actions">
              {currentUser && !isMember && membershipState === "UNHANDLED" && (
                <Pill>Requested</Pill>
              )}
              {currentUser && !isMember && (membershipState === null || membershipState === "REJECTED") && (
                <Button
                  onClick={onRequestToJoin}
                  disabled={membershipLoading || membershipSubmitting || atLimit}
                  title={atLimit ? "This team is full" : undefined}
                >
                  {membershipSubmitting ? "Requesting…" : "Request to join"}
                </Button>
              )}
              {isMember && !isLeader && (
                <Button icon={LogOut} onClick={confirmLeave}>
                  Leave
                </Button>
              )}
              {canDeleteTeam && <IconButton icon={Trash2} label="Delete team" onClick={confirmDeleteTeam}/>}
            </div>
          </div>

          {membershipError && <p className="team__edit-error">{membershipError}</p>}

          {isEditing ? (
            <div className="team__desc team__desc--edit">
              <input
                className="team__input"
                type="text"
                value={draft.name}
                placeholder="Team name"
                aria-label="Team name"
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
              <textarea
                className="team__input team__textarea"
                value={draft.description}
                placeholder="Description"
                aria-label="Description"
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              />
              {editError && <p className="team__edit-error">{editError}</p>}
            </div>
          ) : (
            <div className="team__desc">{team.description}</div>
          )}
        </div>
      </div>

      <section className="team__members">
        <div className="row-between">
          <h2>Team members</h2>
          <Button icon={Plus} size="sm" onClick={openMemberModal}
              disabled={!isLeader}
              title={
                !isLeader
                  ? "Only the team leader can add members"
                  : undefined
              }>Add</Button>
        </div>

        <ul className="list">
          {teamMembers.map((m) => (
            <li key={m.userId} className="member">
              <div className="member__name">
                <LinkButton onClick={() => onUserClick(m.userId)}>{fullName(m.user)}</LinkButton>
                {m.userId === team.leaderId && <Pill>Leader</Pill>}
              </div>

              {isLeader && m.userId !== team.leaderId &&  (<Button icon={Crown} size="sm" onClick={() => confirmMakeLeader(m.userId, fullName(m.user))}>
                Make leader
              </Button>)}
              {isLeader && m.userId !== team.leaderId && (
              <IconButton
                icon={Trash2}
                label={`Remove ${fullName(m.user)}`}
                size="sm"
                onClick={() => confirmRemoveMember(m.userId, fullName(m.user))}
              />)}
            </li>
          ))}
        </ul>
      </section>

      {canManageJoinRequests && (
        <section className="team__members">
          <div className="row-between">
            <h2>Join requests</h2>
            {joinRequests.length > 0 && <Pill>{joinRequests.length} pending</Pill>}
          </div>
          {joinRequestsLoading ? (
            <p className="modal__empty">Loading requests…</p>
          ) : joinRequestsError ? (
            <p className="team__edit-error">{joinRequestsError}</p>
          ) : joinRequests.length === 0 ? (
            <p className="modal__empty">No pending join requests.</p>
          ) : (
            <ul className="list">
              {joinRequests.map((request) => (
                <li key={request.userId} className="member">
                  <div className="member__name">
                    <LinkButton onClick={() => onUserClick(request.userId)}>
                      {fullName(request.user)}
                    </LinkButton>
                  </div>
                  <Button
                    size="sm"
                    disabled={atLimit}
                    title={atLimit ? "This team is full" : undefined}
                    onClick={() => onUpdateJoinRequest(request.userId, "APPROVED")}
                  >
                    Approve
                  </Button>
                  <IconButton
                    icon={Trash2}
                    label={`Reject request from ${fullName(request.user)}`}
                    size="sm"
                    onClick={() => onUpdateJoinRequest(request.userId, "REJECTED")}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isMemberModalOpen &&
        createPortal(
          <div className="modal-overlay" onClick={closeMemberModal}>
            <div
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-label="Add member"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal__head">
                <h2>Add member</h2>
                <IconButton icon={X} label="Close" size="sm" onClick={closeMemberModal} />
              </div>

              <input
                className="modal__search"
                type="search"
                value={memberSearch}
                placeholder="Search members"
                aria-label="Search members"
                onChange={(e) => setMemberSearch(e.target.value)}
              />

              {atLimit && (
                <p className="modal__limit">The team is full (limit {team.membersLimit}).</p>
              )}

              {memberError && <p className="modal__limit">{memberError}</p>}
              {usersError && <p className="modal__limit">{usersError}</p>}

              {filteredUsers.length === 0 ? (
                <p className="modal__empty">No users match your search.</p>
              ) : (
                <ul className="modal__list">
                  {filteredUsers.map((u) => {
                    const isMember = teamMembers.some((m) => m.userId === u.id);
                    return (
                      <li key={u.id} className="modal__item">
                        <span className="modal__name">{fullName(u)}</span>
                        {isMember ? (
                          <>
                            <span className="modal__added">Added</span>
                            { isLeader && u.id !== team.leaderId && (
                            <IconButton
                              icon={UserMinus}
                              label={`Remove ${fullName(u)}`}
                              size="sm"
                              onClick={() => confirmRemoveMember(u.id, fullName(u))}
                            />)}
                          </>
                        ) : (
                          <Button
                            size="sm"
                            icon={Plus}
                            onClick={() => addMember(u.id)}
                            disabled={atLimit}
                          >
                            Add
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>,
          document.body,
        )}

      <ConfirmModal
        open={confirm !== null}
        message={confirm?.message ?? ""}
        onConfirm={confirmOk}
        onClose={closeConfirm}
      />
    </div>
  );
}
