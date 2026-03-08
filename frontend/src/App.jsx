import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ParticleCursor from './components/ParticleCursor';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import PilotDashboard from './pages/PilotDashboard';
import FleetManagement from './pages/FleetManagement';
import ComplaintBox from './pages/ComplaintBox';
import LeaveManagement from './pages/LeaveManagement';
import Sidebar from './components/Sidebar';

const ProtectedRoute = ({ children, role }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  if (!token) return <Navigate to="/login" />;
  if (role && user.role !== role) {
    return user.role === 'ADMIN' ? <Navigate to="/admin" /> : <Navigate to="/pilot" />;
  }

  return (
    <div className="app-container">
      <Sidebar role={user.role} name={user.name} />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <Router>
      <ParticleCursor />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/fleet" element={<ProtectedRoute role="ADMIN"><FleetManagement /></ProtectedRoute>} />
        <Route path="/admin/complaints" element={<ProtectedRoute role="ADMIN"><ComplaintBox /></ProtectedRoute>} />
        <Route path="/admin/leave" element={<ProtectedRoute role="ADMIN"><LeaveManagement /></ProtectedRoute>} />
        
        <Route path="/pilot" element={<ProtectedRoute role="PILOT"><PilotDashboard /></ProtectedRoute>} />
        <Route path="/pilot/leave" element={<ProtectedRoute role="PILOT"><LeaveManagement /></ProtectedRoute>} />
        
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
