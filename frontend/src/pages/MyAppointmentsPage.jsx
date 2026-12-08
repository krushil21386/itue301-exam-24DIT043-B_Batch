import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import AppointmentCard from '../components/AppointmentCard';

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/appointments/my');
      setAppointments(data.appointments || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (appointmentNo) => {
    try {
      const { data } = await api.patch(`/appointments/${appointmentNo}/cancel`);
      setAppointments((prev) =>
        prev.map((appt) =>
          appt.appointmentNo === appointmentNo ? data.appointment : appt
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">Track your upcoming and past clinic visits.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + New Booking
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Loading your appointments...</div>
      ) : appointments.length === 0 ? (
        <div className="card empty-box">
          <p>You have no appointments yet.</p>
          <Link to="/book" className="btn btn-primary">
            Book Your First Appointment
          </Link>
        </div>
      ) : (
        <div className="cards-grid">
          {appointments.map((appt) => (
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
