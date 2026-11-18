import PageHeader from "../layout/PageHeader";

export default function TournamentsPage() {
  return (
    <>
      <PageHeader
        title="Tournaments"
        description="Browse, create, and manage tournaments."
      />
      <div className="view__body">
        <p className="view__empty">No tournaments to show yet.</p>
      </div>
    </>
  );
}
