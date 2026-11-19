import { useMatchViewModel } from "../viewmodels/useMatchViewModel.js";
import PageHeader from "../layout/PageHeader";
import MatchCard from "../components/matches/MatchCard.js";
import MatchFilters from "../components/matches/MatchFilters.js";

export default function MatchesPage() {
  const vm = useMatchViewModel();
  const displayedMatches = [
    ...(vm.showUpcoming ? vm.upcoming : []),
    ...(vm.showResults ? vm.results : []),
  ];

  return (
    <>
      <PageHeader
        title="My matches"
        description="Upcoming and past matches you are involved in."
      />
      <div className="view__body">
        <MatchFilters
          showUpcoming={vm.showUpcoming}
          showResults={vm.showResults}
          onShowUpcomingChange={vm.setShowUpcoming}
          onShowResultsChange={vm.setShowResults}
        />
        {vm.loading ? (
          <p className="view__empty">Loading matches…</p>
        ) : vm.error ? (
          <p className="view__empty" role="alert">{vm.error}</p>
        ) : vm.upcoming.length === 0 && vm.results.length === 0 ? (
          <p className="view__empty">You have no matches yet.</p>
        ) : displayedMatches.length === 0 ? (
          <p className="view__empty">No matches match the selected filters.</p>
        ) : (
          <div className="match-list">
            {vm.showUpcoming && vm.upcoming.length > 0 && (
              <>
                <h2 className="match-list__heading">Upcoming</h2>
                {vm.upcoming.map((match) => (
                  <MatchCard
                    key={`${match.tournament.id}-${match.round}-${match.position}`}
                    match={match}
                  />
                ))}
              </>
            )}
            {vm.showResults && vm.results.length > 0 && (
              <>
                <h2 className="match-list__heading">Results</h2>
                {vm.results.map((match) => (
                  <MatchCard
                    key={`${match.tournament.id}-${match.round}-${match.position}`}
                    match={match}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
