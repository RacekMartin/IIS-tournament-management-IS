import "./MatchFilters.css";

type MatchFiltersProps = {
  showUpcoming: boolean;
  showResults: boolean;
  onShowUpcomingChange: (checked: boolean) => void;
  onShowResultsChange: (checked: boolean) => void;
};

export default function MatchFilters({
  showUpcoming,
  showResults,
  onShowUpcomingChange,
  onShowResultsChange,
}: MatchFiltersProps) {
  return (
    <div className="match-filters" role="group" aria-label="Filter matches">
      <label className="match-filter">
        <input
          className="match-filter__input"
          type="checkbox"
          checked={showUpcoming}
          onChange={(event) => onShowUpcomingChange(event.target.checked)}
        />
        <span className="match-filter__label">Upcoming</span>
      </label>
      <label className="match-filter">
        <input
          className="match-filter__input"
          type="checkbox"
          checked={showResults}
          onChange={(event) => onShowResultsChange(event.target.checked)}
        />
        <span className="match-filter__label">Results</span>
      </label>
    </div>
  );
}
