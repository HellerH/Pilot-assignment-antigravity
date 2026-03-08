import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Plane, AlertTriangle, CheckCircle } from 'lucide-react';

const FleetManagement = () => {
  const [fleet, setFleet] = useState([]);

  const fetchFleet = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:3001/api/aircraft', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFleet(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchFleet(); }, []);

  const toggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/api/aircraft/${id}/status`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchFleet();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <h1 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}><Plane style={{ display: 'inline', marginRight: '10px' }} /> Delta Fleet Management</h1>
      
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Tail Number</th>
              <th>Model</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {fleet.map((ac, index) => (
              <motion.tr key={ac.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
                <td><strong>{ac.tail_number}</strong></td>
                <td>{ac.model}</td>
                <td>
                  {ac.status === 'AVAILABLE' ? 
                    <span className="badge success"><CheckCircle size={12} style={{marginRight:'4px', verticalAlign:'middle'}}/> Available</span> : 
                    <span className="badge danger"><AlertTriangle size={12} style={{marginRight:'4px', verticalAlign:'middle'}}/> Maintenance</span>
                  }
                </td>
                <td>
                  <button 
                    className={`btn ${ac.status === 'AVAILABLE' ? 'btn-danger' : 'btn-success'}`}
                    onClick={() => toggleStatus(ac.id, ac.status)}
                  >
                    Mark {ac.status === 'AVAILABLE' ? 'Maintenance' : 'Available'}
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

export default FleetManagement;
