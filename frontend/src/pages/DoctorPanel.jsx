function DoctorPanel() {
  return (
    <div style={{ maxWidth: '720px', margin: '30px auto', padding: '24px', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
      <h2>Doctor Consultation Panel</h2>
      <p>Manage patient queue and update appointment consultation statuses (booked → checked-in → in-consultation → completed).</p>
      <div style={{ marginTop: '16px', padding: '16px', background: '#f1f5f9', borderRadius: '6px' }}>
        <strong>Queue Status Controls:</strong> Ready for live patient check-ins and availability toggles.
      </div>
    </div>
  );
}

export default DoctorPanel;