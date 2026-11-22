import { useNavigate } from "react-router-dom";
import PageHeader from "../layout/PageHeader";
import UserFilters from "../components/users/UserFilters.js";
import UserCard from "../components/users/UserCard.js";
import { useUsersViewModel } from "../viewmodels/useUsersViewModel.js";
import "./pages.css";

export default function UsersPage() {
  const vm = useUsersViewModel();
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Users"
        description="Find registerd users across the IS."
      />

      <div className="view__body">
        <UserFilters
          search={vm.search}
          onSearchChange={vm.setSearch}
          role={vm.role}
          onRoleChange={vm.setRole}
        />

        {vm.error && <p className="view__empty" role="alert">{vm.error}</p>}
        {!vm.error && vm.users.length === 0 && (
          <p className="view__empty">No users found.</p>
        )}

        {vm.users.length > 0 && (
          <div className="user-grid">
            {vm.users.map((user) => (
              <UserCard
                key={user.id}
                user={user}
                onOpen={() => navigate("/profile/" + user.id)}
              />
            ))}
         </div>
         )}
      </div>
    </div>
  );
}