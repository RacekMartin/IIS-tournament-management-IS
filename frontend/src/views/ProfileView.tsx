import PageHeader from "../layout/PageHeader";

export default function ProfileView() {
  return (
    <>
      <PageHeader
        title="Your profile"
        description="View and edit your personal information."
      />
      <div className="view__body">
        <p className="view__empty">Profile details go here.</p>
      </div>
    </>
  );
}
