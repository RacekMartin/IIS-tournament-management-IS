import type { User } from "../../models/user.js";
import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import "../forms/forms.css";

type AssignOrganizerFormProps = {
  onClose: () => void;
  search: string;
  searchResults: User[];
  selectedOrganizer: User | null;
  searchLoading: boolean;
  submitting: boolean;
  error: string | null;
  onSearchChange: (search: string) => void;
  onSelectOrganizer: (userId: number) => void;
  onAssign: () => void;
};

function fullName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export default function AssignOrganizerForm({
  onClose,
  search,
  searchResults,
  selectedOrganizer,
  searchLoading,
  submitting,
  error,
  onSearchChange,
  onSelectOrganizer,
  onAssign,
}: AssignOrganizerFormProps) {
  return (
    <FormModal title="Assign organizer" onClose={onClose}>
      <div className="form">
        <label className="form-field">
          <span className="form-label">Search users by name</span>
          <input
            className="form-input"
            type="search"
            autoComplete="off"
            maxLength={100}
            placeholder="Enter a user's name"
            value={search}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
          />
        </label>

        {searchLoading && <p className="form-hint" role="status">Searching users…</p>}
        {!searchLoading && error && <p className="form-error" role="alert">{error}</p>}
        {!searchLoading && search.trim() && !error && searchResults.length === 0 && (
          <p className="form-hint">No users found.</p>
        )}
        {searchResults.length > 0 && (
          <div className="form-user-list">
            <ul className="modal__list">
              {searchResults.map((user) => {
                const isSelected = selectedOrganizer?.id === user.id;
                return (
                  <li key={user.id} className="modal__item">
                    <span className="modal__name">
                      {fullName(user)}
                      <span className="organizer-search__user-id">ID: {user.id}</span>
                    </span>
                    <Button
                      size="sm"
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectOrganizer(user.id)}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {selectedOrganizer && (
          <p className="form-hint">
            Selected organizer: {fullName(selectedOrganizer)} (ID: {selectedOrganizer.id})
          </p>
        )}

        <div className="form-actions">
          <Button onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button
            type="button"
            disabled={!selectedOrganizer || submitting}
            onClick={onAssign}
          >
            {submitting ? "Assigning…" : "Assign organizer"}
          </Button>
        </div>
      </div>
    </FormModal>
  );
}
