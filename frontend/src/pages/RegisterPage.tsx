import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { type AccountHolderType, useAuth } from "../auth/AuthContext";
import { ApiClientError } from "../api/client";
import { AuthLayout, Field } from "../components/AuthLayout";

const ACCOUNT_TYPES: { value: AccountHolderType; label: string; description: string }[] = [
  { value: "PATIENT", label: "Patient", description: "I'm managing my own care." },
  { value: "CAREGIVER", label: "Caregiver", description: "I'm supporting someone else's care." },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountHolderType, setAccountHolderType] = useState<AccountHolderType>("PATIENT");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);

    try {
      await register(email.trim(), password, accountHolderType);
      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError instanceof ApiClientError ? submitError.message : "Unable to register");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create account"
      subtitle="Join POCA as a patient or caregiver — one account, one care profile."
      footer={
        <p className="text-sm text-slate-600">
          Already have an account?{" "}
          <Link className="font-semibold text-poca-700 hover:text-poca-800 hover:underline" to="/login">
            Log in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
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

        <fieldset className="space-y-2">
          <legend className="mb-1.5 block text-sm font-medium text-slate-700">I am registering as</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ACCOUNT_TYPES.map((option) => {
              const selected = accountHolderType === option.value;

              return (
                <label
                  key={option.value}
                  className={`cursor-pointer rounded-xl border p-3 transition ${
                    selected
                      ? "border-poca-500 bg-poca-50 shadow-[0_0_0_1px_rgba(13,148,136,0.15)]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="accountHolderType"
                    value={option.value}
                    checked={selected}
                    onChange={() => setAccountHolderType(option.value)}
                    disabled={isSubmitting}
                  />
                  <span className="block text-sm font-semibold text-slate-900">{option.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{option.description}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Field label="Password">
          <input
            className="input-field"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Confirm password">
          <input
            className="input-field"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={isSubmitting}
          />
        </Field>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
