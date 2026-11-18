import { useEffect, useState } from "react";
import type { CurrentUser } from "../models/user.js";
import { getCurrentUser } from "../services/authApi.js";

export function useAuthViewModel() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCurrentUser() {
      try {
        const user = await getCurrentUser();
        if (!cancelled && user) setCurrentUser(user);
      } catch (error) {
        console.error("Could not determine the current user", error);
      }
    }

    void loadCurrentUser();
    return () => {
      cancelled = true;
    };
  }, []);

  return { currentUser };
}
