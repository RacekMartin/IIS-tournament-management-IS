import { PARTICIPANT_OPTIONS, TEAM_SIZE_OPTIONS } from "./tournamentLimits.js";
import { Check } from "lucide-react";
import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import { getDefaultStartAt, toDateTimeLocal } from "../../lib/dateTime.js";
import { useCreateTournamentViewModel } from "../../viewmodels/useCreateTournamentViewModel.js";
import "../forms/forms.css";

type CreateTournamentFormProps = {
  onClose: () => void;
  // called after the tournament was created
  onCreated: () => void;
};

export default function CreateTournamentForm({
  onClose,
  onCreated,
}: CreateTournamentFormProps) {
  const vm = useCreateTournamentViewModel({ onCreated });

  return (
    <FormModal title="Create tournament" onClose={onClose}>
      <form className="form" onSubmit={vm.handleSubmit}>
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
            placeholder="e.g. Spring Chess Open"
          />
        </label>

        <label className="form-field">
          <span className="form-label">Description</span>
          <textarea
            className="form-input form-textarea"
            name="description"
            rows={8}
            maxLength={500}
            placeholder="Rules, prize, place of the tournament..."
          />
        </label>

        <label className="form-field">
          <span className="form-label">
            Start date and time
            <span className="form-required">*</span>
          </span>
          <input
            className="form-input"
            name="startAt"
            type="datetime-local"
            required
            defaultValue={getDefaultStartAt()}
            min={toDateTimeLocal(new Date())}
          />
          <span className="form-hint">Must be in the future.</span>
        </label>

        <div className="form-field">
          <span className="form-label">
            Type
            <span className="form-required">*</span>
          </span>
          <div className="form-options">
            <label className="form-option">
              <input
                type="radio"
                name="type"
                value="team"
                checked={vm.isTeam}
                onChange={() => vm.setIsTeam(true)}
              />
              Teams
            </label>
            <label className="form-option">
              <input
                type="radio"
                name="type"
                value="single"
                checked={!vm.isTeam}
                onChange={() => vm.setIsTeam(false)}
              />
              Single player
            </label>
          </div>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span className="form-label">
              {vm.isTeam ? "Max teams" : "Max players"}
              <span className="form-required">*</span>
            </span>
            <select
              className="form-input"
              name="maxParticipants"
              defaultValue="10"
            >
              {PARTICIPANT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span className="form-label">
              Max team size
              {vm.isTeam && <span className="form-required">*</span>}
            </span>
            <select
              className="form-input"
              name="teamSize"
              defaultValue="4"
              disabled={!vm.isTeam}
              required={vm.isTeam}
            >
              {TEAM_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="check">
          <input type="checkbox" name="autoApproveOn" />
          <span className="check__box">
            <Check size={16} aria-hidden="true" />
          </span>
          Approve participants automatically
        </label>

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
