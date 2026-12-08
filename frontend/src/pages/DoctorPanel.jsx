import { useEffect, useState } from 'react';
import api from '../api/client';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadQueue = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/appointments');
        if (active) setAppointments(data.appointments || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load doctor queue.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadQueue();
    return () => {
      active = false;
    };
  }, []);

  const handleAdvanceStatus = async (appointmentNo, nextStatus) => {
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${appointmentNo}/status`, {
        status: nextStatus,
      });
      setAppointments((prev) =>
        prev.map((a) => (a.appointmentNo === appointmentNo ? data.appointment : a))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Visit Panel</h1>
          <p className="subtitle">
            Move patients through: booked → checked-in → in-consultation → completed
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && appointments.length > 0 && (
        <div className="stats-row">
          <div className="stat-box">
            <div className="stat-label">Total Queue</div>
            <div className="stat-value">{appointments.length}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Booked</div>
            <div className="stat-value">
              {appointments.filter((a) => a.status === 'booked').length}
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-label">In Consultation</div>
            <div className="stat-value">
              {appointments.filter((a) => a.status === 'in-consultation').length}
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Completed</div>
            <div className="stat-value">
              {appointments.filter((a) => a.status === 'completed').length}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card loading-box">Loading patient queue...</div>
      ) : appointments.length === 0 ? (
        <div className="card empty-box">No appointments scheduled.</div>
      ) : (
        <div className="card table-card">
          <table className="queue-table">
            <thead>
              <tr>
                <th>Appt No</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Slot</th>
                <th>Visit</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const nextStatus = NEXT_STATUS[appt.status];
                return (
                  <tr key={appt._id || appt.appointmentNo}>
                    <td>
                      <strong>{appt.appointmentNo}</strong>
                    </td>
                    <td>{appt.patientId?.name || 'Patient'}</td>
                    <td>{appt.date ? String(appt.date).split('T')[0] : ''}</td>
                    <td>{appt.timeSlot}</td>
                    <td>{appt.visitType}</td>
                    <td>₹{appt.fee}</td>
                    <td>
                      <span className={`status-text status-${appt.status}`}>
                        {appt.status}
                      </span>
                    </td>
                    <td>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() =>
                            handleAdvanceStatus(appt.appointmentNo, nextStatus)
                          }
                        >
                          Mark {nextStatus}
                        </button>
                      ) : (
                        <span className="muted-text">No actions</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
