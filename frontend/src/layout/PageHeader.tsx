import type { ReactNode } from "react";
import "./layout.css";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
};

/** Optional header band for the top of a page rendered inside the view area. */
export default function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <div className="view__hero">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}
