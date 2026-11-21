import { useEffect, useState } from "react";
import type { Tournament } from "../models/tournament.js";
import { useAuth } from "../contexts/AuthContext.js";
import { getTournaments, toTournament } from "../services/tournamentApi.js";
import type { TournamentListItem } from "../services/tournamentApi.js";

export function useTournamentsViewModel() {
  const { currentUser, makeProtectedApiRequest } = useAuth();
  const isAdmin = currentUser !== null && currentUser.isAdmin;

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState<string>("");
  const [stateFilter, setStateFilter] = useState<string>("");
  const [pendingTournaments, setPendingTournaments] = useState<Tournament[]>([]);
  const [pendingError, setPendingError] = useState<string | null>(null);

  // reloadCounter change signalizes thath another tournament has been approved
  // and the tournament list has to be reloadeed
  const [reloadCounter, setReloadCounter] = useState<number>(0);

  // Shown above the list after the user created a tournament
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);

  // Approved tournaments loading
  useEffect(() => {
    let cancelled = false;

    async function loadTournaments() {
      setLoading(true);
      setError(null);
      try {
        const result = await getTournaments(search, stateFilter);
        if (!cancelled) {
          setTournaments(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTournaments();

    // This hook is triggered consecutively during typin
    // When typing too fast, letters can get mixed up or arrive late
    // This ensures that latter that arrived late gets cancelled
    return () => {
      cancelled = true;
    };
  }, [search, stateFilter, reloadCounter]);

  // GET /tournament/pending
  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    let cancelled = false;

    async function loadPendingTournaments() {
      try {
        const result = await makeProtectedApiRequest<{ tournaments: TournamentListItem[] }>(
          "tournament/pending",
        );
        if (!cancelled) {
          setPendingTournaments(result.tournaments.map(toTournament));
          setPendingError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setPendingError(err instanceof Error ? err.message : "Something went wrong");
        }
      }
    }

    void loadPendingTournaments();

    return () => {
      cancelled = true;
    };
    // The last dependency means access token change
  }, [isAdmin, reloadCounter, makeProtectedApiRequest]);

  // PATCH tournment/:id/approval
  // Grant and Decline differ only in the state sent to BE
  async function updateApproval(tournamentId: number, state: "APPROVED" | "REJECTED") {
    setPendingError(null);
    try {
      await makeProtectedApiRequest("tournament/" + tournamentId + "/approval", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionRequestState: state }),
      });
      setReloadCounter(reloadCounter + 1);
    } catch (err) {
      setPendingError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function grantPermission(tournamentId: number) {
    return updateApproval(tournamentId, "APPROVED");
  }

  function declinePermission(tournamentId: number) {
    return updateApproval(tournamentId, "REJECTED");
  }

  function handleTournamentCreated() {
    setCreatedMessage("Tournament created. It will appear in the list after an admin approves it.");
    setReloadCounter(reloadCounter + 1);
  }

  return {
    tournaments,
    loading,
    error,
    search,
    setSearch,
    stateFilter,
    setStateFilter,
    pendingTournaments: isAdmin ? pendingTournaments : [],
    pendingError,
    grantPermission,
    declinePermission,
    createdMessage,
    handleTournamentCreated,
  };
}
