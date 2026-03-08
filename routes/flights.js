const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Get all flights
router.get('/', authMiddleware, async (req, res) => {
  try {
    const flights = await req.prisma.flight.findMany({
      include: {
        assignments: {
          include: {
            pilot: {
              select: { id: true, name: true }
            }
          }
        }
      },
      orderBy: { departure_time: 'asc' }
    });
    res.json(flights);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Average cruising speed for generic jets
const AVG_SPEED_KNOTS = 450;

// Nautical miles distance map between major Delta hubs
const HUB_DISTANCES = {
  'ATL-DTW': 518, 'ATL-MSP': 745, 'ATL-SLC': 1383, 'ATL-SEA': 1898, 'ATL-LAX': 1693, 'ATL-JFK': 660, 'ATL-LGA': 660, 'ATL-BOS': 823,
  'DTW-MSP': 456, 'DTW-SLC': 1245, 'DTW-SEA': 1675, 'DTW-LAX': 1715, 'DTW-JFK': 430, 'DTW-LGA': 430, 'DTW-BOS': 565,
  'MSP-SLC': 847, 'MSP-SEA': 1215, 'MSP-LAX': 1361, 'MSP-JFK': 892, 'MSP-LGA': 892, 'MSP-BOS': 982,
  'SLC-SEA': 585, 'SLC-LAX': 529, 'SLC-JFK': 1735, 'SLC-LGA': 1735, 'SLC-BOS': 1860,
  'SEA-LAX': 834, 'SEA-JFK': 2085, 'SEA-LGA': 2085, 'SEA-BOS': 2167,
  'LAX-JFK': 2146, 'LAX-LGA': 2146, 'LAX-BOS': 2275,
  'JFK-LGA': 11, 'JFK-BOS': 163, 'LGA-BOS': 163
};

function getDistance(origin, destination) {
  const o = origin.toUpperCase();
  const d = destination.toUpperCase();
  const search1 = `${o}-${d}`;
  const search2 = `${d}-${o}`;
  return HUB_DISTANCES[search1] || HUB_DISTANCES[search2] || 1000; // default 1000nm if unknown
}

// Create a flight (Admin only)
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { flight_number, departure_time, origin, destination, required_license_type, aircraft_id } = req.body;
    
    // Auto-calculate distance and arrival time
    const distance_nm = getDistance(origin, destination);
    const flightTimeHrs = distance_nm / AVG_SPEED_KNOTS;
    // adding 45 mins (0.75 hrs) for taxi and procedures
    const totalDurationHrs = flightTimeHrs + 0.75; 
    
    const depTime = new Date(departure_time);
    const msDuration = totalDurationHrs * 60 * 60 * 1000;
    const arrTime = new Date(depTime.getTime() + msDuration);

    const flight = await req.prisma.flight.create({
      data: {
        flight_number,
        departure_time: depTime,
        arrival_time: arrTime,
        origin,
        destination,
        distance_nm,
        required_license_type,
        aircraft_id: aircraft_id ? parseInt(aircraft_id) : null
      }
    });

    if (aircraft_id) {
       // Mark aircraft as unavailable (assumed engaged) although status might just mean maintenance. For now, leave it alone.
    }

    res.status(201).json(flight);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
