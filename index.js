const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const pilotRoutes = require('./routes/pilots');
const flightRoutes = require('./routes/flights');
const assignmentRoutes = require('./routes/assignments');

const aircraftRoutes = require('./routes/aircraft');
const complaintRoutes = require('./routes/complaints');
const leaveRoutes = require('./routes/leave');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// Expose prisma to routes
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/pilots', pilotRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/aircraft', aircraftRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/leave', leaveRoutes);

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
