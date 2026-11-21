import { Plus, Search } from "lucide-react";
import { Button } from "../ui.js";
import "./tournaments.css";

type TournamentFiltersProps = {
  canCreate: boolean;
  onCreate: () => void;
};

// Search box, state select and the Create button above the list
export default function TournamentFilters({ canCreate, onCreate }: TournamentFiltersProps) {
  return (
    <div className="tournament-filters">
      <div className="search">
        <Search className="search__icon" size={18} aria-hidden="true" />
        <input
          className="search__input"
          type="text"
          name="search"
          placeholder="Search tournament"
          aria-label="Search tournament"
        />
      </div>

      <select className="tournament-select" name="state" aria-label="Filter by state">
        <option value="">All states</option>
        <option value="CREATED">Waiting to start</option>
        <option value="IN_PROGRESS">In progress</option>
        <option value="ENDED">Ended</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      {canCreate && <Button icon={Plus} onClick={onCreate}>Create</Button>}
    </div>
  );
}
