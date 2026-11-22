import { useState } from "react";
import { Plus, UserMinus } from "lucide-react";
import FormModal from "../forms/FormModal.js";
import { Button, IconButton } from "../ui.js";
import type { User } from "../../models/user.js";
import { useCreateTeamViewModel } from "../../viewmodels/useCreateTeamViewModel.js";
import "../forms/forms.css";

type CreateTeamFormProps = {
  tournamentId: number;
  teamSize: number; // max members of the team including the creator
  onClose: () => void;
};

function fullName(user: User): string {
  return user.firstName + " " + user.lastName;
}

export default function CreateTeamForm({
  tournamentId,
  teamSize,
  onClose,
}: CreateTeamFormProps) {
  const vm = useCreateTeamViewModel({ tournamentId });
  const [search, setSearch] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Creator is a team member automatically
  const maxOthers = teamSize - 1;
  const isFull = selectedIds.length >= maxOthers;

  // Search for everybody except the creator
  const searchText = search.trim().toLowerCase();
  const shownUsers = vm.users.filter((user) => {
    if (user.id === vm.currentUserId){
      return false;
    } 
    return fullName(user).toLowerCase().includes(searchText);
  });

  function addMember(userId: number) {
    setSelectedIds(selectedIds.concat(userId));
  }

  function removeMember(userId: number) {
    setSelectedIds(selectedIds.filter((id) => id !== userId));
  }

  return (
    <FormModal title="Create team" onClose={onClose}>
      <form className="form" onSubmit={(event) => void vm.handleSubmit(event, selectedIds)}>
        <label className="form-field">
          <span className="form-label">
            Name
            <span className="form-required">*</span>
          </span>
          <input
            className="form-input"
            name="name"
            type="text"
            maxLength={50}
            required
            placeholder="e.g. Northern Lights"
          />
        </label>

        <label className="form-field">
          <span className="form-label">Description</span>
          <textarea
            className="form-input form-textarea"
            name="description"
            rows={5}
            maxLength={255}
            placeholder="Who you are, what you play..."
          />
        </label>

        <div className="form-field">
          <span className="form-label">
            Members ({selectedIds.length + 1} / {teamSize})
          </span>
          <span className="form-hint">
            You are added automatically as the team leader.
          </span>

          <input
            className="form-input"
            type="search"
            value={search}
            placeholder="Search users by name"
            aria-label="Search users by name"
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />

          {vm.usersError && <p className="modal__limit" role="alert">{vm.usersError}</p>}

          <div className="form-user-list">
            {shownUsers.length === 0 ? (
              <p className="modal__empty">No users match your search.</p>
            ) : (
              <ul className="modal__list">
                {shownUsers.map((user) => {
                  const isSelected = selectedIds.includes(user.id);
                  return (
                    <li key={user.id} className="modal__item">
                      <span className="modal__name">{fullName(user)}</span>
                      {isSelected ? (
                        <div>
                          <span className="modal__added">Added</span>
                          <IconButton
                            icon={UserMinus}
                            label={"Remove " + fullName(user)}
                            size="sm"
                            onClick={() => removeMember(user.id)}
                          />
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          icon={Plus}
                          onClick={() => addMember(user.id)}
                          disabled={isFull}
                          title={isFull ? "The team is full" : undefined}
                        >
                          Add
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {vm.error && <p className="modal__limit" role="alert">{vm.error}</p>}

        <div className="form-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={vm.submitting}>
            {vm.submitting ? "Creating…" : "Create"}
          </Button>
        </div>

      </form>
    </FormModal>
  );
}
