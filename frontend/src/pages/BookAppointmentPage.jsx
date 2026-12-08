import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [cacheInfo, setCacheInfo] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const { data } = await api.get('/doctors');
        if (!active) return;
        setDoctors(data.doctors || []);
        setCacheInfo({
          source: data.source,
          responseTimeMs: data.responseTimeMs,
        });
        const firstAvailable = (data.doctors || []).find((d) => d.isAvailable);
        if (firstAvailable) {
          setSelectedDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load doctors.');
        }
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };
    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/appointments', {
        doctorId: selectedDoctorId,
        date,
        timeSlot,
        visitType,
      });
      setSuccess(
        `Appointment #${data.appointment.appointmentNo} booked! Payable fee: ₹${data.appointment.fee}`
      );
      setTimeout(() => navigate('/my-appointments'), 900);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="subtitle">
            Video consultations receive a 20% discount (80% of consultation fee).
          </p>
        </div>
        {cacheInfo && (
          <span className="cache-badge">
            Doctors served from <strong>{cacheInfo.source}</strong> ({cacheInfo.responseTimeMs} ms)
          </span>
        )}
      </div>

      {loadingDoctors ? (
        <div className="card loading-box">Loading available doctors...</div>
      ) : (
        <div className="booking-layout">
          <div className="card">
            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label htmlFor="doctor">Select Doctor</label>
                <select
                  id="doctor"
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    -- Choose a doctor --
                  </option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} ({doc.specialization}) — ₹{doc.consultationFee}
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="date">Date</label>
                <input
                  id="date"
                  type="date"
                  value={date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="visit-type-grid">
                  <label
                    className={`visit-option-card ${
                      visitType === 'in-person' ? 'active' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    In-Person
                  </label>
                  <label
                    className={`visit-option-card ${
                      visitType === 'video' ? 'active' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    Video
                    <span className="visit-discount-chip">20% OFF</span>
                  </label>
                </div>
              </div>

              <div className="fee-banner">
                <span>Payable fee:</span>
                <strong>₹{payableFee}</strong>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !selectedDoctorId}
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          </div>

          <aside className="card summary-card">
            <h3>Booking Summary</h3>
            <div className="summary-list">
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Speciality</span>
                <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{date}</strong>
              </div>
              <div className="summary-row">
                <span>Time Slot</span>
                <strong>{timeSlot}</strong>
              </div>
              <div className="summary-row">
                <span>Visit Type</span>
                <strong>{visitType === 'video' ? 'Video Consultation' : 'In-Person'}</strong>
              </div>
            </div>
            <div className="fee-banner">
              <span>Payable fee:</span>
              <strong>₹{payableFee}</strong>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
