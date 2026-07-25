import { Link } from "react-router-dom";

export function BackToDashboardLink() {
  return (
    <p className="mt-8 text-center text-sm text-slate-500">
      <Link className="font-medium text-poca-700 hover:text-poca-800 hover:underline" to="/dashboard">
        Back to dashboard
      </Link>
    </p>
  );
}
