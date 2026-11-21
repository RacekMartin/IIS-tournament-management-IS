import PageHeader from "../layout/PageHeader";
import TournamentFilters from "../components/tournaments/TournamentFilters.js";
import TournamentRow from "../components/tournaments/TournamentRow.js";
import { useNavigate } from "react-router-dom";
import { useTournamentsViewModel } from "../viewmodels/useTournamentsViewModel.js";
import "./pages.css";
import { useAuth } from "../contexts/AuthContext.js";
import { useState } from "react";
import CreateTournamentForm from "../components/tournaments/CreateTournamentForm.js";

export default function TournamentsPage() {
  // Sotre the currently logged in user data
  const { currentUser } = useAuth();

  const navigate = useNavigate();
  const vm = useTournamentsViewModel();

  // Aux vars to make code more readable
  const isLoggedIn = currentUser !== null;
  const isAdmin = currentUser !== null && currentUser.isAdmin;
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  return (
    <div>
      <PageHeader
        title="Tournaments"
        description="Browse, create, and manage tournaments."
      />

      <div className="view__body">
        <TournamentFilters
          search={vm.search}
          onSearchChange={vm.setSearch}
          state={vm.stateFilter}
          onStateChange={vm.setStateFilter}
          canCreate={isLoggedIn}
          onCreate={() => setIsCreateOpen(true)}
        />

        {vm.createdMessage && (
          <p className="view__empty" role="status">
            {vm.createdMessage}
          </p>
        )}

        {isAdmin && (
          <section className="tournament-section">
            <h2>Waiting for approval</h2>
            {vm.pendingError && (
              <p className="view__empty" role="alert">
                {vm.pendingError}
              </p>
            )}
            {vm.pendingTournaments.length === 0 ? (
              <p className="view__empty">Nothing is waiting for approval.</p>
            ) : (
              <div className="tournament-list">
                {vm.pendingTournaments.map((tournament) => (
                  <TournamentRow
                    key={tournament.id}
                    tournament={tournament}
                    onOpen={() => navigate("/tournaments/" + tournament.id)}
                    onGrantPermission={() =>
                      void vm.grantPermission(tournament.id)
                    }
                    onDeclinePermission={() =>
                      void vm.declinePermission(tournament.id)
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        <section className="tournament-section">
          <h2>All tournaments</h2>
          {vm.loading ? (
            <p className="view__empty">Loading tournaments…</p>
          ) : vm.error ? (
            <p className="view__empty" role="alert">
              {vm.error}
            </p>
          ) : vm.tournaments.length === 0 ? (
            <p className="view__empty">No tournaments to show.</p>
          ) : (
            <div className="tournament-list">
              {vm.tournaments.map((tournament) => (
                <TournamentRow
                  key={tournament.id}
                  tournament={tournament}
                  onOpen={() => navigate("/tournaments/" + tournament.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
      {isCreateOpen && (
        <CreateTournamentForm
          onClose={() => setIsCreateOpen(false)}
          onCreated={() => {
            setIsCreateOpen(false);
            vm.handleTournamentCreated();
          }}
        />
      )}
    </div>
  );
}
