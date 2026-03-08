import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, LogOut, FileText, Plane, MessageSquareWarning, CalendarClock } from 'lucide-react';

const Sidebar = ({ role, name }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <aside className="sidebar">
      <div>
        <h2>Delta Logistics</h2>
        <div style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid var(--border)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Logged in as</p>
          <p style={{ fontWeight: 'bold' }}>{name}</p>
          <span className={`badge ${role === 'ADMIN' ? 'warning' : 'info'}`}>{role}</span>
        </div>
        
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {role === 'ADMIN' ? (
            <>
              <div className={`nav-link ${isActive('/admin')}`} onClick={() => navigate('/admin')} style={{ cursor: 'pointer' }}>
                <LayoutDashboard size={20} /> Flight Assignments
              </div>
              <div className={`nav-link ${isActive('/admin/fleet')}`} onClick={() => navigate('/admin/fleet')} style={{ cursor: 'pointer' }}>
                <Plane size={20} /> Fleet Management
              </div>
              <div className={`nav-link ${isActive('/admin/leave')}`} onClick={() => navigate('/admin/leave')} style={{ cursor: 'pointer' }}>
                <CalendarClock size={20} /> Leave Requests
              </div>
              <div className={`nav-link ${isActive('/admin/complaints')}`} onClick={() => navigate('/admin/complaints')} style={{ cursor: 'pointer' }}>
                <MessageSquareWarning size={20} /> Complaint Box
              </div>
            </>
          ) : (
            <>
              <div className={`nav-link ${isActive('/pilot')}`} onClick={() => navigate('/pilot')} style={{ cursor: 'pointer' }}>
                <FileText size={20} /> My Assignments
              </div>
              <div className={`nav-link ${isActive('/pilot/leave')}`} onClick={() => navigate('/pilot/leave')} style={{ cursor: 'pointer' }}>
                <CalendarClock size={20} /> Request Leave
              </div>
            </>
          )}
        </nav>
      </div>
      
      <div style={{ marginTop: 'auto' }}>
        <div className="nav-link" onClick={handleLogout} style={{ cursor: 'pointer', color: 'var(--danger)' }}>
          <LogOut size={20} /> Logout
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
