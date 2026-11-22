import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.js";
import type { CurrentUser, User } from "../models/user.js";
import type { MembershipState, Team, TeamJoinRequest, TeamMember } from "../models/team.js";
import {
  addTeamMember,
  deleteTeam,
  getTeam,
  getTeamJoinRequests,
  getTeamMembership,
  getUsers,
  leaveTeam,
  makeTeamLeader,
  removeTeamMember,
  requestToJoinTeam,
  updateTeam,
  updateTeamJoinRequest,
  uploadTeamLogo,
} from "../services/teamApi.js";

type Confirmation = { message: string; action: () => void } | null;

const fullName = (user: User) => `${user.firstName} ${user.lastName}`.trim();

type Options = {
  teamId: string | undefined;
  currentUser: CurrentUser | null;
  refreshSignal: number;
};

export function useTeamViewModel({ teamId, currentUser, refreshSignal }: Options) {
  const navigate = useNavigate();
  const { makeProtectedApiRequest, makeProtectedRequestOk } = useAuth();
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
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "", logoFile: null as File | null });
  const [editError, setEditError] = useState<string | null>(null);
  const [isMemberModalOpen, setMemberModalOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberError, setMemberError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirmation>(null);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const loadedTeam = await getTeam(teamId!);
        if (cancelled) return;
        setTeam(loadedTeam);
        setTeamMembers(loadedTeam.members);
        setLoading(false);
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Network error");
        setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [teamId]);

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
        const result = await getTeamMembership(teamId, makeProtectedApiRequest);
        if (!cancelled) setMembershipState(result.joinRequestState);
      } catch (cause) {
        if (!cancelled) {
          setMembershipError(cause instanceof Error ? cause.message : "Network error");
        }
      } finally {
        if (!cancelled) setMembershipLoading(false);
      }
    }

    void loadMembership();
    return () => {
      cancelled = true;
    };
  }, [teamId, currentUserId, makeProtectedApiRequest]);

  const currentTeamId = team?.id;
  const currentTeamLeaderId = team?.leaderId;
  const currentTeamCreatorId = team?.creatorId;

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
        const requests = await getTeamJoinRequests(currentTeamId, makeProtectedApiRequest);
        if (!cancelled) setJoinRequests(requests);
      } catch (cause) {
        if (!cancelled) {
          setJoinRequestsError(cause instanceof Error ? cause.message : "Network error");
        }
      } finally {
        if (!cancelled) setJoinRequestsLoading(false);
      }
    }

    void loadJoinRequests();
    return () => {
      cancelled = true;
    };
  }, [currentTeamId, currentTeamLeaderId, currentTeamCreatorId, currentUserId, refreshSignal, makeProtectedApiRequest]);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const users = await getUsers();
        if (!cancelled) setAllUsers(users);
      } catch (cause) {
        if (!cancelled) setUsersError(cause instanceof Error ? cause.message : "Network error");
      }
    }

    void loadUsers();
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
      if (draft.logoFile) {
        const updated = await uploadTeamLogo(id, draft.logoFile, makeProtectedApiRequest);
        setTeam((existing) => (existing ? { ...existing, ...updated } : updated));
      }

      const description = draft.description.trim() || null;
      if (draft.name.trim() !== team.name || description !== team.description) {
        const updated = await updateTeam(id, { name: draft.name, description }, makeProtectedApiRequest);
        setTeam((existing) => (existing ? { ...existing, ...updated } : updated));
      }
    } catch (cause) {
      setEditError(cause instanceof Error ? cause.message : "Network error");
      return;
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
      await leaveTeam(Number(teamId), makeProtectedRequestOk);
      navigate("/tournaments", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const onRequestToJoin = async () => {
    if (!team) return;
    setMembershipSubmitting(true);
    setMembershipError(null);
    try {
      await requestToJoinTeam(team.id, makeProtectedRequestOk);
      setMembershipState("UNHANDLED");
    } catch (cause) {
      setMembershipError(cause instanceof Error ? cause.message : "Network error");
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
      await updateTeamJoinRequest(team.id, userId, joinRequestState, makeProtectedRequestOk);
      const approved = joinRequests.find((request) => request.userId === userId);
      setJoinRequests((requests) => requests.filter((request) => request.userId !== userId));
      if (approved && joinRequestState === "APPROVED") {
        setTeamMembers((members) =>
          members.some((member) => member.userId === userId)
            ? members
            : [...members, { userId, teamId: team.id, user: approved.user }],
        );
      }
    } catch (cause) {
      setJoinRequestsError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const onDeleteTeam = async () => {
    if (!teamId) return;
    try {
      await deleteTeam(teamId, makeProtectedRequestOk);
      navigate("/tournaments", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const openMemberModal = () => {
    setMemberSearch("");
    setMemberError(null);
    setMemberModalOpen(true);
  };

  const addMember = async (userId: number) => {
    if (!team) return;
    if (teamMembers.length >= team.membersLimit) return;
    if (teamMembers.some((member) => member.userId === userId)) return;
    const user = allUsers.find((candidate) => candidate.id === userId);
    if (!user) return;

    setMemberError(null);
    try {
      await addTeamMember(team.id, userId, makeProtectedRequestOk);
      setTeamMembers((previous) =>
        previous.some((member) => member.userId === userId)
          ? previous
          : [...previous, { userId, teamId: team.id, user }],
      );
    } catch (cause) {
      setMemberError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const removeMember = async (userId: number) => {
    if (!team) return;
    try {
      await removeTeamMember(team.id, userId, makeProtectedRequestOk);
      setTeamMembers((previous) => previous.filter((member) => member.userId !== userId));
    } catch (cause) {
      setMemberError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const onMakeLeader = async (userId: number) => {
    if (!team) return;
    try {
      await makeTeamLeader(team.id, userId, makeProtectedRequestOk);
      setTeam((previous) => (previous ? { ...previous, leaderId: userId } : previous));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error");
    }
  };

  const askConfirm = (message: string, action: () => void) => setConfirm({ message, action });
  const closeConfirm = () => setConfirm(null);
  const confirmOk = () => {
    confirm?.action();
    setConfirm(null);
  };

  const atLimit = team !== null && teamMembers.length >= team.membersLimit;
  const isLeader = currentUser !== null && team?.leaderId === currentUser.id;
  const isCreator = currentUser !== null && team?.creatorId === currentUser.id;
  const canManageJoinRequests = isLeader || isCreator;
  const canEditTeam = isLeader || isCreator;
  const canDeleteTeam = isCreator || (currentUser !== null && currentUser.isAdmin);
  const isMember = currentUser !== null && (
    membershipState === "APPROVED" || teamMembers.some((member) => member.userId === currentUser.id)
  );
  const query = memberSearch.trim().toLowerCase();
  const filteredUsers = allUsers.filter(
    (user) =>
      !user.isDeleted &&
      (query
        ? fullName(user).toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
        : true),
  );

  return {
    team,
    teamMembers,
    allUsers,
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
    saveEdit,
    onLeave,
    onRequestToJoin,
    onUpdateJoinRequest,
    onDeleteTeam,
    openMemberModal,
    closeMemberModal: () => setMemberModalOpen(false),
    addMember,
    removeMember,
    onUserClick: (userId: number) => navigate(`/profile/${userId}`),
    onMakeLeader,
    confirmSaveEdit: () => askConfirm("Save these changes to the team?", saveEdit),
    confirmLeave: () => askConfirm("Are you sure you want to leave this team?", onLeave),
    confirmDeleteTeam: () =>
      askConfirm("Are you sure you want to delete this team? This cannot be undone.", onDeleteTeam),
    confirmRemoveMember: (userId: number, name: string) =>
      askConfirm(`Remove ${name} from this team?`, () => removeMember(userId)),
    confirmMakeLeader: (userId: number, name: string) =>
      askConfirm(`Make ${name} the team leader?`, () => onMakeLeader(userId)),
    confirmOk,
    closeConfirm,
  };
}
