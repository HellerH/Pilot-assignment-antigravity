import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { CalendarClock } from 'lucide-react';

const LeaveManagement = () => {
  const [requests, setRequests] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'ADMIN';

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:3001/api/leave', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/leave', { start_date: startDate, end_date: endDate }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStartDate('');
      setEndDate('');
      fetchRequests();
      alert('Leave requested successfully');
    } catch (err) {
      console.error(err);
      alert('Failed to request leave');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/api/leave/${id}/status`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchRequests();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <h1 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}><CalendarClock style={{ display: 'inline', marginRight: '10px' }} /> Leave Management</h1>
      
      {!isAdmin && (
        <div className="card" style={{ maxWidth: '600px' }}>
          <h3 style={{ marginBottom: '1rem' }}>Request Time Off</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>Approved leave will automatically block Admins from assigning you flights during your rest period.</p>
          <form onSubmit={handleRequest} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Start Date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required style={{ marginBottom: 0 }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>End Date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required style={{ marginBottom: 0 }} />
            </div>
            <button className="btn" type="submit">Submit Request</button>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>{isAdmin ? 'All Pilot Requests' : 'My Requests'}</h3>
        <table>
          <thead>
            <tr>
              {isAdmin && <th>Pilot</th>}
              <th>Dates</th>
              <th>Status</th>
              {isAdmin && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {requests.map((r, index) => (
              <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.1 }}>
                {isAdmin && <td><strong>{r.pilot.name}</strong></td>}
                <td>{new Date(r.start_date).toLocaleDateString()} to {new Date(r.end_date).toLocaleDateString()}</td>
                <td>
                  {r.status === 'PENDING' && <span className="badge warning">Pending</span>}
                  {r.status === 'APPROVED' && <span className="badge success">Approved</span>}
                  {r.status === 'DENIED' && <span className="badge danger">Denied</span>}
                </td>
                {isAdmin && (
                  <td>
                    {r.status === 'PENDING' && (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-success" onClick={() => handleStatusChange(r.id, 'APPROVED')}>Approve</button>
                        <button className="btn btn-danger" onClick={() => handleStatusChange(r.id, 'DENIED')}>Deny</button>
                      </div>
                    )}
                  </td>
                )}
              </motion.tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No requests found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

export default LeaveManagement;
