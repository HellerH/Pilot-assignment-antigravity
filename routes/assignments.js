const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Create Assignment (Admin only)
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { pilot_id, flight_id, force_warning } = req.body;
    const { prisma } = req;

    const pilot = await prisma.user.findUnique({
      where: { id: parseInt(pilot_id) },
      include: { assignments: { include: { flight: true } } }
    });
    const flight = await prisma.flight.findUnique({ where: { id: parseInt(flight_id) } });

    if (!pilot || pilot.role !== 'PILOT') return res.status(400).json({ message: 'Invalid pilot' });
    if (!flight) return res.status(400).json({ message: 'Invalid flight' });
    
    if (!pilot.is_available) return res.status(400).json({ message: 'Pilot is not marked as available' });

    // Validation 1: License match (supports family variants like A320 covering A320-200)
    const pilotLicenses = (pilot.license_type || '').split(',').map(l => l.trim().toUpperCase());
    const reqLic = flight.required_license_type.toUpperCase();
    
    const hasValidLicense = pilotLicenses.some(lic => reqLic === lic || reqLic.startsWith(lic + '-'));
    
    if (!hasValidLicense) {
      return res.status(400).json({ message: `Pilot lacks required license. Required: ${flight.required_license_type}, Has: ${pilot.license_type}` });
    }

    // Validation 2: Medical Expiry
    if (!pilot.medical_cert_expiry || new Date(pilot.medical_cert_expiry) < new Date(flight.departure_time)) {
      return res.status(400).json({ message: 'Pilot medical certificate is missing or expired before the flight' });
    }

    // 3. Prior Complaints Warning
    if (pilot.complaints_count > 0 && !force_warning) {
      return res.status(409).json({ 
        message: `Warning: Pilot has ${pilot.complaints_count} prior complaints. Are you sure?`,
        requires_confirmation: true 
      });
    }

    // 4. FDTL Checks
    const proposedDeparture = new Date(flight.departure_time).getTime();
    const proposedArrival = new Date(flight.arrival_time).getTime();
    const proposedDurationHrs = (proposedArrival - proposedDeparture) / (1000 * 60 * 60);

    let recent24HrsFlightTime = proposedDurationHrs;
    let recent7DaysFlightTime = proposedDurationHrs;

    const dayStart = proposedDeparture - (24 * 60 * 60 * 1000);
    const weekStart = proposedDeparture - (7 * 24 * 60 * 60 * 1000);

    for (const pastAssignment of pilot.assignments) {
      if (pastAssignment.status === 'CANCELLED') continue;
      
      const pastFlight = pastAssignment.flight;
      const pastDep = new Date(pastFlight.departure_time).getTime();
      const pastArr = new Date(pastFlight.arrival_time).getTime();

      // Check Overlaps
      if ((proposedDeparture >= pastDep && proposedDeparture < pastArr) || 
          (proposedArrival > pastDep && proposedArrival <= pastArr)) {
        return res.status(400).json({ message: 'Pilot is already assigned to a flight during this time frame.' });
      }

      // Check Rest Period (12 hours = 43200000 ms)
      const restBefore = proposedDeparture - pastArr;
      const restAfter = pastDep - proposedArrival;
      
      if ((restBefore > 0 && restBefore < 43200000) || (restAfter > 0 && restAfter < 43200000)) {
        return res.status(400).json({ message: 'FDTL Violation: Less than 12 hours rest between flights.' });
      }

      if (pastAssignment.status === 'COMPLETED') {
        const durationHrs = (pastArr - pastDep) / (1000 * 60 * 60);

        if (pastDep >= dayStart && pastDep <= proposedDeparture) {
          recent24HrsFlightTime += durationHrs;
        }
        if (pastDep >= weekStart && pastDep <= proposedDeparture) {
          recent7DaysFlightTime += durationHrs;
        }
      }
    }

    if (recent24HrsFlightTime > 8) {
      return res.status(400).json({ message: `FDTL Violation: Exceeds 8 hours daily flight time limit (Calculated: ${recent24HrsFlightTime}h)` });
    }
    if (recent7DaysFlightTime > 35) {
      return res.status(400).json({ message: `FDTL Violation: Exceeds 35 hours weekly flight time limit (Calculated: ${recent7DaysFlightTime}h)` });
    }

    const assignment = await prisma.assignment.create({
      data: {
        pilot_id: pilot.id,
        flight_id: flight.id,
      }
    });

    res.status(201).json(assignment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Assignment Status (Admin only)
router.put('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body; // SCHEDULED, COMPLETED, CANCELLED
    const { prisma } = req;

    const assignment = await prisma.assignment.update({
      where: { id: parseInt(req.params.id) },
      data: { status }
    });

    res.json(assignment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
