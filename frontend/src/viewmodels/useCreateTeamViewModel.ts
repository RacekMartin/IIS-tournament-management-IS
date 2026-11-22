import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.js";
import { listUsers } from "../services/userApi.js";
import type { User } from "../models/user.js";

type Options = {
  tournamentId: number;
};

export function useCreateTeamViewModel({ tournamentId }: Options) {
  const navigate = useNavigate();
  const { currentUser, makeProtectedApiRequest } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // GET /users
  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      try {
        const result = await listUsers("", "");
        if (!cancelled) {
          setUsers(result);
        }
      } catch (err) {
        if (!cancelled) {
          setUsersError(err instanceof Error ? err.message : "Something went wrong");
        }
      }
    }

    void loadUsers();

    // This hook is triggered consecutively during typing
    // When typing too fast, letters can get mixed up or arrive late
    // This ensures that latter that arrived late gets cancelled
    return () => {
      cancelled = true;
    };
  }, []);

  // POST /team
  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>, memberIds: number[]) {
    // Without this the browser would reload the whole page
    event.preventDefault();

    // Reads all inputs of the form by their name="..." attribute
    const formData = new FormData(event.currentTarget);
    const description = String(formData.get("description")).trim();

    const body = {
      tournamentId,
      name: String(formData.get("name")).trim(),
      description: description === "" ? null : description,
      memberIds,
    };

    setSubmitting(true);
    setError(null);
    try {
      const team = await makeProtectedApiRequest<{ id: number }>("team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      
      // After new team is successfully created, navigete to its deatil view page
      // so the user can upload image f.e.
      navigate("/team/" + team.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return {
    users,
    usersError,
    currentUserId: currentUser?.id,
    submitting,
    error,
    handleSubmit,
  };
}