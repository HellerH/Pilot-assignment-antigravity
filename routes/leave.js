const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();

// Get leave requests (Pilots see own, Admin sees all)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const whereClause = req.user.role === 'ADMIN' ? {} : { pilot_id: req.user.id };
    const requests = await req.prisma.leaveRequest.findMany({
      where: whereClause,
      include: { pilot: { select: { name: true } } },
      orderBy: { start_date: 'desc' }
    });
    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Request Leave (Pilot only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PILOT') return res.status(403).json({ message: 'Only pilots can request leave' });
    
    const { start_date, end_date } = req.body;
    const leave = await req.prisma.leaveRequest.create({
      data: {
        pilot_id: req.user.id,
        start_date: new Date(start_date),
        end_date: new Date(end_date)
      }
    });

    await req.prisma.user.update({
      where: { id: req.user.id },
      data: { leave_status: 'PENDING' }
    });

    res.status(201).json(leave);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Leave Status (Admin only)
router.put('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const { prisma } = req;

    const leave = await prisma.leaveRequest.update({
      where: { id: parseInt(req.params.id) },
      data: { status }
    });

    // Update pilot availability
    if (status === 'APPROVED') {
       await prisma.user.update({
         where: { id: leave.pilot_id },
         data: { leave_status: 'APPROVED', is_available: false }
       });
    } else if (status === 'DENIED') {
       await prisma.user.update({
         where: { id: leave.pilot_id },
         data: { leave_status: 'NONE', is_available: true } 
       });
    }

    res.json(leave);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
