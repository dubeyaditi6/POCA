import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PocaBrand } from "./PocaBrand";

type AppShellProps = {
  email?: string;
  onLogout: () => void;
  isLoggingOut?: boolean;
  activeNav?:
    | "dashboard"
    | "documents"
    | "specialists"
    | "appointments"
    | "medications"
    | "opinions"
    | "timeline"
    | "journey";
  children: ReactNode;
};

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", key: "dashboard" },
  { to: "/documents", label: "Documents", key: "documents" },
  { to: "/specialists", label: "Specialists", key: "specialists" },
  { to: "/appointments", label: "Appointments", key: "appointments" },
  { to: "/medications", label: "Medications", key: "medications" },
  { to: "/opinions", label: "Opinions", key: "opinions" },
  { to: "/timeline", label: "Timeline", key: "timeline" },
  { to: "/journey-summary", label: "Journey summary", key: "journey" },
] as const;

export function AppShell({
  email,
  onLogout,
  isLoggingOut = false,
  activeNav,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen mesh-bg">
      <header className="sticky top-0 z-20 border-b border-poca-200/80 bg-poca-50/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 py-3">
            <Link className="shrink-0" to="/dashboard">
              <PocaBrand size="sm" showTagline={false} />
            </Link>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {email && (
                <span className="hidden max-w-[180px] truncate rounded-full bg-poca-100 px-3 py-1.5 text-sm text-poca-800 md:inline-block lg:max-w-[220px]">
                  {email}
                </span>
              )}
              <button className="btn-secondary shrink-0 px-3 py-2" type="button" onClick={onLogout} disabled={isLoggingOut}>
                {isLoggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </div>

          <nav className="flex w-full flex-wrap gap-1 pb-3" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.key} to={item.to} active={activeNav === item.key}>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

function NavLink({
  to,
  active,
  children,
}: {
  to: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? "bg-poca-100 text-poca-800" : "text-slate-600 hover:bg-poca-50 hover:text-poca-900"
      }`}
      to={to}
    >
      {children}
    </Link>
  );
}
