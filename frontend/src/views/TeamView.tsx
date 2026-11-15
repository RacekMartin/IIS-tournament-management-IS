import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Crown, ImagePlus, LogOut, Pencil, Plus, Save, Trash2, Undo2, UserMinus, X } from "lucide-react";
import { Button, IconButton, LinkButton, Pill, ConfirmModal } from "../components/ui";
import "./views.css";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { apiErrorMessage } from "../lib/errors.js";
import { apiFetch } from "../lib/api.js";
import type { CurrentUser } from "../lib/auth.js";

const API_BASE = "http://localhost:8000/api/v1";
const API_ORIGIN = new URL(API_BASE).origin;

// Accepted logo upload types, matching the MIME allow-list on the backend.
// SVG is excluded because it can contain executable scripts.
const LOGO_ACCEPT = ".png,.jpg,.jpeg,.webp,.gif";

// The backend keeps uploaded files on disk and stores only the path in
// `team.logo` (e.g. "/uploads/teams/1.png" — named "<teamId>.<ext>"), serving it from /uploads.
function resolveLogo(logo: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) || logo.startsWith("data:")) {
    return logo;
  }
  return new URL(logo, `${API_ORIGIN}/`).toString();
}

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin: boolean;
  isDeleted?: boolean;
};

export type TeamMember = {
  userId: number;
  teamId: number;
  user: User;
};

type TeamJoinRequest = {
  userId: number;
  teamId: number;
  joinRequestState: "UNHANDLED";
  user: User;
};

export type Team = {
  id: number;
  name: string;
  description: string | null;
  logo: string | null;
  membersLimit: number;
  isDeleted: boolean;
  creatorId: number;
  leaderId: number;
  members: TeamMember[];
};

type MembershipState = "APPROVED" | "UNHANDLED" | "REJECTED" | null;

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function fullName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

function TeamLogo({ name, logo }: { name: string; logo: string | null }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    logo ? "loading" : "loaded",
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!logo || !img) return;

    if (img.complete) {
      setStatus(img.naturalWidth > 0 ? "loaded" : "error");
      return;
    }

    const handleLoad = () => setStatus("loaded");
    const handleError = () => setStatus("error");
    img.addEventListener("load", handleLoad);
    img.addEventListener("error", handleError);
    return () => {
      img.removeEventListener("load", handleLoad);
      img.removeEventListener("error", handleError);
    };
  }, [logo]);

  // No logo yet, or the image failed to load — fall back to the initials.
  if (!logo || status === "error")
    return (
      <span role="img" aria-label={`${name} logo`}>
        {initials(name)}
      </span>
    );

  return (
    <>
      <img
        ref={imgRef}
        src={resolveLogo(logo)}
        alt={`${name} logo`}
        style={status === "loaded" ? undefined : { display: "none" }}
      />
      {status !== "loaded" && (
        <span className="team__logo-spinner" role="status" aria-label="Loading team logo" />
      )}
    </>
  );
}

