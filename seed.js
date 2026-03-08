const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcrypt');

async function main() {
  console.log('--- Seeding Delta Airlines V2 Data ---');

  // 1. Aircraft (Delta Fleet)
  const aircraftData = [
    { tail_number: 'N301DN', model: 'A321-200', status: 'AVAILABLE' },
    { tail_number: 'N302DN', model: 'A321-200', status: 'AVAILABLE' },
    { tail_number: 'N801NW', model: 'A330-300', status: 'AVAILABLE' },
    { tail_number: 'N802NW', model: 'A330-300', status: 'MAINTENANCE' },
    { tail_number: 'N3731T', model: 'B737-800', status: 'AVAILABLE' },
    { tail_number: 'N3732T', model: 'B737-800', status: 'AVAILABLE' },
    { tail_number: 'N501US', model: 'B757-200', status: 'AVAILABLE' },
  ];
  for (const ac of aircraftData) {
    await prisma.aircraft.upsert({
      where: { tail_number: ac.tail_number },
      update: {},
      create: ac,
    });
  }
  console.log('✅ Aircraft seeded');

  // 2. Clear out older flights and assignments for a fresh slate
  await prisma.assignment.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.leaveRequest.deleteMany();

  // Create an Admin if not exists
  const adminPwd = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@delta.com' },
    update: {},
    create: {
      email: 'admin@delta.com', password_hash: adminPwd, role: 'ADMIN', name: 'Master Admin'
    }
  });

  console.log('✅ DB Seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
