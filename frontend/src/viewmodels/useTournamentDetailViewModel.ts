import { useEffect, useState } from "react";
import type { TournamentDetail, TournamentParticipant, TournamentRequestState } from "../models/tournament.js";
import { useAuth } from "../contexts/AuthContext.js";
import { getTournamentDetail } from "../services/tournamentApi.js";

export function useTournamentDetailViewModel(tournamentId: string | undefined) {
    const [tournament, setTournament] = useState<TournamentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tournamentJoinSubmitting, setTournamentJoinSubmitting] = useState(false);
    const [tournamentJoinError, setTournamentJoinError] = useState<string | null>(null);
    const [tournamentJoinSubmitted, setTournamentJoinSubmitted] = useState(false);
    const [tournamentStateSubmitting, setTournamentStateSubmitting] = useState(false);
    const [tournamentStateError, setTournamentStateError] = useState<string | null>(null);
    const [unapprovedState, setUnapprovedState] = useState<{
        tournamentId: number;
        participants: TournamentParticipant[];
        loading: boolean;
        error: string | null;
    } | null>(null);
    const { currentUser, makeProtectedApiRequest } = useAuth();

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
        } catch (cause) {
            setTournamentJoinError(
                cause instanceof Error ? cause.message : "Unable to join tournament.",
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
        } catch (cause) {
            setTournamentStateError(
                cause instanceof Error ? cause.message : "Unable to update tournament status.",
            );
        } finally {
            setTournamentStateSubmitting(false);
        }
    };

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
            } catch (cause) {
                if (!cancelled) {
                    setError(cause instanceof Error ? cause.message : "Something went wrong");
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
        (currentUser.id === tournament.creatorId || currentUser.id === tournament.organizerId),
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
            } catch (cause) {
                if (!cancelled) {
                    setUnapprovedState({
                        tournamentId: validTournamentId,
                        participants: [],
                        loading: false,
                        error: cause instanceof Error ? cause.message : "Something went wrong",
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

    return {
        currentUser,
        tournament,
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
    };
}