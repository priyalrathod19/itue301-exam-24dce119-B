import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/doctors`)
      .then((res) => res.json())
      .then((data) => {
        if (data.doctors) {
          setDoctors(data.doctors);
          const firstAvailable = data.doctors.find((d) => d.isAvailable);
          if (firstAvailable) setSelectedDoctorId(firstAvailable._id);
        }
      })
      .catch(() => setErrorMsg('Failed to load doctors list'));
  }, []);

  // Derived directly during render (NOT stored in separate state, per Task 1 requirement)
  const selectedDoctor = doctors.find((d) => d._id === selectedDoctorId);
  const baseFee = selectedDoctor ? selectedDoctor.consultationFee : 0;
  const payableFee = visitType === 'video' ? Math.round(baseFee * 0.8) : baseFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          date,
          timeSlot,
          visitType
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Booking failed');
      }

      setSuccessMsg(`Appointment booked! Your Appointment No is: ${data.appointment.appointmentNo}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '30px auto', padding: '24px', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
      <h2>Book an Appointment</h2>
      {successMsg && <p style={{ padding: '10px', background: '#dcfce7', color: '#166534', borderRadius: '4px' }}>{successMsg}</p>}
      {errorMsg && <p style={{ padding: '10px', background: '#fee2e2', color: '#991b1b', borderRadius: '4px' }}>{errorMsg}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <label>
          Select Doctor:
          <select value={selectedDoctorId} onChange={(e) => setSelectedDoctorId(e.target.value)} required style={{ width: '100%', padding: '8px', marginTop: '4px' }}>
            {doctors.map((doc) => (
              <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                {doc.name} ({doc.specialization}) — ₹{doc.consultationFee} {!doc.isAvailable ? '[Unavailable]' : ''}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date:
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required style={{ width: '100%', padding: '8px', marginTop: '4px' }} />
        </label>

        <label>
          Time Slot:
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '4px' }}>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>
        </label>

        <label>
          Visit Type:
          <select value={visitType} onChange={(e) => setVisitType(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '4px' }}>
            <option value="in-person">In-Person (100% Fee)</option>
            <option value="video">Video Consultation (20% Off)</option>
          </select>
        </label>

        <div style={{ padding: '12px', background: '#f1f5f9', borderRadius: '6px', fontSize: '1.1rem', fontWeight: 'bold' }}>
          Payable fee: ₹{payableFee}
        </div>

        <button type="submit" disabled={submitting} style={{ padding: '10px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          {submitting ? 'Booking...' : 'Confirm Booking'}
        </button>
      </form>
    </div>
  );
}

export default BookAppointmentPage;