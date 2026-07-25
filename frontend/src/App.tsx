import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { JourneySummaryPage } from "./pages/JourneySummaryPage";
import { LoginPage } from "./pages/LoginPage";
import { OpinionsPage } from "./pages/OpinionsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { MedicationsPage } from "./pages/MedicationsPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { SpecialistsPage } from "./pages/SpecialistsPage";
import { TimelinePage } from "./pages/TimelinePage";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/specialists" element={<SpecialistsPage />} />
        <Route path="/appointments" element={<AppointmentsPage />} />
        <Route path="/medications" element={<MedicationsPage />} />
        <Route path="/opinions" element={<OpinionsPage />} />
        <Route path="/timeline" element={<TimelinePage />} />
        <Route path="/journey-summary" element={<JourneySummaryPage />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
