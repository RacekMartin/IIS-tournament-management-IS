import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext.js";
import type { CurrentUser, User, UserStat } from "../models/user.js";
import { getUser, getUserStats } from "../services/userApi.js";

type Confirmation = { message: string; action: () => void } | null;

export function useProfileViewModel(userId: string | undefined, currentUser: CurrentUser | null) {
  const { makeProtectedApiRequest } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ firstName: "", lastName: "", email: "" });
  const [confirm, setConfirm] = useState<Confirmation>(null);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const loadedUser = await getUser(userId!);
        if (cancelled) return;
        setUser(loadedUser);

        const loadedStats = await getUserStats(userId!);
        if (!cancelled && loadedStats !== null) setStats(loadedStats);
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const startEdit = () => {
    if (!user) return;
    setDraft({ firstName: user.firstName, lastName: user.lastName, email: user.email });
    setIsEditing(true);
  };

  const saveEdit = async () => {
    if (!user) return;
    try {
      const updated = await makeProtectedApiRequest<User>(`users/${encodeURIComponent(String(user.id))}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      setUser(updated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong");
    }
    // Keep the existing behavior of leaving edit mode after a save attempt.
    setIsEditing(false);
  };

  const makeAdmin = async () => {
    if (!user) return;
    try {
      const updated = await makeProtectedApiRequest<User>(`users/${encodeURIComponent(String(user.id))}/make-admin`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
      });
      setUser(updated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong");
    }
  };

  const removeUser = async () => {
    if (!user) return;
    try {
      const updated = await makeProtectedApiRequest<User>(`users/${encodeURIComponent(String(user.id))}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      setUser(updated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong");
    }
  };

  const askConfirm = (message: string, action: () => void) => setConfirm({ message, action });
  const closeConfirm = () => setConfirm(null);
  const confirmOk = () => {
    confirm?.action();
    setConfirm(null);
  };

  const canEditProfile = user !== null && currentUser !== null &&
    (currentUser.id === user.id || currentUser.isAdmin);

  return {
    user,
    stats,
    loading,
    error,
    isEditing,
    draft,
    setDraft,
    confirm,
    canEditProfile,
    canDeleteProfile: canEditProfile,
    startEdit,
    cancelEdit: () => setIsEditing(false),
    confirmSaveEdit: () => askConfirm("Save these changes to the profile?", saveEdit),
    confirmMakeAdmin: () => askConfirm("Make this user an admin?", makeAdmin),
    confirmDeleteUser: () =>
      askConfirm("Are you sure you want to delete this profile? This cannot be undone.", removeUser),
    confirmOk,
    closeConfirm,
  };
}
