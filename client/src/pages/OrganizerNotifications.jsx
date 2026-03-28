import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./OrganizerNotifications.css";

const API_BASE_URL = "";

function OrganizerNotifications() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("campusUser") || "null");

  const [events, setEvents] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    targetType: "all",
    eventId: "",
    message: "",
  });

  const infoText = useMemo(() => {
    if (form.targetType === "all") {
      return "This notification will be sent to all registered participants.";
    }

    const selectedEvent = events.find(
      (eventItem) => eventItem._id === form.eventId,
    );
    if (selectedEvent) {
      return `This notification will be sent to participants of ${selectedEvent.title}.`;
    }

    return "Select an event to target participants.";
  }, [form.targetType, form.eventId, events]);

  async function fetchEvents() {
    const response = await fetch(
      `${API_BASE_URL}/api/organizer/events?status=all`,
    );
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Failed to load events");
    }

    setEvents(data.events || []);
  }

  async function fetchRecentNotifications() {
    const response = await fetch(
      `${API_BASE_URL}/api/organizer/notifications/recent?limit=8`,
    );
    const data = await response.json();

    if (!response.ok || !data.ok) {
      throw new Error(data.message || "Failed to load recent notifications");
    }

    setRecentNotifications(data.notifications || []);
  }

  async function refreshPageData() {
    setError("");
    setIsLoading(true);

    try {
      await Promise.all([fetchEvents(), fetchRecentNotifications()]);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    refreshPageData();
  }, []);

  async function handleSendNotification(event) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!form.title.trim() || !form.message.trim()) {
      setError("Notification title and message are required");
      return;
    }

    if (form.targetType === "event" && !form.eventId) {
      setError("Please select an event for targeted notification");
      return;
    }

    setIsSending(true);

    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        targetType: form.targetType,
        eventId: form.targetType === "event" ? form.eventId : undefined,
        createdBy: user?.id,
      };

      const response = await fetch(
        `${API_BASE_URL}/api/organizer/notifications/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to send notification");
      }

      setSuccessMessage(
        `Notification sent to ${data.recipients} participant(s).`,
      );
      setForm({
        title: "",
        targetType: "all",
        eventId: "",
        message: "",
      });

      await fetchRecentNotifications();
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setIsSending(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    navigate("/");
  }

  const shortDateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }),
    [],
  );

  return (
    <div className="dashboard-layout notifications-layout">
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
          <NavLink to="/organizer/participants" className="nav-item">
            <span className="nav-icon">👥</span>
            Participants
          </NavLink>
          <NavLink to="/organizer/notifications" className="nav-item active">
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

      <main className="dashboard-main notifications-main">
        <header className="dashboard-header">
          <h1>Notifications</h1>
          <p>Send notifications to participants</p>
        </header>

        {error ? <p className="error-text">{error}</p> : null}
        {successMessage ? (
          <p className="success-text">{successMessage}</p>
        ) : null}

        <section className="notifications-grid">
          <section className="compose-card">
            <h2>Compose Notification</h2>

            <form onSubmit={handleSendNotification} className="compose-form">
              <label>
                Notification Title
                <input
                  type="text"
                  placeholder="Enter notification title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, title: event.target.value }))
                  }
                  required
                />
              </label>

              <label>
                Select Event
                <select
                  value={form.targetType === "all" ? "all" : form.eventId}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "all") {
                      setForm((prev) => ({
                        ...prev,
                        targetType: "all",
                        eventId: "",
                      }));
                    } else {
                      setForm((prev) => ({
                        ...prev,
                        targetType: "event",
                        eventId: value,
                      }));
                    }
                  }}
                  disabled={isLoading}
                >
                  <option value="all">Broadcast to All</option>
                  {events.map((eventItem) => (
                    <option key={eventItem._id} value={eventItem._id}>
                      {eventItem.title}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Message
                <textarea
                  placeholder="Write your notification message..."
                  rows={5}
                  value={form.message}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      message: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <div className="notification-hint">{infoText}</div>

              <button
                className="primary-btn"
                type="submit"
                disabled={isSending || isLoading}
              >
                {isSending ? "Sending..." : "Send Notification"}
              </button>
            </form>
          </section>

          <section className="recent-card">
            <h2>Recent Notifications</h2>

            <div className="recent-list">
              {recentNotifications.map((notification) => (
                <article key={notification._id} className="recent-item">
                  <div className="recent-header-row">
                    <h3>{notification.title}</h3>
                    <span>
                      {notification.createdAt
                        ? shortDateFormatter.format(
                            new Date(notification.createdAt),
                          )
                        : ""}
                    </span>
                  </div>
                  <p>{notification.message}</p>
                  <div className="recent-meta">
                    <span>
                      {notification.eventTitle ||
                        (notification.targetType === "event"
                          ? "Specific Event"
                          : "Broadcast to All")}
                    </span>
                    <span>{notification.recipients} recipient(s)</span>
                  </div>
                </article>
              ))}

              {!recentNotifications.length ? (
                <p className="empty-state">No recent notifications found.</p>
              ) : null}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default OrganizerNotifications;
