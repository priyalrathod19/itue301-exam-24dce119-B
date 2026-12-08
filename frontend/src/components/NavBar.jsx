import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px', background: '#0f172a', color: '#fff' }}>
      <div style={{ display: 'flex', gap: '18px', alignItems: 'center' }}>
        <strong style={{ fontSize: '1.1rem', color: '#38bdf8' }}>MediSlot</strong>
        {!token && <Link to="/" style={{ color: '#fff', textDecoration: 'none' }}>Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book" style={{ color: '#fff', textDecoration: 'none' }}>Book Appointment</Link>
            <Link to="/my-appointments" style={{ color: '#fff', textDecoration: 'none' }}>My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && (
          <Link to="/doctor" style={{ color: '#fff', textDecoration: 'none' }}>Doctor Panel</Link>
        )}
      </div>

      {token && (
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
            {user?.name} ({role})
          </span>
          <button onClick={handleLogout} style={{ padding: '6px 12px', cursor: 'pointer', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px' }}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}

export default NavBar;