export default function TeamView() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { currentUser, refreshSignal } = useOutletContext<{
    currentUser: CurrentUser | null;
    refreshSignal: number;
  }>();
  const currentUserId = currentUser?.id;

  const [team, setTeam] = useState<Team | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [membershipState, setMembershipState] = useState<MembershipState>(null);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [membershipSubmitting, setMembershipSubmitting] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [joinRequests, setJoinRequests] = useState<TeamJoinRequest[]>([]);
  const [joinRequestsLoading, setJoinRequestsLoading] = useState(false);
  const [joinRequestsError, setJoinRequestsError] = useState<string | null>(null);

  // Edit mode for the team name, description, and logo.
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "", logoFile: null as File | null });
  const [editError, setEditError] = useState<string | null>(null);

  // Member picker modal.
  const [isMemberModalOpen, setMemberModalOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberError, setMemberError] = useState<string | null>(null);

  // Confirmation dialog for destructive actions.
  const [confirm, setConfirm] = useState<{ message: string; action: () => void } | null>(null);

  const currentTeamId = team?.id;
  const currentTeamLeaderId = team?.leaderId;
  const currentTeamCreatorId = team?.creatorId;

  useEffect(() => {
    if (!teamId) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const res = await apiFetch(`${API_BASE}/team/${teamId}`);
        if (!res.ok) {
          if (cancelled) return;
          setError(`Request failed: ${res.status}`);
          setLoading(false);
          return;
        }

        // Responses are wrapped in `{ data }` by the backend.
        const { data }: { data: Team } = await res.json();
        if (cancelled) return;

        // Single request: the team payload already contains its members.
        setTeam(data);
        setTeamMembers(data.members);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Network error");
        setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [teamId]); // Refetch the team data whenever the teamId changes

  useEffect(() => {
    let cancelled = false;

    async function loadMembership() {
      if (!teamId || currentUserId == null) {
        setMembershipState(null);
        setMembershipLoading(false);
        setMembershipError(null);
        return;
      }

      setMembershipLoading(true);
      setMembershipError(null);
      try {
        const res = await apiFetch(`${API_BASE}/team/${teamId}/membership`);
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(apiErrorMessage(body, `Failed to load membership: ${res.status}`));
        }
        const { data }: { data: { joinRequestState: MembershipState } } = await res.json();
        if (!cancelled) setMembershipState(data.joinRequestState);
      } catch (err) {
        if (!cancelled) {
          setMembershipError(err instanceof Error ? err.message : "Network error");
        }
      } finally {
        if (!cancelled) setMembershipLoading(false);
      }
    }

    loadMembership();
    return () => {
      cancelled = true;
    };
  }, [teamId, currentUserId]);

  useEffect(() => {
    let cancelled = false;

    async function loadJoinRequests() {
      if (
        currentTeamId == null ||
        currentUserId == null ||
        (currentTeamLeaderId !== currentUserId && currentTeamCreatorId !== currentUserId)
      ) {
        setJoinRequests([]);
        setJoinRequestsLoading(false);
        setJoinRequestsError(null);
        return;
      }

      setJoinRequestsLoading(true);
      setJoinRequestsError(null);
      try {
        const res = await apiFetch(`${API_BASE}/team/${currentTeamId}/join-requests`);
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(apiErrorMessage(body, `Failed to load join requests: ${res.status}`));
        }
        const { data }: { data: TeamJoinRequest[] } = await res.json();
        if (!cancelled) setJoinRequests(data);
      } catch (err) {
        if (!cancelled) {
          setJoinRequestsError(err instanceof Error ? err.message : "Network error");
        }
      } finally {
        if (!cancelled) setJoinRequestsLoading(false);
      }
    }

    loadJoinRequests();
    return () => {
      cancelled = true;
    };
  }, [currentTeamId, currentTeamLeaderId, currentTeamCreatorId, currentUserId, refreshSignal]);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const res = await apiFetch(`${API_BASE}/users`);
        if (!res.ok) {
          throw new Error(`Failed to load users: ${res.status}`);
        }

        // Responses are wrapped in `{ data }` by the backend.
        const { data }: { data: User[] } = await res.json();
        if (!cancelled) setAllUsers(data);
      } catch (err) {
        if (!cancelled) {
          setUsersError(err instanceof Error ? err.message : "Network error");
        }
      }
    }

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  const startEdit = () => {
    if (!team) return;
    setDraft({ name: team.name, description: team.description ?? "", logoFile: null });
    setEditError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEditError(null);
    setIsEditing(false);
  };

  const saveEdit = async () => {
    if (!team) return;
    const id = team.id;

    if (!draft.name.trim()) {
      setEditError("Team name is required.");
      return;
    }

    try {
      // Upload a new logo first so a failed upload doesn't leave a half-saved
      // edit (name/description still pending).
      if (draft.logoFile) {
        const formData = new FormData();
        formData.append("logo", draft.logoFile);
        const res = await apiFetch(`${API_BASE}/team/${id}/logo`, {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(apiErrorMessage(body, `Logo upload failed: ${res.status}`));
        }
        const { data: updated }: { data: Team } = await res.json();
        setTeam((t) => (t ? { ...t, ...updated } : updated));
      }

      // Update name/description when either changed.
      const description = draft.description.trim() || null;
      if (draft.name.trim() !== team.name || description !== team.description) {
        const res = await apiFetch(`${API_BASE}/team/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: draft.name, description }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(apiErrorMessage(body, `Save failed: ${res.status}`));
        }
        const { data: updated }: { data: Team } = await res.json();
        setTeam((t) => (t ? { ...t, ...updated } : updated));
      }
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Network error");
      return; // stay in edit mode so the user can retry
    }

    setEditError(null);
    setIsEditing(false);
  };

  const onLeave = async () => {
    if (!teamId) return;
    if (currentUser && team?.leaderId === currentUser.id) {
      setError("You cannot leave the team because you are the leader. Please assign a new leader or delete the team.");
      return;
    }
    try {
      // The server derives the acting user from the access token.
      const res = await apiFetch(`${API_BASE}/team/leave`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: Number(teamId) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Failed to leave team: ${res.status}`));
      }
      navigate("/tournaments", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    }
  };

  const onRequestToJoin = async () => {
    if (!team) return;
    setMembershipSubmitting(true);
    setMembershipError(null);
    try {
      const res = await apiFetch(`${API_BASE}/team/request-join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: team.id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Failed to request to join: ${res.status}`));
      }
      setMembershipState("UNHANDLED");
    } catch (err) {
      setMembershipError(err instanceof Error ? err.message : "Network error");
    } finally {
      setMembershipSubmitting(false);
    }
  };

  const onUpdateJoinRequest = async (
    userId: number,
    joinRequestState: "APPROVED" | "REJECTED",
  ) => {
    if (!team) return;
    setJoinRequestsError(null);
    try {
      const res = await apiFetch(`${API_BASE}/team/${team.id}/join-requests/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinRequestState }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(apiErrorMessage(body, `Failed to update request: ${res.status}`));
      }

      const approved = joinRequests.find((request) => request.userId === userId);
      setJoinRequests((requests) => requests.filter((request) => request.userId !== userId));
      if (approved && joinRequestState === "APPROVED") {
        setTeamMembers((members) =>
          members.some((member) => member.userId === userId)
            ? members
            : [...members, { userId, teamId: team.id, user: approved.user }],
        );
      }
    } catch (err) {
      setJoinRequestsError(err instanceof Error ? err.message : "Network error");
    }
  };

  const onDeleteTeam = async () => {
    if (!teamId) return;

    try {
      const res = await apiFetch(`${API_BASE}/team/${teamId}`, {
        method: "DELETE", 
      });
      if (!res.ok) {
        setError(`Failed to delete team: ${res.status}`);
        return;
      }

      navigate("/tournaments", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    }
  };
  const openMemberModal = () => {
    setMemberSearch("");
    setMemberError(null);
    setMemberModalOpen(true);
  };
  const closeMemberModal = () => setMemberModalOpen(false);

  const askConfirm = (message: string, action: () => void) => setConfirm({ message, action });
  const closeConfirm = () => setConfirm(null);
  const confirmOk = () => {
    confirm?.action();
    setConfirm(null);
  };

  const addMember = async (userId: number) => {
    if (!team) return;
    if (teamMembers.length >= team.membersLimit) return;
    if (teamMembers.some((m) => m.userId === userId)) return;

    const user = allUsers.find((u) => u.id === userId);
    if (!user) return;

    setMemberError(null);
    try {
      const res = await apiFetch(`${API_BASE}/team/${team.id}/add-members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setMemberError(apiErrorMessage(body, `Failed to add member: ${res.status}`));
        return;
      }

      // Guard against a duplicate entry if the request resolved late.
      setTeamMembers((prev) =>
        prev.some((m) => m.userId === userId)
          ? prev
          : [...prev, { userId, teamId: team.id, user }],
      );
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Network error");
    }
  };

  const removeMember = async (userId: number) => {
    if (!team) return;
    try {
      const res = await apiFetch(`${API_BASE}/team/${team.id}/members/${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setMemberError(apiErrorMessage(body, `Failed to remove member: ${res.status}`));
        return;
      }
      setTeamMembers((prev) => prev.filter((m) => m.userId !== userId));
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Network error");
    }
  };

  const onUserClick = (userId: number) => {
    navigate(`/profile/${userId}`);
  };
  const onMakeLeader = async (userId: number) => {
    if (!team) return;

    try {
      const res = await apiFetch(`${API_BASE}/team/${team.id}/make-leader`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(apiErrorMessage(body, `Failed to make leader: ${res.status}`));
        return;
      }

      // Update the team state to reflect the new leader
      setTeam((prev) => (prev ? { ...prev, leaderId: userId } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    }
  };

  // Confirmation wrappers for destructive/significant actions.
  const confirmSaveEdit = () => askConfirm("Save these changes to the team?", saveEdit);
  const confirmLeave = () => askConfirm("Are you sure you want to leave this team?", onLeave);
  const confirmDeleteTeam = () =>
    askConfirm("Are you sure you want to delete this team? This cannot be undone.", onDeleteTeam);
  const confirmRemoveMember = (userId: number, name: string) =>
    askConfirm(`Remove ${name} from this team?`, () => removeMember(userId));
  const confirmMakeLeader = (userId: number, name: string) =>
    askConfirm(`Make ${name} the team leader?`, () => onMakeLeader(userId));

  if (loading) return <p className="team">Loading…</p>;
  if (error) return <p className="view__empty team">{error}</p>;
  if (!team) return <p className="view__empty team">Team not found.</p>;

  const atLimit = teamMembers.length >= team.membersLimit;
  const isLeader = currentUser !== null && team.leaderId === currentUser.id;
  const isCreator = currentUser !== null && team.creatorId === currentUser.id;
  const canManageJoinRequests = isLeader || isCreator;
  const canEditTeam = isLeader || isCreator;
  const canDeleteTeam = isCreator || (currentUser !== null && currentUser.isAdmin);
  const isMember = currentUser !== null && (
    membershipState === "APPROVED" || teamMembers.some((m) => m.userId === currentUser.id)
  );

  const query = memberSearch.trim().toLowerCase();
  const filteredUsers = allUsers.filter(
    (u) =>
      !u.isDeleted &&
      (query
        ? fullName(u).toLowerCase().includes(query) ||
          u.email.toLowerCase().includes(query)
        : true),
  );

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
