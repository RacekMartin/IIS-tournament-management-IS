import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import type { TournamentDetail, TournamentInfoUpdate } from "../../models/tournament.js";
import FormModal from "../forms/FormModal.js";
import { Button } from "../ui.js";
import "../forms/forms.css";

type EditTournamentFormProps = {
  tournament: TournamentDetail;
  onClose: () => void;
  onSave: (updates: TournamentInfoUpdate) => Promise<void>;
};

function timeFormatPad(number: number): string {
  return String(number).padStart(2, "0");
}

function toDateTimeLocal(date: Date): string {
  return (
    date.getFullYear() + "-" + timeFormatPad(date.getMonth() + 1) + "-" + timeFormatPad(date.getDate()) +
    "T" + timeFormatPad(date.getHours()) + ":" + timeFormatPad(date.getMinutes())
  );
}

export default function EditTournamentForm({
  tournament,
  onClose,
  onSave,
}: EditTournamentFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const startAt = String(formData.get("startAt"));

    setSubmitting(true);
    setError(null);
    try {
      await onSave({
        name: String(formData.get("name")),
        description: String(formData.get("description")),
        startAt: new Date(startAt).toISOString(),
        maxParticipants: Number(formData.get("maxParticipants")),
        ...(tournament.isTeamTournament && {
          teamSize: Number(formData.get("teamSize")),
        }),
        autoApproveOn: formData.has("autoApproveOn"),
      });
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to update tournament.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const startAt = new Date(tournament.startAt);

  return (
    <FormModal title="Edit tournament" onClose={onClose}>
      <form className="form" onSubmit={(event) => void handleSubmit(event)}>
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
            defaultValue={tournament.name}
          />
        </label>

        <label className="form-field">
          <span className="form-label">Description</span>
          <textarea
            className="form-input form-textarea"
            name="description"
            rows={5}
            maxLength={500}
            defaultValue={tournament.description ?? ""}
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
            defaultValue={toDateTimeLocal(startAt)}
          />
        </label>

        <div className="form-row">
          <label className="form-field">
            <span className="form-label">
              {tournament.isTeamTournament ? "Max teams" : "Max players"}
              <span className="form-required">*</span>
            </span>
            <input
              className="form-input"
              name="maxParticipants"
              type="number"
              min={2}
              step={1}
              required
              defaultValue={tournament.maxParticipants}
            />
          </label>

          {tournament.isTeamTournament && (
            <label className="form-field">
              <span className="form-label">
                Max team size
                <span className="form-required">*</span>
              </span>
              <input
                className="form-input"
                name="teamSize"
                type="number"
                min={2}
                step={1}
                required
                defaultValue={tournament.teamSize ?? ""}
              />
            </label>
          )}
        </div>

        <label className="check">
          <input
            type="checkbox"
            name="autoApproveOn"
            defaultChecked={tournament.autoApproveOn}
          />
          <span className="check__box">
            <Check size={16} aria-hidden="true" />
          </span>
          Approve participants automatically
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions">
          <Button onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
