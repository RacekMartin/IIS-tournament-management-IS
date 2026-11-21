import { PARTICIPANT_OPTIONS, TEAM_SIZE_OPTIONS } from "./tournamentLimits.js";
import { Check } from "lucide-react";
import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import "../forms/forms.css";

type CreateTournamentFormProps = {
  onClose: () => void;
};

export default function CreateTournamentForm({
  onClose,
}: CreateTournamentFormProps) {
  return (
    <FormModal title="Create tournament" onClose={onClose}>
      <form className="form">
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
          />
        </label>

        <label className="form-field">
          <span className="form-label">Description</span>
          <textarea
            className="form-input form-textarea"
            name="description"
            rows={11}
            maxLength={500}
          />
        </label>

        <label className="form-field">
          <span className="form-label">
            Start date and time
            <span className="form-required">*</span>
          </span>
          <input className="form-input" name="startAt" type="datetime-local" />
        </label>

        <div className="form-field">
          <span className="form-label">
            Type
            <span className="form-required">*</span>
          </span>
          <div className="form-options">
            <label className="form-option">
              <input type="radio" name="type" value="team" defaultChecked />
              Teams
            </label>
            <label className="form-option">
              <input type="radio" name="type" value="single" />
              Single player
            </label>
          </div>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span className="form-label">
              Max participants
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
            </span>
            <select
              className="form-input"
              name="teamSize"
              defaultValue="4"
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

        <div className="form-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button>Create</Button>
        </div>
      </form>
    </FormModal>
  );
}
