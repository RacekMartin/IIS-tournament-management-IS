import { useState } from "react";
import type { SyntheticEvent } from "react";
import { useAuth } from "../contexts/AuthContext.js";

type Options = {
  onCreated: () => void;
};

export function useCreateTournamentViewModel({ onCreated }: Options) {
  const { makeProtectedApiRequest } = useAuth();

  const [isTeam, setIsTeam] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // POST /tournament
  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    // Without this the browser would reload the whole page
    event.preventDefault();

    // Reads all inputs of the form by their name="..." attribute
    const formData = new FormData(event.currentTarget);
    const description = String(formData.get("description")).trim();

    const body = {
      name: String(formData.get("name")).trim(),
      description: description === "" ? null : description,
      // local time format to ISO format required bz BE
      startAt: new Date(String(formData.get("startAt"))).toISOString(),
      isTeamTournament: isTeam,
      maxParticipants: Number(formData.get("maxParticipants")),
      teamSize: isTeam ? Number(formData.get("teamSize")) : null,
      autoApproveOn: formData.get("autoApproveOn") === "on",
    };

    setSubmitting(true);
    setError(null);
    try {
      await makeProtectedApiRequest("tournament", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return { isTeam, setIsTeam, submitting, error, handleSubmit };
}
