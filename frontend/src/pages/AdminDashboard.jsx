import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { LayoutDashboard, AlertCircle, CheckCircle, Plane } from 'lucide-react';

const AdminDashboard = () => {
  const [flights, setFlights] = useState([]);
  const [pilots, setPilots] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [newFlight, setNewFlight] = useState({ flight_number: '', origin: '', destination: '', departure_time: '', required_license_type: '', aircraft_id: '' });
  const [assignmentFeedback, setAssignmentFeedback] = useState(null);

  const fetchSummary = async () => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const [fRes, pRes, aRes] = await Promise.all([
      axios.get('http://localhost:3001/api/flights', { headers }),
      axios.get('http://localhost:3001/api/pilots', { headers }),
      axios.get('http://localhost:3001/api/aircraft', { headers })
    ]);
    setFlights(fRes.data);
    setPilots(pRes.data);
    setFleet(aRes.data);
  };

  useEffect(() => { fetchSummary(); }, []);

  const handleFlightCreate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/flights', newFlight, { headers: { Authorization: `Bearer ${token}` } });
      fetchSummary();
      setNewFlight({ flight_number: '', origin: '', destination: '', departure_time: '', required_license_type: '', aircraft_id: '' });
    } catch (err) {
      alert("Failed to create flight");
    }
  };

  const assignPilot = async (flightId, pilotId, force = false) => {
    setAssignmentFeedback(null);
    if (!pilotId) return;
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/assignments', {
        pilot_id: pilotId,
        flight_id: flightId,
        force_warning: force
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      setAssignmentFeedback({ type: 'success', message: 'Assigned successfully!' });
      fetchSummary();
    } catch (err) {
      const msg = err.response?.data?.message || 'Assignment failed due to constraint violation.';
      const requiresConfirmation = err.response?.data?.requires_confirmation;
      setAssignmentFeedback({ type: 'error', message: msg, flightId, pilotId, requiresConfirmation });
    }
  };

  const updateAssignmentStatus = async (assignmentId, status) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/api/assignments/${assignmentId}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } });
      fetchSummary();
    } catch (err) {
      alert("Failed to update status");
    }
  };

  // Convert pilot flight assignments for Recharts
  const chartData = pilots.map(p => {
      // Calculate total flight hours quickly for the chart
      let completedHrs = 0;
      let scheduledHrs = 0;
      if (p.assignments) {
          p.assignments.forEach(a => {
             const dt = new Date(a.flight.departure_time);
             const at = new Date(a.flight.arrival_time);
             const dur = (at - dt) / 3600000;
             if (a.status === 'COMPLETED') completedHrs += dur;
             else if (a.status === 'SCHEDULED') scheduledHrs += dur;
          });
      }
      return { name: p.name, completedHours: parseFloat(completedHrs.toFixed(1)), scheduledHours: parseFloat(scheduledHrs.toFixed(1)) };
  }).filter(p => p.completedHours > 0 || p.scheduledHours > 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <h1 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}><LayoutDashboard style={{ display: 'inline', marginRight: '10px' }} /> Delta Flight Operations</h1>
      
      {assignmentFeedback && (
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="card" style={{ backgroundColor: assignmentFeedback.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: assignmentFeedback.type === 'error' ? 'var(--danger)' : 'var(--success)' }}>
            {assignmentFeedback.type === 'error' ? <AlertCircle /> : <CheckCircle />}
            <strong>{assignmentFeedback.message}</strong>
          </div>
          {assignmentFeedback.requiresConfirmation && (
            <button className="btn btn-danger" style={{ marginTop: '1rem' }} onClick={() => assignPilot(assignmentFeedback.flightId, assignmentFeedback.pilotId, true)}>
              Acknowledge Warning & Assign Anyway
            </button>
          )}
        </motion.div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <motion.div className="card" initial={{ x: -20 }} animate={{ x: 0 }} transition={{ delay: 0.1 }}>
          <h3 style={{ marginBottom: '1rem' }}>Upcoming Flights</h3>
          <table>
            <thead>
              <tr>
                <th>Flight</th>
                <th>Route (Hubs)</th>
                <th>Departure / Arrival</th>
                <th>Aircraft</th>
                <th>Assigned Pilot</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {flights.map(f => (
                <tr key={f.id}>
                  <td><strong>{f.flight_number}</strong></td>
                  <td>{f.origin} ✈️ {f.destination}<br/><span style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>{f.distance_nm} nm</span></td>
                  <td>
                      <span style={{color:'var(--text-muted)'}}>Dep:</span> {new Date(f.departure_time).toLocaleString()}<br/>
                      <span style={{color:'var(--text-muted)'}}>Arr:</span> {new Date(f.arrival_time).toLocaleString()}
                  </td>
                  <td><span className="badge warning">{f.required_license_type}</span></td>
                  <td>
                    {f.assignments.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span className="badge success">{f.assignments[0].pilot.name}</span>
                        {f.assignments[0].status === 'SCHEDULED' && <span className="badge warning" style={{fontSize: '0.65rem'}}>Scheduled</span>}
                        {f.assignments[0].status === 'COMPLETED' && <span className="badge success" style={{fontSize: '0.65rem'}}>Flown</span>}
                        {f.assignments[0].status === 'CANCELLED' && <span className="badge danger" style={{fontSize: '0.65rem'}}>Cancelled</span>}
                      </div>
                    ) : (
                      <span className="badge danger">Pilot Needed</span>
                    )}
                  </td>
                  <td>
                    {!f.assignments.length ? (
                      <select style={{ padding: '0.4rem', width: '150px' }} onChange={(e) => assignPilot(f.id, e.target.value)} defaultValue="">
                        <option value="" disabled>Select Pilot</option>
                        {pilots.filter(p => p.is_available).map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.license_type})</option>
                        ))}
                      </select>
                    ) : f.assignments[0].status === 'SCHEDULED' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <button className="btn btn-success" style={{ padding: '0.25rem' }} onClick={() => updateAssignmentStatus(f.assignments[0].id, 'COMPLETED')}>Mark Flown</button>
                        <button className="btn btn-danger" style={{ padding: '0.25rem' }} onClick={() => updateAssignmentStatus(f.assignments[0].id, 'CANCELLED')}>Cancel</button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Locked</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <motion.div className="card" initial={{ x: 20 }} animate={{ x: 0 }} transition={{ delay: 0.2 }}>
            <h3 style={{ marginBottom: '1rem' }}><Plane style={{display:'inline', width:'18px', marginRight:'5px'}} /> Schedule New Route</h3>
            <form onSubmit={handleFlightCreate}>
              <input placeholder="Flight Number (e.g. DL120)" value={newFlight.flight_number} onChange={e => setNewFlight({...newFlight, flight_number: e.target.value})} required />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input placeholder="Origin Hub (ATL)" value={newFlight.origin} onChange={e => setNewFlight({...newFlight, origin: e.target.value})} required />
                <input placeholder="Dest Hub (JFK)" value={newFlight.destination} onChange={e => setNewFlight({...newFlight, destination: e.target.value})} required />
              </div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Departure (Arrival is auto-calculated)</label>
              <input type="datetime-local" value={newFlight.departure_time} onChange={e => setNewFlight({...newFlight, departure_time: e.target.value})} required />
              <select value={newFlight.aircraft_id} onChange={e => setNewFlight({...newFlight, aircraft_id: e.target.value, required_license_type: fleet.find(a=>a.id===parseInt(e.target.value))?.model || ''})} required>
                 <option value="" disabled>Select Delta Aircraft</option>
                 {fleet.filter(a => a.status === 'AVAILABLE').map(a => (
                    <option key={a.id} value={a.id}>{a.tail_number} ({a.model})</option>
                 ))}
              </select>
              <button className="btn" type="submit" style={{ width: '100%' }}>Schedule Flight</button>
            </form>
          </motion.div>

          <motion.div className="card" initial={{ y: 20 }} animate={{ y: 0 }} transition={{ delay: 0.3 }} style={{ flexGrow: 1, minHeight: '250px' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--text-muted)' }}>Flight Hours Analytics</h3>
            <ResponsiveContainer width="100%" height="80%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: 'var(--panel-bg)', border: 'none', borderRadius: '8px' }} />
                <Bar dataKey="completedHours" name="Completed Hrs" stackId="a" fill="var(--success)" />
                <Bar dataKey="scheduledHours" name="Scheduled Hrs" stackId="a" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminDashboard;
