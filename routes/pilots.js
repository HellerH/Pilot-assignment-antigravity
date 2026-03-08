const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Get all pilots (Admin only)
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const pilots = await req.prisma.user.findMany({
      where: { role: 'PILOT' },
      select: {
        id: true,
        name: true,
        email: true,
        license_type: true,
        base_location: true,
        medical_cert_expiry: true,
        complaints_count: true,
        is_available: true,
        assignments: {
          include: {
            flight: true
          }
        }
      }
    });
    res.json(pilots);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get logged-in pilot details
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const pilot = await req.prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        license_type: true,
        base_location: true,
        medical_cert_expiry: true,
        complaints_count: true,
        is_available: true,
        assignments: {
          include: {
            flight: true
          }
        }
      }
    });
    if (!pilot || req.user.role !== 'PILOT') return res.status(404).json({ message: 'Pilot not found' });
    res.json(pilot);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Pilot License
router.put('/me/license', authMiddleware, async (req, res) => {
  try {
    const { license_type } = req.body;
    if (!license_type) return res.status(400).json({ message: 'License type is required' });

    const updatedPilot = await req.prisma.user.update({
      where: { id: req.user.id },
      data: { license_type },
      select: { id: true, name: true, license_type: true }
    });

    res.json(updatedPilot);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
