import { useEffect, useState } from "react";
import type { User } from "../models/user.js";
import { listUsers } from "../services/userApi.js";

export function useUsersViewModel() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Load all users
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      try {
        const loaded = await listUsers(search, role);
        if (!cancelled) {
            setUsers(loaded);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong");
        }
      }
    }

    void load();
    
    // This hook is triggered consecutively during typing
    // When typing too fast, letters can get mixed up or arrive late
    // This ensures that latter that arrived late gets cancelled
    return () => {
      cancelled = true;
    };
  }, [search, role]);

  return { users, search, setSearch, role, setRole, error };
}