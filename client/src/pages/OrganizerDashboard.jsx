import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./OrganizerDashboard.css";

const API_BASE_URL = "";

function OrganizerDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("campusUser") || "null");
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [statsRes, eventsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/organizer/dashboard/stats`),
          fetch(`${API_BASE_URL}/api/organizer/dashboard/upcoming-events`),
        ]);

        const statsData = await statsRes.json();
        const eventsData = await eventsRes.json();

        if (!statsData.ok || !eventsData.ok) {
          throw new Error("Failed to load dashboard data");
        }

        setStats(statsData.stats);
        setEvents(eventsData.events);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  function handleLogout() {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    navigate("/");
  }

  if (loading) {
    return (
      <div className="dashboard-layout">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-icon">📚</span>
            <div>
              <h2>Campus Events</h2>
              <p>Organizer</p>
            </div>
          </div>
        </aside>
        <main className="dashboard-main">
          <p className="loading-text">Loading dashboard...</p>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-layout">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-icon">📚</span>
            <div>
              <h2>Campus Events</h2>
              <p>Organizer</p>
            </div>
          </div>
        </aside>
        <main className="dashboard-main">
          <p className="error-text">Error: {error}</p>
        </main>
      </div>
    );
  }

  const dateFormat = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">📚</span>
          <div>
            <h2>Campus Events</h2>
            <p>Organizer</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/organizer/dashboard"
            className="nav-item active"
            aria-current="page"
          >
            <span className="nav-icon">📊</span>
            Dashboard
          </NavLink>
          <NavLink to="/organizer/manage-events" className="nav-item">
            <span className="nav-icon">📅</span>
            Manage Events
          </NavLink>
          <NavLink to="/organizer/participants" className="nav-item">
            <span className="nav-icon">👥</span>
            Participants
          </NavLink>
          <NavLink to="/organizer/notifications" className="nav-item">
            <span className="nav-icon">🔔</span>
            Notifications
          </NavLink>
          <a href="#reports" className="nav-item">
            <span className="nav-icon">📈</span>
            Reports
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <p className="user-name">{user?.name || "Admin User"}</p>
            <p className="user-email">{user?.email || "admin@example.com"}</p>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Manage your campus events and track participation</p>
          </div>
        </header>

        <section className="stats-grid">
          <article className="stat-card">
            <div className="stat-icon">📅</div>
            <div className="stat-content">
              <div className="stat-value">{stats.totalEvents}</div>
              <div className="stat-label">Total Events</div>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon">✨</div>
            <div className="stat-content">
              <div className="stat-value">{stats.activeEvents}</div>
              <div className="stat-label">Active Events</div>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon">✓</div>
            <div className="stat-content">
              <div className="stat-value">{stats.pastEvents}</div>
              <div className="stat-label">Past Events</div>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <div className="stat-value">{stats.totalParticipants}</div>
              <div className="stat-label">Total Participants</div>
            </div>
          </article>
        </section>

        <section className="upcoming-section">
          <div className="section-header">
            <h2>Upcoming Events</h2>
            <a href="#view-all" className="view-all-link">
              View all
            </a>
          </div>

          <div className="events-container">
            {events && events.length > 0 ? (
              events.map((event) => (
                <article key={event._id} className="event-card">
                  <div className="event-header">
                    <h3>{event.title}</h3>
                    <span className="event-badge active">Active</span>
                  </div>

                  <p className="event-description">{event.description}</p>

                  <div className="event-details">
                    <div className="detail-item">
                      <span className="detail-label">Date & Time</span>
                      <span className="detail-value">
                        {dateFormat.format(new Date(event.date))} • {event.time}
                      </span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Venue</span>
                      <span className="detail-value">
                        {event.venue?.name || "TBA"} • {event.venue?.location}
                      </span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Category</span>
                      <span className="detail-value">{event.category}</span>
                    </div>
                  </div>

                  <div className="event-footer">
                    <div className="registered-info">
                      <span className="registered-label">Registered</span>
                      <span className="registered-count">
                        {event.registeredCount} / {event.maxParticipants}
                      </span>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <p className="no-events">No upcoming events scheduled.</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default OrganizerDashboard;
