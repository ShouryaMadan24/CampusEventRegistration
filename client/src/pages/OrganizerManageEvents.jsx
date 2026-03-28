import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "./OrganizerManageEvents.css";

const API_BASE_URL = "";

const CATEGORY_OPTIONS = [
  "Technology",
  "Career",
  "Arts",
  "Technical",
  "Entrepreneurship",
  "Workshop",
  "Sports",
  "Cultural",
];

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "upcoming", label: "Upcoming" },
  { value: "ongoing", label: "Active" },
  { value: "completed", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

function emptyEventForm() {
  return {
    title: "",
    description: "",
    date: "",
    time: "",
    category: "Technology",
    maxParticipants: 100,
    location: "",
    publishNow: false,
    status: "upcoming",
  };
}

function toInputDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function statusClassName(status) {
  if (status === "ongoing") return "status-pill active";
  if (status === "completed") return "status-pill past";
  if (status === "cancelled") return "status-pill cancelled";
  return "status-pill upcoming";
}

function statusLabel(status) {
  if (status === "ongoing") return "Active";
  if (status === "completed") return "Past";
  if (status === "cancelled") return "Cancelled";
  return "Upcoming";
}

function OrganizerManageEvents() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("campusUser") || "null");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [editingEventId, setEditingEventId] = useState("");
  const [eventForm, setEventForm] = useState(emptyEventForm());

  const [viewingEvent, setViewingEvent] = useState(null);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("search", searchTerm.trim());
    params.set("status", statusFilter);
    return params.toString();
  }, [searchTerm, statusFilter]);

  async function fetchEvents() {
    setIsLoading(true);
    setLoadError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizer/events?${queryString}`,
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to load events");
      }

      setEvents(data.events || []);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchEvents();
  }, [queryString]);

  function handleLogout() {
    localStorage.removeItem("campusToken");
    localStorage.removeItem("campusUser");
    navigate("/");
  }

  function openCreateModal() {
    setEditingEventId("");
    setSubmitError("");
    setEventForm(emptyEventForm());
    setIsFormOpen(true);
  }

  function openEditModal(eventItem) {
    setEditingEventId(eventItem._id);
    setSubmitError("");
    setEventForm({
      title: eventItem.title || "",
      description: eventItem.description || "",
      date: toInputDate(eventItem.date),
      time: eventItem.time || "",
      category: eventItem.category || "Technology",
      maxParticipants: eventItem.maxParticipants || 100,
      location: eventItem.venue?.name || eventItem.venue?.location || "",
      publishNow: eventItem.status === "ongoing",
      status: eventItem.status || "upcoming",
    });
    setIsFormOpen(true);
  }

  async function handleViewEvent(eventId) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizer/events/${eventId}`,
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to fetch event details");
      }

      setViewingEvent(data.event);
    } catch (error) {
      setLoadError(error.message);
    }
  }

  async function handleDeleteEvent(eventId) {
    const shouldDelete = window.confirm("Delete this event permanently?");
    if (!shouldDelete) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/organizer/events/${eventId}`,
        {
          method: "DELETE",
        },
      );
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to delete event");
      }

      await fetchEvents();
    } catch (error) {
      setLoadError(error.message);
    }
  }

  async function handleSubmitForm(event) {
    event.preventDefault();
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const payload = {
        ...eventForm,
        maxParticipants: Number(eventForm.maxParticipants),
        createdBy: user?.id,
      };

      if (editingEventId && !payload.publishNow) {
        payload.status = eventForm.status;
      }

      if (payload.publishNow) {
        payload.status = "ongoing";
      }

      const url = editingEventId
        ? `${API_BASE_URL}/api/organizer/events/${editingEventId}`
        : `${API_BASE_URL}/api/organizer/events`;

      const response = await fetch(url, {
        method: editingEventId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Failed to save event");
      }

      setIsFormOpen(false);
      setEditingEventId("");
      setEventForm(emptyEventForm());
      await fetchEvents();
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setIsSubmitting(false);
    }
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

  const isEditing = Boolean(editingEventId);

  return (
    <div className="dashboard-layout manage-events-layout">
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
          <NavLink to="/organizer/manage-events" className="nav-item active">
            <span className="nav-icon">🗓️</span>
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

      <main className="dashboard-main manage-events-main">
        <header className="dashboard-header">
          <h1>Manage Events</h1>
          <p>Create, edit, and manage all campus events</p>
        </header>

        <section className="event-toolbar">
          <div className="search-wrap">
            <span aria-hidden="true" className="toolbar-icon">
              🔎
            </span>
            <input
              type="text"
              placeholder="Search events by title or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            className="primary-btn"
            onClick={openCreateModal}
            type="button"
          >
            + Create Event
          </button>
        </section>

        <section className="events-table-card">
          {loadError ? <p className="error-text">{loadError}</p> : null}
          {isLoading ? <p className="loading-text">Loading events...</p> : null}

          {!isLoading ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date &amp; Time</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Registered</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((eventItem) => (
                    <tr key={eventItem._id}>
                      <td>
                        <div className="event-title-cell">
                          <h3>{eventItem.title}</h3>
                          <p>{eventItem.description}</p>
                        </div>
                      </td>
                      <td>
                        <span className="cell-block">
                          {dateFormatter.format(new Date(eventItem.date))}
                        </span>
                        <span className="cell-sub">{eventItem.time}</span>
                      </td>
                      <td>{eventItem.category}</td>
                      <td>
                        {eventItem.venue?.name ||
                          eventItem.venue?.location ||
                          "TBA"}
                      </td>
                      <td>
                        <span className="registered-chip">
                          {eventItem.registeredCount}/
                          {eventItem.maxParticipants}
                        </span>
                      </td>
                      <td>
                        <span className={statusClassName(eventItem.status)}>
                          {statusLabel(eventItem.status)}
                        </span>
                      </td>
                      <td>
                        <div className="actions-wrap">
                          <button
                            type="button"
                            onClick={() => handleViewEvent(eventItem._id)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(eventItem)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="danger-btn"
                            onClick={() => handleDeleteEvent(eventItem._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!events.length ? (
                    <tr>
                      <td colSpan={7} className="empty-cell">
                        No events found for this filter.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </main>

      {isFormOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <section className="event-modal">
            <header>
              <h2>{isEditing ? "Edit Event" : "Create New Event"}</h2>
            </header>

            <form onSubmit={handleSubmitForm} className="event-form">
              <label>
                Event Title
                <input
                  type="text"
                  value={eventForm.title}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="Enter event title"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={eventForm.description}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe your event"
                  rows={4}
                  required
                />
              </label>

              <div className="form-grid two-col">
                <label>
                  Date
                  <input
                    type="date"
                    value={eventForm.date}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, date: e.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Time
                  <input
                    type="text"
                    value={eventForm.time}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, time: e.target.value }))
                    }
                    placeholder="09:00 AM"
                    required
                  />
                </label>
              </div>

              <div className="form-grid two-col">
                <label>
                  Category
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, category: e.target.value }))
                    }
                  >
                    {CATEGORY_OPTIONS.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Capacity
                  <input
                    type="number"
                    min={1}
                    value={eventForm.maxParticipants}
                    onChange={(e) =>
                      setEventForm((p) => ({
                        ...p,
                        maxParticipants: Number(e.target.value),
                      }))
                    }
                    required
                  />
                </label>
              </div>

              <label>
                Location
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, location: e.target.value }))
                  }
                  placeholder="Main Auditorium"
                  required
                />
              </label>

              {isEditing ? (
                <label>
                  Status
                  <select
                    value={eventForm.status}
                    onChange={(e) =>
                      setEventForm((p) => ({ ...p, status: e.target.value }))
                    }
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Active</option>
                    <option value="completed">Past</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
              ) : null}

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={eventForm.publishNow}
                  onChange={(e) =>
                    setEventForm((p) => ({
                      ...p,
                      publishNow: e.target.checked,
                    }))
                  }
                />
                Publish event immediately (set to Active status)
              </label>

              {submitError ? <p className="error-text">{submitError}</p> : null}

              <footer className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Saving..."
                    : isEditing
                      ? "Save Changes"
                      : "Create Event"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}

      {viewingEvent ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <section className="event-modal view-modal">
            <header>
              <h2>{viewingEvent.title}</h2>
            </header>

            <div className="view-grid">
              <p>
                <strong>Description:</strong> {viewingEvent.description}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {dateFormatter.format(new Date(viewingEvent.date))}
              </p>
              <p>
                <strong>Time:</strong> {viewingEvent.time}
              </p>
              <p>
                <strong>Category:</strong> {viewingEvent.category}
              </p>
              <p>
                <strong>Location:</strong>{" "}
                {viewingEvent.venue?.name || viewingEvent.venue?.location}
              </p>
              <p>
                <strong>Registered:</strong> {viewingEvent.registeredCount}/
                {viewingEvent.maxParticipants}
              </p>
              <p>
                <strong>Status:</strong> {statusLabel(viewingEvent.status)}
              </p>
            </div>

            <footer className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setViewingEvent(null)}
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default OrganizerManageEvents;
