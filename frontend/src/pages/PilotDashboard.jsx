import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Calendar, Clock, AlertCircle } from 'lucide-react';

const PilotDashboard = () => {
  const [pilot, setPilot] = useState(null);
  const [editingLicense, setEditingLicense] = useState(false);
  const [newLicenseStr, setNewLicenseStr] = useState('');

  useEffect(() => {
    const fetchPilotData = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('http://localhost:3001/api/pilots/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPilot(res.data);
        setNewLicenseStr(res.data.license_type || '');
      } catch (err) {
        console.error('Failed to fetch pilot data', err);
      }
    };
    fetchPilotData();
  }, []);

  const handleUpdateLicense = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put('http://localhost:3001/api/pilots/me/license', 
        { license_type: newLicenseStr }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditingLicense(false);
      setPilot({...pilot, license_type: newLicenseStr});
    } catch (err) {
      alert("Failed to update license");
    }
  };

  if (!pilot) return <div style={{ padding: '2rem' }}>Loading Delta Portal...</div>;

  // Calculate live FDTL metrics from assignments for display
  let recent24Hrs = 0;
  let recent7Days = 0;
  const now = Date.now();
  
  if (pilot.assignments) {
      pilot.assignments.forEach(a => {
         if (a.status !== 'COMPLETED') return;
         const tArr = new Date(a.flight.arrival_time).getTime();
         const tDep = new Date(a.flight.departure_time).getTime();
         const dur = (tArr - tDep) / 3600000;
         
         if (tDep >= now - (24 * 3600000) && tDep <= now + (24 * 3600000)) recent24Hrs += dur;
         if (tDep >= now - (7 * 24 * 3600000) && tDep <= now + (7 * 24 * 3600000)) recent7Days += dur;
      });
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <h1 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Delta Pilot Profile</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>Pilot Details</h3>
          <p style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span><strong>License Rating:</strong> {pilot.license_type}</span>
            {!editingLicense ? (
              <button className="btn" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }} onClick={() => setEditingLicense(true)}>Edit Rating</button>
            ) : (
              <form onSubmit={handleUpdateLicense} style={{ display: 'flex', gap: '0.5rem', width: '100%', marginTop: '0.5rem' }}>
                <input style={{ padding: '0.3rem', flexGrow: 1 }} value={newLicenseStr} onChange={e => setNewLicenseStr(e.target.value)} placeholder="Comma separated, e.g. A320, B737" required />
                <button type="submit" className="btn btn-success" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>Save</button>
                <button type="button" className="btn btn-danger" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }} onClick={() => { setEditingLicense(false); setNewLicenseStr(pilot.license_type);}}>Cancel</button>
              </form>
            )}
          </p>
          <p style={{marginTop: '0.5rem'}}><strong>Base Hub:</strong> {pilot.base_location}</p>
          <p><strong>Medical Expiry:</strong> {new Date(pilot.medical_cert_expiry).toLocaleDateString()}</p>
          <p style={{marginTop: '0.5rem'}}>
             <strong>Status:</strong> {pilot.leave_status === 'APPROVED' ? <span className="badge warning">On Leave</span> : (pilot.is_available ? <span className="badge success">Available for Duty</span> : <span className="badge danger">Unavailable</span>)}
          </p>
        </div>
        
        <div className="card">
          <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>FDTL Overview</h3>
          <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} color="var(--primary)" /> <strong>Weekly Total:</strong> {recent7Days.toFixed(1)}h / 35h Max
          </p>
          <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Clock size={18} color="var(--primary)" /> <strong>24h Rolling:</strong> {recent24Hrs.toFixed(1)}h / 8h Max
          </p>
          {pilot.complaints_count > 0 && (
             <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid rgba(239,68,68,0.3)' }}>
               <AlertCircle size={18} /> You have {pilot.complaints_count} active incidents on record.
             </motion.div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>My Flight Schedule</h3>
        {(!pilot.assignments || pilot.assignments.length === 0) ? (
          <p style={{ color: 'var(--text-muted)' }}>You have no upcoming flight assignments.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Flight No</th>
                <th>Status</th>
                <th>Route</th>
                <th>Distance</th>
                <th>Departure</th>
                <th>Arrival</th>
              </tr>
            </thead>
            <tbody>
              {pilot.assignments.sort((a,b) => new Date(a.flight.departure_time) - new Date(b.flight.departure_time)).map((a, i) => (
                <motion.tr key={a.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                  <td><strong>{a.flight.flight_number}</strong></td>
                  <td>
                    {a.status === 'SCHEDULED' && <span className="badge warning">Upcoming</span>}
                    {a.status === 'COMPLETED' && <span className="badge success">Completed</span>}
                    {a.status === 'CANCELLED' && <span className="badge danger">Cancelled</span>}
                  </td>
                  <td>{a.flight.origin} ✈️ {a.flight.destination}</td>
                  <td><span className="badge info">{a.flight.distance_nm} nm</span></td>
                  <td>{new Date(a.flight.departure_time).toLocaleString()}</td>
                  <td>{new Date(a.flight.arrival_time).toLocaleString()}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
};

export default PilotDashboard;
