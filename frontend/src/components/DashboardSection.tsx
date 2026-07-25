import type { ReactNode } from "react";
import { Link } from "react-router-dom";

type DashboardSectionProps = {
  title: string;
  description?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  isLoading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  children: ReactNode;
};

export function DashboardSection({
  title,
  description,
  viewAllHref,
  viewAllLabel = "View all",
  isLoading = false,
  error = null,
  isEmpty = false,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}: DashboardSectionProps) {
  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
        </div>
        {viewAllHref && (
          <Link
            className="shrink-0 text-sm font-medium text-poca-700 hover:text-poca-800 hover:underline"
            to={viewAllHref}
          >
            {viewAllLabel}
          </Link>
        )}
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label={`Loading ${title.toLowerCase()}`}>
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-14 animate-pulse rounded-xl bg-poca-100/80" />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-xl border border-poca-200/80 bg-poca-50/80 px-3 py-2 text-sm text-slate-700">{error}</p>
        ) : isEmpty ? (
          <div className="surface-empty">
            <p className="text-sm font-medium text-slate-800">{emptyTitle}</p>
            {emptyDescription && <p className="mt-1 text-sm text-slate-600">{emptyDescription}</p>}
            {emptyAction && <div className="mt-3">{emptyAction}</div>}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
