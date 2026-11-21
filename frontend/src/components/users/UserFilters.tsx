import { Search } from "lucide-react";
import "./users.css";

export default function UserFilters() {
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
        />
      </div>

      <select className="user-select" name="role" aria-label="Filter by role">
        <option value="">All users</option>
        <option value="ADMIN">Admins only</option>
        <option value="USER">Regular users only</option>
      </select>
    </div>
  );
}
