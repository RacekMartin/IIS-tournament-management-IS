import { Search } from "lucide-react";
import "./users.css";

type UserFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  role: string;
  onRoleChange: (value: string) => void;
};

export default function UserFilters({ search, onSearchChange, role, onRoleChange }: UserFiltersProps) {
  return (
    <div className="user-filters">
      <div className="search">
        <Search className="search__icon" size={18} aria-hidden="true" />
        <input
          className="search__input"
          type="text"
          name="search"
          placeholder="Search user"
          aria-label="Search user"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <select
        className="user-select"
        name="role"
        aria-label="Filter by role"
        value={role}
        onChange={(event) => onRoleChange(event.target.value)}
      >
        <option value="">All users</option>
        <option value="ADMIN">Admins only</option>
        <option value="USER">Regular users only</option>
      </select>
    </div>
  );
}
