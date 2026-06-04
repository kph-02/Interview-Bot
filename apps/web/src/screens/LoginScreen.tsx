import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, type Location } from "react-router-dom";
import { ApiError } from "../lib/api";
import { useLogin } from "../auth/AuthContext";
import AuthLayout, { AuthField } from "../components/AuthLayout";

export default function LoginScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const from =
    (location.state as { from?: Location } | null)?.from?.pathname ?? "/";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setValidationError("Email is required.");
      return;
    }
    if (!password) {
      setValidationError("Password is required.");
      return;
    }
    setValidationError(null);
    login.mutate(
      { email: email.trim(), password },
      { onSuccess: () => navigate(from, { replace: true }) },
    );
  }

  const errorMessage =
    validationError ??
    (login.error
      ? login.error instanceof ApiError
        ? login.error.message
        : "Unable to log in. Please try again."
      : null);

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue your interview prep."
      footer={
        <p className="text-sm text-gray-600">
          Don&apos;t have an account?{" "}
          <Link
            to="/signup"
            state={location.state}
            className="font-medium text-blue-600 hover:text-blue-800"
          >
            Sign up
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <AuthField label="Email">
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="you@example.com"
          />
        </AuthField>

        <AuthField label="Password">
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Your password"
          />
        </AuthField>

        {errorMessage && (
          <p
            role="alert"
            className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {login.isPending ? "Logging in..." : "Log in"}
        </button>
      </form>
    </AuthLayout>
  );
}
