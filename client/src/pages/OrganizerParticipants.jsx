import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./OrganizerParticipants.css";

const API_BASE_URL = "";

function initialsFromName(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase()).join("") || "?";
}

function OrganizerParticipants() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("campusUser") || "null");

  const [stats, setStats] = useState({
    totalParticipants: 0,
    eventsWithRegistrations: 0,
    averageParticipantsPerEvent: 0,
  });
  const [participants, setParticipants] = useState([]);
  const [eventFilterOptions, setEventFilterOptions] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEventId, setSelectedEventId] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (searchTerm.trim()) {
      params.set("search", searchTerm.trim());
    }
    params.set("eventId", selectedEventId);
    return params.toString();
  }, [searchTerm, selectedEventId]);

  async function fetchStats() {
    const response = await fetch(
      `${API_BASE_URL}/api/organizer/participants/stats`,
    );
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Failed to load participant stats");
    }

    setStats(data.stats);
  }

  async function fetchParticipants() {
    const response = await fetch(
      `${API_BASE_URL}/api/organizer/participants?${queryString}`,
    );
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Failed to load participants");
    }

    setParticipants(data.participants || []);
  }

  async function fetchEventsForFilter() {
    const response = await fetch(
      `${API_BASE_URL}/api/organizer/events?status=all`,
    );
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Failed to load events");
    }

    const options = (data.events || []).map((eventItem) => ({
      id: eventItem._id,
      title: eventItem.title,
    }));
    setEventFilterOptions(options);
  }

  async function refreshAll() {
    setError("");
    setIsLoading(true);

    try {
      await Promise.all([
        fetchStats(),
        fetchParticipants(),
        fetchEventsForFilter(),
      ]);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    let ignore = false;

    async function refreshParticipantsOnly() {
      setError("");
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/organizer/participants?${queryString}`,
        );
        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(data.message || "Failed to load participants");
        }

        if (!ignore) {
          setParticipants(data.participants || []);
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError.message);
        }
      }
    }

    refreshParticipantsOnly();

    return () => {
      ignore = true;
    };
  }, [queryString]);

  async function handleRemoveParticipant(registrationId) {
    const shouldDelete = window.confirm(
      "Remove this participant from event registration?",
    );
    if (!shouldDelete) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizer/participants/${registrationId}`,
        {
          method: "DELETE",
        },
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to remove participant");
      }

      await Promise.all([fetchStats(), fetchParticipants()]);
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    navigate("/");
  }

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [],
  );

  return (
    <div className="dashboard-layout participants-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">📚</span>
          <div>
            <h2>Campus Events</h2>
            <p>Organizer</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/organizer/dashboard" className="nav-item">
            <span className="nav-icon">📊</span>
            Dashboard
          </NavLink>
          <NavLink to="/organizer/manage-events" className="nav-item">
            <span className="nav-icon">📅</span>
            Manage Events
          </NavLink>
          <NavLink to="/organizer/participants" className="nav-item active">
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

      <main className="dashboard-main participants-main">
        <header className="dashboard-header">
          <h1>Participant Management</h1>
          <p>View and manage event participants</p>
        </header>

        <section className="participant-stats-grid">
          <article className="participant-stat-card">
            <h3>{stats.totalParticipants}</h3>
            <p>Total Participants</p>
          </article>
          <article className="participant-stat-card">
            <h3>{stats.eventsWithRegistrations}</h3>
            <p>Events with Registrations</p>
          </article>
          <article className="participant-stat-card">
            <h3>{stats.averageParticipantsPerEvent}</h3>
            <p>Avg. Participants per Event</p>
          </article>
        </section>

        <section className="participant-toolbar">
          <div className="search-wrap">
            <span aria-hidden="true" className="toolbar-icon">
              🔎
            </span>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            className="participant-filter"
            value={selectedEventId}
            onChange={(event) => setSelectedEventId(event.target.value)}
          >
            <option value="all">All Events</option>
            {eventFilterOptions.map((eventOption) => (
              <option key={eventOption.id} value={eventOption.id}>
                {eventOption.title}
              </option>
            ))}
          </select>
        </section>

        <section className="participants-table-card">
          {error ? <p className="error-text">{error}</p> : null}
          {isLoading ? (
            <p className="loading-text">Loading participants...</p>
          ) : null}

          {!isLoading ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Email</th>
                    <th>Event Registered</th>
                    <th>Registration Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {participants.map((participant) => (
                    <tr key={participant.registrationId}>
                      <td>
                        <div className="participant-cell">
                          <span className="avatar-badge">
                            {initialsFromName(participant.participantName)}
                          </span>
                          <strong>{participant.participantName}</strong>
                        </div>
                      </td>
                      <td>{participant.participantEmail}</td>
                      <td>{participant.eventTitle || "Event deleted"}</td>
                      <td>
                        {participant.registrationDate
                          ? dateFormatter.format(
                              new Date(participant.registrationDate),
                            )
                          : "N/A"}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() =>
                            handleRemoveParticipant(participant.registrationId)
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!participants.length ? (
                    <tr>
                      <td colSpan={5} className="empty-cell">
                        No participants found for this filter.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}

export default OrganizerParticipants;
