const STATUS_COLOR_MAP = {
  booked: { bg: '#dbeafe', text: '#1d4ed8', label: 'Booked' },
  'checked-in': { bg: '#ccfbf1', text: '#0f766e', label: 'Checked-In' },
  'in-consultation': { bg: '#ffedd5', text: '#c2410c', label: 'In Consultation' },
  completed: { bg: '#dcfce7', text: '#15803d', label: 'Completed' },
  cancelled: { bg: '#f1f5f9', text: '#64748b', label: 'Cancelled' },
};

function formatDateDDMMYYYY(dateStr) {
  if (!dateStr) return '';
  // Supports both YYYY-MM-DD and ISO strings like 2026-12-09T00:00:00.000Z
  const datePart = String(dateStr).split('T')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusStyle = STATUS_COLOR_MAP[status] || {
    bg: '#f1f5f9',
    text: '#334155',
    label: status,
  };

  return (
    <div className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <span className="appointment-no">#{appointmentNo}</span>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span
          className="status-pill"
          style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}
        >
          {statusStyle.label}
        </span>
      </div>

      <div className="appointment-card-body">
        <h3 className="doctor-name">{doctorName}</h3>
        <div className="appointment-meta">
          <div>
            <span className="meta-label">Date:</span> {formatDateDDMMYYYY(date)}
          </div>
          <div>
            <span className="meta-label">Time Slot:</span> {timeSlot}
          </div>
          <div>
            <span className="meta-label">Visit Type:</span> {visitType}
          </div>
          <div>
            <span className="meta-label">Fee:</span> ₹{fee}
          </div>
        </div>
      </div>

      {status === 'booked' && onCancel && (
        <div className="appointment-card-footer">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
