const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Log a complaint (Admin only)
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { pilot_id, description } = req.body;
    const { prisma } = req;

    const complaint = await prisma.complaint.create({
      data: { pilot_id: parseInt(pilot_id), description }
    });

    // Increment pilot's complaint counter
    await prisma.user.update({
      where: { id: parseInt(pilot_id) },
      data: { complaints_count: { increment: 1 } }
    });

    res.status(201).json(complaint);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get complaints for a pilot
router.get('/pilot/:pilotId', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const complaints = await req.prisma.complaint.findMany({
      where: { pilot_id: parseInt(req.params.pilotId) },
      orderBy: { date_logged: 'desc' }
    });
    res.json(complaints);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
