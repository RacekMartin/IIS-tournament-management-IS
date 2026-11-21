import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import "../forms/forms.css";

type AssignOrganizerFormProps = {
  onClose: () => void;
};

export default function AssignOrganizerForm({ onClose }: AssignOrganizerFormProps) {
  return (
    <FormModal title="Assign organizer" onClose={onClose}>
      <form className="form" onSubmit={(event) => event.preventDefault()}>
        <label className="form-field">
          <span className="form-label">Search users by name</span>
          <input
            className="form-input"
            name="organizerSearch"
            type="search"
            autoComplete="off"
            placeholder="Enter a user's name"
          />
          <span className="form-hint">
            Select a user from the search results to assign them as organizer.
          </span>
        </label>

        <div className="form-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled>
            Assign organizer
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
