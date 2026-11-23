import { useEffect, useState } from "react";
import type { MembershipState } from "../models/team.js";
import type {
    TournamentDetail,
    TournamentInfoUpdate,
    TournamentParticipant,
    TournamentRequestState,
} from "../models/tournament.js";
import type { User } from "../models/user.js";
import { useAuth } from "../contexts/AuthContext.js";
import { getTournamentDetail } from "../services/tournamentApi.js";
import { listUsers } from "../services/userApi.js";

export function useTournamentDetailViewModel(tournamentId: string | undefined) {
    const [isEditPopupVisible, setIsEditPopupVisible] = useState(false);
    const [isAssignOrganizerPopupVisible, setIsAssignOrganizerPopupVisible] = useState(false);
    const [organizerSearch, setOrganizerSearch] = useState("");
    const [organizerSearchResults, setOrganizerSearchResults] = useState<User[]>([]);
    const [selectedOrganizer, setSelectedOrganizer] = useState<User | null>(null);
    const [organizerSearchLoading, setOrganizerSearchLoading] = useState(false);
    const [organizerSubmitting, setOrganizerSubmitting] = useState(false);
    const [organizerError, setOrganizerError] = useState<string | null>(null);
    const [tournament, setTournament] = useState<TournamentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tournamentJoinSubmitting, setTournamentJoinSubmitting] = useState(false);
    const [tournamentJoinError, setTournamentJoinError] = useState<string | null>(null);
    const [tournamentJoinSubmitted, setTournamentJoinSubmitted] = useState(false);
    const [tournamentStateSubmitting, setTournamentStateSubmitting] = useState(false);
    const [tournamentStateError, setTournamentStateError] = useState<string | null>(null);
    const [bracketGenerationSubmitting, setBracketGenerationSubmitting] = useState(false);
    const [bracketGenerationError, setBracketGenerationError] = useState<string | null>(null);
    const [matchScoreSubmitting, setMatchScoreSubmitting] = useState<string | null>(null);
    const [matchScoreError, setMatchScoreError] = useState<string | null>(null);
    const [teamMembershipState, setTeamMembershipState] = useState<{
        key: string;
        memberships: Record<number, MembershipState>;
        loading: boolean;
        error: string | null;
    } | null>(null);
    const [joiningTeamId, setJoiningTeamId] = useState<number | null>(null);
    const [teamJoinError, setTeamJoinError] = useState<string | null>(null);
    const [leavingTeamId, setLeavingTeamId] = useState<number | null>(null);
    const [teamLeaveError, setTeamLeaveError] = useState<string | null>(null);
    const [unapprovedState, setUnapprovedState] = useState<{
        tournamentId: number;
        participants: TournamentParticipant[];
        loading: boolean;
        error: string | null;
    } | null>(null);
    const { currentUser, makeProtectedApiRequest } = useAuth();
    const teamIdsKey = tournament?.isTeamTournament
        ? tournament.participants.map((participant) => participant.teamId).join(",")
        : "";
    const teamMembershipKey =
        currentUser && tournament?.isTeamTournament
            ? `${tournament.id}:${currentUser.id}:${teamIdsKey}`
            : null;

    useEffect(() => {
        const trimmedSearch = organizerSearch.trim();
        if (!trimmedSearch) return;

        const [firstTerm, ...searchTerms] = trimmedSearch.toLowerCase().split(/\s+/);
        if (!firstTerm) return;

        let cancelled = false;
        const timeoutId = window.setTimeout(() => {
            void listUsers(firstTerm, "")
                .then((results) => {
                    if (cancelled) return;
                    const terms = [firstTerm, ...searchTerms];
                    setOrganizerSearchResults(
                        results
                            .filter((user) => {
                                const fullName = `${user.firstName} ${user.lastName}`.trim().toLowerCase();
                                return terms.every((term) => fullName.includes(term));
                            })
                            .slice(0, 10),
                    );
                })
                .catch((cause: unknown) => {
                    if (!cancelled) {
                        setOrganizerSearchResults([]);
                        setOrganizerError(
                            cause instanceof Error ? cause.message : "Unable to search users.",
                        );
                    }
                })
                .finally(() => {
                    if (!cancelled) setOrganizerSearchLoading(false);
                });
        }, 250);

        return () => {
            cancelled = true;
            window.clearTimeout(timeoutId);
        };
    }, [organizerSearch]);

    const handleOrganizerSearchChange = (search: string) => {
        setOrganizerSearch(search);
        setOrganizerSearchResults([]);
        setSelectedOrganizer(null);
        setOrganizerError(null);
        setOrganizerSearchLoading(Boolean(search.trim()));
    };

    const handleSelectOrganizer = (userId: number) => {
        const user = organizerSearchResults.find((result) => result.id === userId);
        if (user) setSelectedOrganizer(user);
    };

    const handleOpenAssignOrganizer = () => {
        handleOrganizerSearchChange("");
        setIsAssignOrganizerPopupVisible(true);
    };

    const handleCloseAssignOrganizer = () => {
        setIsAssignOrganizerPopupVisible(false);
        handleOrganizerSearchChange("");
    };

    // tournament join request
    const handleUpdateJoinRequestStatus = async (
        participantId: number,
        state: TournamentRequestState,
    ) => {
        if (!tournament) {
            return;
        }

        await makeProtectedApiRequest(`tournament/${tournament.id}/participants/join-request-state`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                participantId,
                joinRequestState: state,
            }),
        });

        const refreshedTournament = await getTournamentDetail(tournament.id);
        setTournament(refreshedTournament);
        setTournamentJoinSubmitted(true);

        const { participants } = await makeProtectedApiRequest<{
            participants: TournamentParticipant[];
        }>(`tournament/${tournament.id}/participants/unapproved`);

        setUnapprovedState({
            tournamentId: tournament.id,
            participants,
            loading: false,
            error: null,
        });
    };

    // user clicked on a Join Tournament btn
    const handleTournamentJoinClickUser = async (userId: number | undefined) => {
        if (!tournament || !userId) return;

        setTournamentJoinSubmitting(true);
        setTournamentJoinError(null);

        try {
            await makeProtectedApiRequest(`tournament/${tournament.id}/request-join-user`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    userId,
                }),
            });

            const refreshedTournament = await getTournamentDetail(tournament.id);
            setTournament(refreshedTournament);
        } catch (error) {
            setTournamentJoinError(
                error instanceof Error ? error.message : "Unable to join tournament.",
            );
        } finally {
            setTournamentJoinSubmitting(false);
        }
    };

    const handleTournamentStateUpdate = async (state: TournamentDetail["state"]) => {
        if (!tournament) return;

        setTournamentStateSubmitting(true);
        setTournamentStateError(null);

        try {
            await makeProtectedApiRequest(`tournament/${tournament.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    state,
                }),
            });

            const refreshedTournament = await getTournamentDetail(tournament.id);
            setTournament(refreshedTournament);
        } catch (error) {
            setTournamentStateError(
                error instanceof Error ? error.message : "Unable to update tournament status.",
            );
        } finally {
            setTournamentStateSubmitting(false);
        }
    };

    const handleSaveNewTournamentInfo = async (updates: TournamentInfoUpdate) => {
        if (!tournament) return;

        await makeProtectedApiRequest(`tournament/${tournament.id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(updates),
        });

        const refreshedTournament = await getTournamentDetail(tournament.id);
        setTournament(refreshedTournament);
    };

    const handlePromoteUserToOrganizer = async () => {
        if (!tournament || !selectedOrganizer) return;

        setOrganizerSubmitting(true);
        setOrganizerError(null);
        try {
            await makeProtectedApiRequest(`tournament/${tournament.id}/organizer`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ organizerId: selectedOrganizer.id }),
            });

            const refreshedTournament = await getTournamentDetail(tournament.id);
            setTournament(refreshedTournament);
            handleCloseAssignOrganizer();
        } catch (cause) {
            setOrganizerError(
                cause instanceof Error ? cause.message : "Unable to assign organizer.",
            );
        } finally {
            setOrganizerSubmitting(false);
        }
    };

    const handleGenerateTournamentBracket = async () => {
        if (!tournament) return;

        setBracketGenerationSubmitting(true);
        setBracketGenerationError(null);
        try {
            await makeProtectedApiRequest(`tournament/${tournament.id}/bracket`, {
                method: "POST",
            });
        } catch (error) {
            setBracketGenerationError(
                error instanceof Error ? error.message : "Unable to generate tournament bracket.",
            );
            setBracketGenerationSubmitting(false);
            return;
        }

        try {
            const refreshedTournament = await getTournamentDetail(tournament.id);
            setTournament(refreshedTournament);
        } catch (error) {
            setBracketGenerationError(
                error instanceof Error
                    ? `Bracket generated, but tournament details could not be refreshed: ${error.message}`
                    : "Bracket generated, but tournament details could not be refreshed.",
            );
        } finally {
            setBracketGenerationSubmitting(false);
        }
    };

    const handleUpdateMatchScore = async (
        round: number,
        position: number,
        side: "A" | "B",
        points: number,
    ): Promise<boolean> => {
        if (!tournament) return false;

        const key = `${round}:${position}:${side}`;
        setMatchScoreSubmitting(key);
        setMatchScoreError(null);

        try {
            await makeProtectedApiRequest(
                `matches/${tournament.id}/${round}/${position}/score`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ side, points }),
                },
            );
            const refreshedTournament = await getTournamentDetail(tournament.id);
            setTournament(refreshedTournament);
            return true;
        } catch (error) {
            setMatchScoreError(
                error instanceof Error ? error.message : "Unable to update match score.",
            );
            return false;
        } finally {
            setMatchScoreSubmitting(null);
        }
    };

    const handleLeaveTournamentTeam = async (teamId: number) => {
        if (!tournament) return;

        setLeavingTeamId(teamId);
        setTeamLeaveError(null);
        try {
            await makeProtectedApiRequest("team/leave", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ teamId }),
            });
            setTeamMembershipState((existing) =>
                existing?.key === teamMembershipKey
                    ? {
                        ...existing,
                        memberships: { ...existing.memberships, [teamId]: null },
                    }
                    : existing,
            );

            try {
                const refreshedTournament = await getTournamentDetail(tournament.id);
                setTournament(refreshedTournament);
            } catch (error) {
                setTeamLeaveError(
                    error instanceof Error
                        ? `You left the team, but tournament details could not be refreshed: ${error.message}`
                        : "You left the team, but tournament details could not be refreshed.",
                );
            }
        } catch (error) {
            setTeamLeaveError(error instanceof Error ? error.message : "Unable to leave team.");
        } finally {
            setLeavingTeamId(null);
        }
    };

    const handleRequestJoinTeam = async (teamId: number) => {
        if (!tournament || !currentUser) return;

        setJoiningTeamId(teamId);
        setTeamJoinError(null);
        try {
            await makeProtectedApiRequest("team/request-join", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ teamId }),
            });
            setTeamMembershipState((existing) =>
                existing?.key === teamMembershipKey
                    ? {
                        ...existing,
                        memberships: { ...existing.memberships, [teamId]: "UNHANDLED" },
                    }
                    : existing,
            );
        } catch (error) {
            setTeamJoinError(error instanceof Error ? error.message : "Unable to request to join team.");
        } finally {
            setJoiningTeamId(null);
        }
    };

    useEffect(() => {
        if (!teamMembershipKey) return;

        const validTeamMembershipKey = teamMembershipKey;
        let cancelled = false;
        const teamIds =
            validTeamMembershipKey.split(":")[2]?.split(",").filter(Boolean).map(Number) ?? [];

        async function loadTeamMemberships() {
            try {
                if (teamIds.length === 0) {
                    setTeamMembershipState({
                        key: validTeamMembershipKey,
                        memberships: {},
                        loading: false,
                        error: null,
                    });
                    return;
                }
                const membershipEntries = await Promise.all(
                    teamIds.map(async (teamId) => {
                        const membership = await makeProtectedApiRequest<{
                            joinRequestState: MembershipState;
                        }>(`team/${teamId}/membership`);
                        return [teamId, membership.joinRequestState] as const;
                    }),
                );
                if (!cancelled) {
                    setTeamMembershipState({
                        key: validTeamMembershipKey,
                        memberships: Object.fromEntries(membershipEntries),
                        loading: false,
                        error: null,
                    });
                }
            } catch (error) {
                if (!cancelled) {
                    setTeamMembershipState({
                        key: validTeamMembershipKey,
                        memberships: {},
                        loading: false,
                        error: error instanceof Error
                            ? error.message
                            : "Unable to load team memberships.",
                    });
                }
            }
        }

        void loadTeamMemberships();
        return () => {
            cancelled = true;
        };
    }, [teamMembershipKey, makeProtectedApiRequest]);

    useEffect(() => {
        if (!tournamentId) return;
        const validTournamentId = tournamentId;

        let cancelled = false;

        async function loadTournamentData() {
            try {
                setLoading(true);
                setError(null);
                setTournamentJoinSubmitted(false);
                setTournamentJoinError(null);
                setTournamentStateError(null);
                setTournament(null);
                const result = await getTournamentDetail(validTournamentId);
                if (!cancelled) setTournament(result);
            } catch (error) {
                if (!cancelled) {
                    setError(error instanceof Error ? error.message : "Something went wrong");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        void loadTournamentData();
        return () => {
            cancelled = true;
        };
    }, [tournamentId]);

    const hasOrganizerRights = Boolean(
        tournament &&
        currentUser &&
        (currentUser.isAdmin ||
            currentUser.id === tournament.creatorId ||
            currentUser.id === tournament.organizerId),
    );
    const unapprovedTournamentId = tournament?.id;

    useEffect(() => {
        if (!unapprovedTournamentId || !hasOrganizerRights) return;

        let cancelled = false;
        const validTournamentId = unapprovedTournamentId;

        async function loadUnapprovedParticipants() {
            setUnapprovedState({
                tournamentId: validTournamentId,
                participants: [],
                loading: true,
                error: null,
            });

            try {
                const { participants } = await makeProtectedApiRequest<{
                    participants: TournamentParticipant[];
                }>(`tournament/${validTournamentId}/participants/unapproved`);
                if (!cancelled) {
                    setUnapprovedState({
                        tournamentId: validTournamentId,
                        participants,
                        loading: false,
                        error: null,
                    });
                }
            } catch (error) {
                if (!cancelled) {
                    setUnapprovedState({
                        tournamentId: validTournamentId,
                        participants: [],
                        loading: false,
                        error: error instanceof Error ? error.message : "Something went wrong",
                    });
                }
            }
        }

        void loadUnapprovedParticipants();
        return () => {
            cancelled = true;
        };
    }, [unapprovedTournamentId, hasOrganizerRights, makeProtectedApiRequest]);

    const currentUnapprovedState =
        hasOrganizerRights && unapprovedState?.tournamentId === tournament?.id
            ? unapprovedState
            : null;
    const currentTeamMembershipState =
        teamMembershipState?.key === teamMembershipKey ? teamMembershipState : null;

    return {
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
        handlePromoteUserToOrganizer,
        loading: Boolean(tournamentId) && loading,
        error: tournamentId ? error : "Tournament not found.",
        canViewUnapprovedParticipants: hasOrganizerRights,
        unapprovedParticipants: currentUnapprovedState?.participants ?? [],
        unapprovedParticipantsLoading: currentUnapprovedState?.loading ?? hasOrganizerRights,
        unapprovedParticipantsError: currentUnapprovedState?.error ?? null,
        handleUpdateJoinRequestStatus,
        handleTournamentJoinClickUser,
        tournamentJoinSubmitting,
        tournamentJoinError,
        tournamentJoinSubmitted,
        handleTournamentStateUpdate,
        tournamentStateSubmitting,
        tournamentStateError,
        handleSaveNewTournamentInfo,
        bracketGenerationSubmitting,
        bracketGenerationError,
        handleGenerateTournamentBracket,
        matchScoreSubmitting,
        matchScoreError,
        handleUpdateMatchScore,
        teamMemberships: currentTeamMembershipState?.memberships ?? {},
        teamMembershipLoading: Boolean(
            teamMembershipKey &&
            (currentTeamMembershipState?.loading !== false ||
                currentTeamMembershipState?.error !== null),
        ),
        teamMembershipError: currentTeamMembershipState?.error ?? null,
        joiningTeamId,
        teamJoinError,
        handleRequestJoinTeam,
        leavingTeamId,
        teamLeaveError,
        handleLeaveTournamentTeam,
    };
}