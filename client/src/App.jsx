import { useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import "./App.css";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import OrganizerManageEvents from "./pages/OrganizerManageEvents";
import OrganizerParticipants from "./pages/OrganizerParticipants";
import OrganizerNotifications from "./pages/OrganizerNotifications";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = useMemo(
    () => email.trim() && password.trim(),
    [email, password],
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Unable to login. Please try again.");
      }

      localStorage.setItem("campusToken", data.token);
      localStorage.setItem("campusUser", JSON.stringify(data.user));

      navigate(data.redirectTo || "/student/dashboard");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-hero" aria-label="Platform introduction">
        <div className="brand-row">
          <span className="brand-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              role="img"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 3 1.8 8.4 12 13.8l8.7-4.6V16h1.5V8.3L12 3Zm-7.1 8v4.4c0 1.5 3.3 3.3 7.1 3.3s7.1-1.8 7.1-3.3V11L12 14.7 4.9 11Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <h1 className="brand-title">Campus Events</h1>
        </div>

        <div className="hero-copy">
          <h2>Discover &amp; Join Campus Events</h2>
          <p>
            Connect with your campus community through engaging events,
            workshops, and activities.
          </p>
        </div>

        <div className="hero-stats">
          <article className="stat-card">
            <div className="stat-icon" aria-hidden="true">
              🎓
            </div>
            <div>
              <h3>500+ Events</h3>
              <p>Hosted every semester</p>
            </div>
          </article>
          <article className="stat-card">
            <div className="stat-icon" aria-hidden="true">
              👥
            </div>
            <div>
              <h3>10,000+ Students</h3>
              <p>Active participants</p>
            </div>
          </article>
        </div>
      </section>

      <section className="auth-panel" aria-label="Sign in form">
        <form className="auth-card" onSubmit={handleSubmit}>
          <header>
            <h2>Welcome Back</h2>
            <p>Sign in to your account</p>
          </header>

          <fieldset className="role-switcher">
            <legend>I am a</legend>
            <button
              type="button"
              className={role === "student" ? "role-btn active" : "role-btn"}
              onClick={() => setRole("student")}
            >
              Student
            </button>
            <button
              type="button"
              className={role === "organizer" ? "role-btn active" : "role-btn"}
              onClick={() => setRole("organizer")}
            >
              Organizer
            </button>
          </fieldset>

          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />

          {error ? <p className="error-msg">{error}</p> : null}

          <button
            className="submit-btn"
            type="submit"
            disabled={!canSubmit || isLoading}
          >
            {isLoading ? "Signing In..." : "Sign In"}
          </button>

          <p className="signup-text">
            Don&apos;t have an account? <a href="#">Sign up</a>
          </p>
        </form>

        <p className="demo-credentials">
          Demo: Student <strong>shourya@example.com</strong> or Organizer
          <strong> organizer@example.com</strong> with password{" "}
          <strong>Password@123</strong>
        </p>
      </section>
    </main>
  );
}

function DashboardStub({ role }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("campusUser") || "null");

  return (
    <main className="dashboard-shell">
      <section className="dashboard-card">
        <p className="dashboard-chip">{role.toUpperCase()} DASHBOARD</p>
        <h2>
          {role === "student" ? "Student" : "Organizer"} dashboard coming next
        </h2>
        <p>
          Logged in as <strong>{user?.name || "Unknown User"}</strong> (
          {user?.email || "N/A"})
        </p>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem("campusToken");
            localStorage.removeItem("campusUser");
            navigate("/");
          }}
        >
          Log out
        </button>
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route
        path="/student/dashboard"
        element={<DashboardStub role="student" />}
      />
      <Route path="/organizer/dashboard" element={<OrganizerDashboard />} />
      <Route
        path="/organizer/manage-events"
        element={<OrganizerManageEvents />}
      />
      <Route
        path="/organizer/participants"
        element={<OrganizerParticipants />}
      />
      <Route
        path="/organizer/notifications"
        element={<OrganizerNotifications />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
