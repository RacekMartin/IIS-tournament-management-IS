import { useState } from "react";
import PageHeader from "../layout/PageHeader";
import MatchCard, { type MatchSummary } from "../components/matches/MatchCard.js";
import MatchFilters from "../components/matches/MatchFilters.js";

type MatchesPageProps = {
  matches?: MatchSummary[];
};

export default function MatchesPage({ matches = [] }: MatchesPageProps) {
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showResults, setShowResults] = useState(true);
  const now = Date.now();
  const filteredMatches = matches.filter((match) => {
    const isUpcoming = match.startAt === null || Date.parse(match.startAt) >= now;
    return (isUpcoming && showUpcoming) || (!isUpcoming && showResults);
  });

  return (
    <>
      <PageHeader
        title="My matches"
        description="Upcoming and past matches you are involved in."
      />
      <div className="view__body">
        <MatchFilters
          showUpcoming={showUpcoming}
          showResults={showResults}
          onShowUpcomingChange={setShowUpcoming}
          onShowResultsChange={setShowResults}
        />
        {matches.length === 0 ? (
          <p className="view__empty">You have no matches yet.</p>
        ) : filteredMatches.length === 0 ? (
          <p className="view__empty">No matches match the selected filters.</p>
        ) : (
          <div className="match-list">
            <h2 className="match-list__heading">Upcoming</h2>
            {filteredMatches.map((match) => (
              <MatchCard
                key={`${match.tournament.id}-${match.round}-${match.position}`}
                match={match}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
