import PageHeader from "../layout/PageHeader";

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Users"
        description="Find players and teams across the platform."
      />
      <div className="view__body">
        <p className="view__empty">No users to show yet.</p>
      </div>
    </>
  );
}
