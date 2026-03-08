import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Plane } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '', password: '', role: 'PILOT', name: '', license_type: '', base_location: '', medical_cert_expiry: '', admin_code: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3001/api/auth/register', formData);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-container">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card auth-card">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', marginTop: '1rem' }}>
          <Plane size={42} color="var(--primary)" />
        </div>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--text-main)', textShadow: '0 0 10px rgba(255,255,255,0.2)' }}>Join Delta Fleet</h2>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem', borderRadius: '4px' }}>{error}</div>}
        
        <form onSubmit={handleRegister}>
          <input name="name" placeholder="Full Name" onChange={handleChange} required />
          <input name="email" type="email" placeholder="Email Address" onChange={handleChange} required />
          <input name="password" type="password" placeholder="Password" onChange={handleChange} required />
          
          <select name="role" onChange={handleChange} required style={{ backgroundColor: 'var(--bg-color)' }}>
            <option value="PILOT">Pilot</option>
            <option value="ADMIN">Administrator</option>
          </select>

          {formData.role === 'PILOT' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}>
              <input name="license_type" placeholder="Rating(s) comma separated (e.g., A321, B757)" onChange={handleChange} required />
              <input name="base_location" placeholder="Base Hub (e.g., ATL, DTW)" onChange={handleChange} required />
              <div style={{marginBottom: '1rem'}}>
                <label style={{fontSize: '0.85rem', color: 'var(--text-muted)'}}>Medical Certificate Expiry</label>
                <input name="medical_cert_expiry" type="date" onChange={handleChange} required style={{marginBottom: 0, marginTop: '0.25rem'}} />
              </div>
            </motion.div>
          )}

          {formData.role === 'ADMIN' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}>
              <input name="admin_code" type="password" placeholder="Admin Secret Code" onChange={handleChange} required />
              <p style={{fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem'}}>Hint: DELTA_ADMIN_2026</p>
            </motion.div>
          )}

          <button type="submit" className="btn" style={{ width: '100%', marginTop: '1rem' }}>Register Account</button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)', marginBottom:'1rem' }}>
          Already signed up? <Link to="/login" style={{ color: 'var(--primary)' }}>Login</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
