import { useEffect, useState } from "react";
import type { TournamentDetail, TournamentParticipant } from "../models/tournament.js";
import { useAuth } from "../contexts/AuthContext.js";
import {
    getTournamentDetail,
    getUnapprovedTournamentParticipants,
} from "../services/tournamentApi.js";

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

    useEffect(() => {
        if (!tournament || !canViewUnapprovedParticipants) return;

        let cancelled = false;
        const validTournamentId = tournament.id;

        async function loadUnapprovedParticipants() {
            setUnapprovedState({
                tournamentId: validTournamentId,
                participants: [],
                loading: true,
                error: null,
            });

            try {
                const participants = await getUnapprovedTournamentParticipants(
                    validTournamentId,
                    makeProtectedApiRequest,
                );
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
    }, [tournament, canViewUnapprovedParticipants, makeProtectedApiRequest]);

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
    };
}