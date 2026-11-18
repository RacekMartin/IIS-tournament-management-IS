import PageHeader from "../layout/PageHeader";

export default function MatchesPage() {
  return (
    <>
      <PageHeader
        title="My matches"
        description="Upcoming and past matches you are involved in."
      />
      <div className="view__body">
        <p className="view__empty">You have no matches yet.</p>
      </div>
    </>
  );
}
