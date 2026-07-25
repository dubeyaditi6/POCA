import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { PocaMark } from "./PocaBrand";

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="auth-scene flex min-h-screen flex-col items-center justify-center gap-4 px-4">
        <PocaMark className="h-12 w-12 animate-float" />
        <p className="text-sm font-medium text-poca-700">Loading POCA...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-scene flex min-h-screen flex-col items-center justify-center gap-4 px-4">
        <PocaMark className="h-12 w-12 animate-float" />
        <p className="text-sm font-medium text-poca-700">Loading POCA...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
