import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth, useLogout } from "./auth/AuthContext";
import RequireAuth from "./auth/RequireAuth";
import BillingScreen from "./screens/BillingScreen";
import CreateInterviewScreen from "./screens/CreateInterviewScreen";
import InterviewSessionScreen from "./screens/InterviewSessionScreen";
import LoginScreen from "./screens/LoginScreen";
import ReviewScreen from "./screens/ReviewScreen";
import SignupScreen from "./screens/SignupScreen";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <AppHeader />

      <main>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/signup" element={<SignupScreen />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <CreateInterviewScreen />
              </RequireAuth>
            }
          />
          <Route
            path="/interview/:id"
            element={
              <RequireAuth>
                <InterviewSessionScreen />
              </RequireAuth>
            }
          />
          <Route
            path="/interview/:id/review"
            element={
              <RequireAuth>
                <ReviewScreen />
              </RequireAuth>
            }
          />
          <Route
            path="/billing"
            element={
              <RequireAuth>
                <BillingScreen />
              </RequireAuth>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function AppHeader() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const logout = useLogout();
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, {
      onSettled: () => navigate("/login"),
    });
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-bold text-gray-900">
          Interview Bot
        </Link>

        <nav className="flex items-center gap-4">
          {isLoading ? (
            <span className="text-sm text-gray-400">…</span>
          ) : isAuthenticated && user ? (
            <>
              <Link
                to="/"
                className="text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                New Interview
              </Link>
              <Link
                to="/billing"
                className="text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                Billing
              </Link>
              <span className="hidden text-sm text-gray-500 sm:inline">
                {user.name?.trim() || user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logout.isPending}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50"
              >
                {logout.isPending ? "Logging out…" : "Log out"}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
