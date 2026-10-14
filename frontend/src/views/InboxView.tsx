import PageHeader from "../layout/PageHeader";

export default function InboxView() {
  return (
    <>
      <PageHeader
        title="Inbox"
        description="Messages and notifications about your tournaments and teams."
      />
      <div className="view__body">
        <p className="view__empty">Your inbox is empty.</p>
      </div>
    </>
  );
}
