import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ApiClientError, forgotPassword } from "../api/client";
import { AuthLayout, Field } from "../components/AuthLayout";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setResetUrl(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await forgotPassword(email.trim());
      setMessage(response.message);
      if (import.meta.env.DEV) {
        setResetUrl(response.resetUrl ?? null);
      }
    } catch (submitError) {
      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to request password reset");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your email and we'll send reset instructions if an account exists."
      footer={
        <p className="text-sm text-slate-600">
          Remembered it?{" "}
          <Link className="font-semibold text-poca-700 hover:text-poca-800 hover:underline" to="/login">
            Back to log in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <Field label="Email">
          <input
            className="input-field"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        {message && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        )}

        {import.meta.env.DEV && resetUrl && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            <p className="font-medium">Local development reset link</p>
            <p className="mt-2 break-all">
              <Link className="font-semibold text-poca-700 hover:underline" to={`/reset-password?token=${new URL(resetUrl).searchParams.get("token") ?? ""}`}>
                Open reset page
              </Link>
            </p>
          </div>
        )}

        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Send reset link"}
        </button>
      </form>
    </AuthLayout>
  );
}
