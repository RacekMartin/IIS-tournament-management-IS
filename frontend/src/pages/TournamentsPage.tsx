import PageHeader from "../layout/PageHeader";
import TournamentFilters from "../components/tournaments/TournamentFilters.js";
import TournamentRow from "../components/tournaments/TournamentRow.js";
import "./pages.css";

// TEMPORARY
import CreateTeamForm from "../components/team/CreateTeamForm.js";
import type { User } from "../models/user.js";

import { useAuth } from "../contexts/AuthContext.js";

import { useState } from "react";
import CreateTournamentForm from "../components/tournaments/CreateTournamentForm.js";

// TEMPORARY sample data, only to see the design. The viewmodel will replace it.
import type { Tournament } from "../models/tournament.js";
const sampleTournaments: Tournament[] = [
  { id: 1, name: "Chess Finals", startAt: "2026-12-11T18:00:00.000Z", state: "CREATED", isTeamTournament: false, maxParticipants: 100, participantsCount: 67 },
  { id: 2, name: "Pub Quiz", startAt: "2026-11-25T18:00:00.000Z", state: "IN_PROGRESS", isTeamTournament: true, maxParticipants: 30, participantsCount: 25 },
  { id: 3, name: "Bench at FIT", startAt: "2026-10-01T18:00:00.000Z", state: "ENDED", isTeamTournament: false, maxParticipants: 60, participantsCount: 15 },
  { id: 4, name: "Rainy Day Cup", startAt: "2026-11-30T18:00:00.000Z", state: "CANCELLED", isTeamTournament: true, maxParticipants: 8, participantsCount: 0 },
];
const samplePending: Tournament[] = [
  { id: 5, name: "Winter Open", startAt: "2027-01-15T18:00:00.000Z", state: "CREATED", isTeamTournament: true, maxParticipants: 16, participantsCount: 0 },
  { id: 6, name: "Darts Night", startAt: "2027-01-20T18:00:00.000Z", state: "CREATED", isTeamTournament: false, maxParticipants: 32, participantsCount: 0 },
];
// TEMPORARY, only to see the Create team form
const sampleUsers: User[] = [
  { id: 1, firstName: "Alex", lastName: "Morgan", email: "alex.morgan@example.test" },
  { id: 2, firstName: "Sam", lastName: "Rivera", email: "sam.rivera@example.test" },
  { id: 3, firstName: "Taylor", lastName: "Brooks", email: "taylor.brooks@example.test" },
  { id: 4, firstName: "Jamie", lastName: "Novak", email: "jamie.novak@example.test" },
  { id: 5, firstName: "Casey", lastName: "Novak", email: "casey.novak@example.test" },
  { id: 5, firstName: "Brooke", lastName: "Jubal", email: "bandj@example.test" },
];

export default function TournamentsPage() {
  // Sotre the currently logged in user data
  const { currentUser } = useAuth();
  // Aux vars to make code more readable
  const isLoggedIn = currentUser !== null;
  const isAdmin = currentUser !== null && currentUser.isAdmin;
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  // TEMPORARY
  const [isCreateTeamOpen, setIsCreateTeamOpen] = useState<boolean>(false);

  return (
    <div>
      <PageHeader
        title="Tournaments"
        description="Browse, create, and manage tournaments."
      />

      <div className="view__body">
        <TournamentFilters
          canCreate={isLoggedIn}
          onCreate={() => setIsCreateOpen(true)}
        />

        {isAdmin && (
          <section className="tournament-section">
            <h2>Waiting for approval</h2>
            <div className="tournament-list">
              {samplePending.map((tournament) => (
                <TournamentRow
                  key={tournament.id}
                  tournament={tournament}
                  onOpen={() => {}}
                  onGrantPermission={() => {}}
                />
              ))}
            </div>
          </section>
        )}

        <section className="tournament-section">
          <h2>All tournaments</h2>
          {sampleTournaments.length === 0 ? (
            <p className="view__empty">No tournaments to show yet.</p>
          ) : (
            <div className="tournament-list">
              {sampleTournaments.map((tournament) => (
                <TournamentRow
                  key={tournament.id}
                  tournament={tournament}
                  // TEMPORARY
                  onOpen={() => setIsCreateTeamOpen(true)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
      {isCreateOpen && <CreateTournamentForm onClose={() => setIsCreateOpen(false)} />}
      
      
      
      {isCreateTeamOpen && (
        <CreateTeamForm
          users={sampleUsers}
          currentUserId={currentUser?.id}
          teamSize={4}
          onClose={() => setIsCreateTeamOpen(false)}
        />
      )}


    </div>
  );
}
