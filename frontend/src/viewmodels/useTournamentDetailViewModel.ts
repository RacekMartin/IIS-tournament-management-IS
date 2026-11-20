import { useEffect, useState } from "react";
import type { TournamentDetail, TournamentParticipant, TournamentRequestState } from "../models/tournament.js";
import { useAuth } from "../contexts/AuthContext.js";
import { getTournamentDetail } from "../services/tournamentApi.js";

export function useTournamentDetailViewModel(tournamentId: string | undefined) {
    const [tournament, setTournament] = useState<TournamentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [unapprovedState, setUnapprovedState] = useState<{
        tournamentId: number;
        participants: TournamentParticipant[];
        loading: boolean;
        error: string | null;
    } | null>(null);
    const { currentUser, makeProtectedApiRequest } = useAuth();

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

    useEffect(() => {
        if (!tournamentId) return;
        const validTournamentId = tournamentId;

        let cancelled = false;

        async function loadTournamentData() {
            try {
                setLoading(true);
                setError(null);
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

    const canViewUnapprovedParticipants = Boolean(
        tournament &&
        currentUser &&
        (currentUser.id === tournament.creatorId || currentUser.id === tournament.organizerId),
    );
    const unapprovedTournamentId = tournament?.id;

    useEffect(() => {
        if (!unapprovedTournamentId || !canViewUnapprovedParticipants) return;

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
    }, [unapprovedTournamentId, canViewUnapprovedParticipants, makeProtectedApiRequest]);

    const currentUnapprovedState =
        canViewUnapprovedParticipants && unapprovedState?.tournamentId === tournament?.id
            ? unapprovedState
            : null;

    return {
        tournament,
        loading: Boolean(tournamentId) && loading,
        error: tournamentId ? error : "Tournament not found.",
        canViewUnapprovedParticipants,
        unapprovedParticipants: currentUnapprovedState?.participants ?? [],
        unapprovedParticipantsLoading: currentUnapprovedState?.loading ?? canViewUnapprovedParticipants,
        unapprovedParticipantsError: currentUnapprovedState?.error ?? null,
        handleUpdateJoinRequestStatus,
    };
}