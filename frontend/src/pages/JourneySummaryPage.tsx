import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiClientError } from "../api/client";
import { downloadJourneySummaryPdf, getJourneySummary, type JourneySummary } from "../api/journeySummary";
import { useAuth } from "../auth/AuthContext";
import { AppShell } from "../components/AppShell";
import { BackToDashboardLink } from "../components/BackToDashboardLink";
import { JourneySummaryDocument } from "../components/JourneySummaryDocument";

export function JourneySummaryPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<JourneySummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    getJourneySummary()
      .then(setSummary)
      .catch((loadError) => {
        setSummary(null);
        if (loadError instanceof ApiClientError) {
          if (loadError.status === 401) {
            setError("Your session expired. Log out and sign in again.");
          } else if (loadError.status >= 500) {
            setError("Unable to load journey summary right now. Refresh the page or log out and back in.");
          } else {
            setError(loadError.message);
          }
        } else {
          setError("Unable to load journey summary");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  async function handleDownloadPdf() {
    setIsExporting(true);
    setExportError(null);

    try {
      await downloadJourneySummaryPdf();
    } catch {
      setExportError("Unable to download PDF. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <AppShell email={user?.email} onLogout={handleLogout} isLoggingOut={isLoggingOut} activeNav="journey">
      <div className="journey-page-controls surface-card p-5 sm:p-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-poca-700">Summary</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Patient journey summary</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Review this patient-organized summary before printing or downloading. It includes only information already
            stored in POCA.
          </p>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        {!isLoading && summary && (
          <>
            <label className="mt-5 flex items-start gap-3 rounded-xl border border-poca-200/80 bg-poca-50/70 p-4 text-sm text-slate-700">
              <input
                className="mt-1"
                type="checkbox"
                checked={hasReviewed}
                onChange={(event) => setHasReviewed(event.target.checked)}
              />
              <span>
                I have reviewed this summary and understand it is patient-organized information, not an official
                medical record or medical advice.
              </span>
            </label>

            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn-primary sm:w-auto" type="button" disabled={!hasReviewed} onClick={handlePrint}>
                Print summary
              </button>
              <button
                className="btn-secondary"
                type="button"
                disabled={!hasReviewed || isExporting}
                onClick={() => void handleDownloadPdf()}
              >
                {isExporting ? "Preparing PDF..." : "Download PDF"}
              </button>
            </div>

            {exportError && (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {exportError}
              </p>
            )}
          </>
        )}
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl bg-poca-100/80" />
          ))}
        </div>
      ) : summary ? (
        <div className="mt-6">
          <JourneySummaryDocument summary={summary} />
        </div>
      ) : null}

      <BackToDashboardLink />
    </AppShell>
  );
}
