import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { Pencil, Save, ShieldCheck, Trash2, Undo2 } from "lucide-react";
import { Button, IconButton, LinkButton, ConfirmModal } from "../components/ui.js";
import "./pages.css";
import type { CurrentUser } from "../models/user.js";
import { useProfileViewModel } from "../viewmodels/useProfileViewModel.js";

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { currentUser } = useOutletContext<{ currentUser: CurrentUser | null }>();
  const navigate = useNavigate();
  const vm = useProfileViewModel(userId, currentUser);

  if (vm.loading) return <p className="view__empty">Loading…</p>;
  if (vm.error) return <p className="view__empty">{vm.error}</p>;
  if (!vm.user) return <p className="view__empty">User not found.</p>;

  const user = vm.user;

  return (
    <div className="view__body">
      <div className="user__top">
        <div className="user__fields">
          <div className="title-row">
            {vm.isEditing ? (
              <>
                <IconButton icon={Save} label="Save changes" size="sm" onClick={vm.confirmSaveEdit} />
                <IconButton icon={Undo2} label="Undo changes" size="sm" onClick={vm.cancelEdit} />
              </>
            ) : (
              <>
                <h1>
                  {user.firstName} {user.lastName}
                  {user.isDeleted ? " - Deleted" : ""}
                </h1>
                {vm.canEditProfile && !user.isDeleted && (
                  <IconButton icon={Pencil} label="Edit user" size="sm" onClick={vm.startEdit} />
                )}
              </>
            )}
          </div>

          {vm.isEditing ? (
            <>
              <input
                className="user__input"
                type="text"
                value={vm.draft.firstName}
                placeholder="First name"
                aria-label="First name"
                onChange={(event) => vm.setDraft((draft) => ({ ...draft, firstName: event.target.value }))}
              />
              <input
                className="user__input"
                type="text"
                value={vm.draft.lastName}
                placeholder="Last name"
                aria-label="Last name"
                onChange={(event) => vm.setDraft((draft) => ({ ...draft, lastName: event.target.value }))}
              />
              <input
                className="user__input"
                type="email"
                value={vm.draft.email}
                placeholder="Email"
                aria-label="Email"
                onChange={(event) => vm.setDraft((draft) => ({ ...draft, email: event.target.value }))}
              />
            </>
          ) : (
            <div className="user__email">{user.email}</div>
          )}
        </div>

        <div className="actions">
          {currentUser?.isAdmin && !user.isAdmin && !user.isDeleted && (
            <Button icon={ShieldCheck} onClick={vm.confirmMakeAdmin}>Make admin</Button>
          )}
          {vm.canDeleteProfile && !user.isDeleted && (
            <IconButton icon={Trash2} onClick={vm.confirmDeleteUser} label="Delete user" />
          )}
        </div>
      </div>

      <section className="user__stats">
        <h2>Stats</h2>
        {vm.stats.length === 0 ? (
          <p className="view__empty">No stats yet.</p>
        ) : (
          <ul className="list">
            {vm.stats.map((stat) => (
              <li key={stat.tournamentId} className="stat">
                <LinkButton onClick={() => navigate("/tournaments/" + stat.tournamentId)}>
                  {stat.tournamentName}
                </LinkButton>
                <span className="stat__pos">
                  {stat.position != null ? `Pos. ${stat.position}` : "Unranked"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmModal
        open={vm.confirm !== null}
        message={vm.confirm?.message ?? ""}
        onConfirm={vm.confirmOk}
        onClose={vm.closeConfirm}
      />
    </div>
  );
}
