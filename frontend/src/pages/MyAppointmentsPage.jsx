import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API_URL = import.meta.env.VITE_API_URL;

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Client-side filter states
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    fetch(`${API_URL}/appointments/my`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((res) => {
        if (res.status === 401) {
          logout();
          navigate('/');
          throw new Error('Session expired');
        }
        if (!res.ok) {
          throw new Error('Unable to load your appointments. Please try again.');
        }
        return res.json();
      })
      .then((data) => {
        setAppointments(data.appointments || []);
        setError('');
      })
      .catch((err) => {
        if (err.message !== 'Session expired') {
          setError('Unable to load your appointments. Please try again.');
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await fetch(`${API_URL}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Failed to cancel appointment');
        return;
      }

      // Update only the cancelled appointment in state (no full re-fetch)
      setAppointments((prev) =>
        prev.map((item) => (item._id === data.appointment._id ? data.appointment : item))
      );
    } catch {
      alert('Network error while cancelling appointment');
    }
  };

  // Client-side combined filtering
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  return (
    <div style={{ maxWidth: '720px', margin: '30px auto', padding: '0 20px' }}>
      <h2>My Appointments</h2>

      {/* Dual Client-Side Filters */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', padding: '12px', background: '#f8fafc', borderRadius: '6px' }}>
        <label>
          Status:{' '}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </label>

        <label>
          Visit Type:{' '}
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </label>
      </div>

      {loading && <p>Loading your appointments...</p>}
      {error && <p style={{ color: '#dc2626' }}>{error}</p>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <p>No appointments found matching the selected filters.</p>
      )}

      {!loading &&
        !error &&
        filteredAppointments.map((appt) => (
          <AppointmentCard
            key={appt._id}
            appointmentNo={appt.appointmentNo}
            doctorName={appt.doctorId?.name || 'Doctor'}
            date={appt.date}
            timeSlot={appt.timeSlot}
            visitType={appt.visitType}
            status={appt.status}
            fee={appt.fee}
            onCancel={handleCancel}
          />
        ))}
    </div>
  );
}

export default MyAppointmentsPage;