const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { email, password, role, name, license_type, base_location, medical_cert_expiry, admin_code } = req.body;
    const { prisma } = req;

    if (role === 'ADMIN') {
      const requiredCode = process.env.ADMIN_SECRET_CODE || 'DELTA_ADMIN_2026';
      if (admin_code !== requiredCode) {
        return res.status(403).json({ message: 'Invalid Admin Registration Code.' });
      }
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });

    const password_hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password_hash,
        role: role || 'PILOT',
        name,
        license_type,
        base_location,
        medical_cert_expiry: medical_cert_expiry ? new Date(medical_cert_expiry) : null,
      },
    });

    res.status(201).json({ message: 'User created successfully', user: { id: user.id, email: user.email, role: user.role } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { prisma } = req;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ message: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(400).json({ message: 'Invalid email or password' });

    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'supersecret', { expiresIn: '1d' });

    res.json({ token, user: { id: user.id, email: user.email, role: user.role, name: user.name } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
