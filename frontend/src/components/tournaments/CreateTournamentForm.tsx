import { useState } from "react";
import { PARTICIPANT_OPTIONS, TEAM_SIZE_OPTIONS } from "./tournamentLimits.js";
import { Check } from "lucide-react";
import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import "../forms/forms.css";

type CreateTournamentFormProps = {
  onClose: () => void;
};

// Inserts preceeding zeros before single number time values
// <input type="datetime-local"> reuires such format
function timeFormatPad(number: number): string {
  return String(number).padStart(2, "0");
}

// Builds string representing local time
function toDateTimeLocal(date: Date): string {
  return (
    date.getFullYear() + "-" + timeFormatPad(date.getMonth() + 1) + "-" + timeFormatPad(date.getDate()) +
    "T" + timeFormatPad(date.getHours()) + ":" + timeFormatPad(date.getMinutes())
  );
}

// Rounds up the current time to the next whole hour and
// returns datetime-local format string
function getDefaultStartAt(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return toDateTimeLocal(date);
}


export default function CreateTournamentForm({
  onClose,
}: CreateTournamentFormProps) {

  const [isTeam, setIsTeam] = useState<boolean>(true);

  return (
    <FormModal title="Create tournament" onClose={onClose}>
      <form className="form" onSubmit={(event) => event.preventDefault()}>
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
            rows={11}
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
                checked={isTeam}
                onChange={() => setIsTeam(true)}
              />
              Teams
            </label>
            <label className="form-option">
              <input
                type="radio"
                name="type"
                value="single"
                checked={!isTeam}
                onChange={() => setIsTeam(false)}
              />
              Single player
            </label>
          </div>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span className="form-label">
              {isTeam ? "Max teams" : "Max players"}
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
              {isTeam && <span className="form-required">*</span>}
            </span>
            <select
              className="form-input"
              name="teamSize"
              defaultValue="4"
              disabled={!isTeam}
              required={isTeam}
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
          <Button type="submit">Create</Button>
        </div>
      </form>
    </FormModal>
  );
}
