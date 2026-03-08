const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Get all aircraft
router.get('/', authMiddleware, async (req, res) => {
  try {
    const fleet = await req.prisma.aircraft.findMany();
    res.json(fleet);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update aircraft status (Admin only)
router.put('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const aircraft = await req.prisma.aircraft.update({
      where: { id: parseInt(req.params.id) },
      data: { status }
    });
    res.json(aircraft);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
