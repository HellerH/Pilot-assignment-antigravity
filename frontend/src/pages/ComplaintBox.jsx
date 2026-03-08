import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { MessageSquareWarning } from 'lucide-react';

const ComplaintBox = () => {
  const [pilots, setPilots] = useState([]);
  const [selectedPilot, setSelectedPilot] = useState('');
  const [description, setDescription] = useState('');
  const [recentComplaints, setRecentComplaints] = useState([]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:3001/api/pilots', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPilots(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const fetchPilotComplaints = async (pilotId) => {
    if (!pilotId) { setRecentComplaints([]); return; }
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:3001/api/complaints/pilot/${pilotId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecentComplaints(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePilotChange = (e) => {
    setSelectedPilot(e.target.value);
    fetchPilotComplaints(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPilot || !description) return;
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/complaints', {
        pilot_id: selectedPilot,
        description
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setDescription('');
      fetchData(); // Refresh pilot warnings count
      fetchPilotComplaints(selectedPilot);
      alert('Complaint logged successfully.');
    } catch (err) {
      console.error(err);
      alert('Failed to log complaint');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
      <h1 style={{ marginBottom: '1.5rem', color: 'var(--danger)' }}><MessageSquareWarning style={{ display: 'inline', marginRight: '10px' }} /> File Complaint</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Log New Issue</h3>
          <form onSubmit={handleSubmit}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Select Pilot</label>
            <select value={selectedPilot} onChange={handlePilotChange} required>
              <option value="" disabled>-- Select Pilot --</option>
              {pilots.map(p => (
                <option key={p.id} value={p.id}>{p.name} (Active warnings: {p.complaints_count})</option>
              ))}
            </select>
            
            <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Incident Description</label>
            <textarea 
              rows="5"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the FDTL violation or operational issue..."
              required
            ></textarea>
            
            <button type="submit" className="btn btn-danger" style={{ width: '100%', marginTop: '1rem' }}>Log Complaint against Pilot</button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Recent History for Selected Pilot</h3>
          {selectedPilot ? (
            recentComplaints.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recentComplaints.map(c => (
                  <motion.div key={c.id} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="card" style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{new Date(c.date_logged).toLocaleString()}</p>
                    <p>{c.description}</p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--success)' }}>No complaints found for this pilot. Excellent record!</p>
            )
          ) : (
             <p style={{ color: 'var(--text-muted)' }}>Select a pilot to view history.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ComplaintBox;
