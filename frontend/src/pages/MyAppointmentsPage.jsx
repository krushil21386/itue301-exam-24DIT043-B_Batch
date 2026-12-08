import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const fetchAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/appointments/my');
        if (active) {
          setAppointments(data.appointments || []);
        }
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAppointments();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${appointmentNo}/cancel`);
      setAppointments((prev) =>
        prev.map((appt) =>
          appt.appointmentNo === appointmentNo ? data.appointment : appt
        )
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">Track and filter your upcoming and past clinic visits.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + New Booking
        </Link>
      </div>

      {!loading && !error && appointments.length > 0 && (
        <div className="filters-bar">
          <div className="filter-group">
            <label htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="visitTypeFilter">Visit Type</label>
            <select
              id="visitTypeFilter"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              {VISIT_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Loading your appointments...</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="card empty-box">
          <p>
            {appointments.length === 0
              ? 'You have no appointments yet.'
              : 'No appointments match the selected filters.'}
          </p>
          {appointments.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book Your First Appointment
            </Link>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Unknown Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
