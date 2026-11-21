import PageHeader from "../layout/PageHeader";
import UserFilters from "../components/users/UserFilters.js";
import UserCard from "../components/users/UserCard.js";
import type { User } from "../models/user.js";
import "./pages.css";

// TEMPORARY sample data, only to see the design. The viewmodel will replace it.
const sampleUsers: User[] = [
  { id: 1, firstName: "Alex", lastName: "Morgan", email: "alex.morgan@example.test", isAdmin: true },
  { id: 2, firstName: "Sam", lastName: "Rivera", email: "sam.rivera@example.test" },
  { id: 3, firstName: "Taylor", lastName: "Brooks", email: "taylor.brooks@example.test" },
  { id: 4, firstName: "Jamie", lastName: "Novak", email: "jamie.novak@example.test" },
  { id: 5, firstName: "Casey", lastName: "Novak", email: "casey.novak@example.test" },
  { id: 6, firstName: "Martin", lastName: "Raček", email: "martin.racek@example.test" },
  { id: 7, firstName: "Adam", lastName: "Ivan", email: "adam.ivan@example.test" },
  { id: 8, firstName: "Matej", lastName: "Turcin", email: "matej.turcin@example.test" },
  { id: 9, firstName: "Alexandrovich", lastName: "Wolfeschlegelsteinhausen", email: "long.name@example.test" },
];

export default function UsersPage() {
  return (
    <div>
      <PageHeader
        title="Users"
        description="Find registerd users across the IS."
      />

      <div className="view__body">
        <UserFilters />

        {sampleUsers.length === 0 ? (
          <p className="view__empty">No users to show yet.</p>
        ) : (
          <div className="user-grid">
            {sampleUsers.map((user) => (
              <UserCard key={user.id} user={user} onOpen={() => {}} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}