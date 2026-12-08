const STATUS_COLORS = {
  booked: '#2563eb',          // blue
  'checked-in': '#0d9488',    // teal
  'in-consultation': '#ea580c', // orange
  completed: '#16a34a',       // green
  cancelled: '#6b7280'        // grey
};

function formatDateDDMMYYYY(isoDate) {
  const d = new Date(isoDate);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  return (
    <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px', marginBottom: '12px', background: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <strong>#{appointmentNo}</strong>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {visitType === 'video' && (
            <span style={{ background: '#7c3aed', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
              VIDEO
            </span>
          )}
          <span
            style={{
              background: STATUS_COLORS[status] || '#6b7280',
              color: '#fff',
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              textTransform: 'capitalize'
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <p style={{ margin: '4px 0' }}><strong>Doctor:</strong> {doctorName}</p>
      <p style={{ margin: '4px 0' }}><strong>Date & Slot:</strong> {formatDateDDMMYYYY(date)} at {timeSlot}</p>
      <p style={{ margin: '4px 0' }}><strong>Visit Type:</strong> {visitType}</p>
      <p style={{ margin: '4px 0' }}><strong>Fee Paid:</strong> ₹{fee}</p>

      {status === 'booked' && onCancel && (
        <button
          onClick={() => onCancel(appointmentNo)}
          style={{ marginTop: '10px', padding: '6px 14px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

export default AppointmentCard;