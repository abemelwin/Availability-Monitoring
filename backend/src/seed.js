/**
 * Database Seed Script
 * Creates an admin user, 18 sample branches, and technicians for each branch.
 *
 * Usage: node src/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Branch = require('./models/Branch');

const BRANCHES = [
  { name: 'Manila Central', code: 'MNL', city: 'Manila', province: 'Metro Manila' },
  { name: 'Quezon City', code: 'QC', city: 'Quezon City', province: 'Metro Manila' },
  { name: 'Makati', code: 'MKT', city: 'Makati', province: 'Metro Manila' },
  { name: 'Pasig', code: 'PSG', city: 'Pasig', province: 'Metro Manila' },
  { name: 'Taguig', code: 'TGG', city: 'Taguig', province: 'Metro Manila' },
  { name: 'Cebu', code: 'CEB', city: 'Cebu City', province: 'Cebu' },
  { name: 'Davao', code: 'DVO', city: 'Davao City', province: 'Davao del Sur' },
  { name: 'Iloilo', code: 'ILO', city: 'Iloilo City', province: 'Iloilo' },
  { name: 'Bacolod', code: 'BAC', city: 'Bacolod City', province: 'Negros Occidental' },
  { name: 'Cagayan de Oro', code: 'CDO', city: 'Cagayan de Oro', province: 'Misamis Oriental' },
  { name: 'Zamboanga', code: 'ZAM', city: 'Zamboanga City', province: 'Zamboanga del Sur' },
  { name: 'Baguio', code: 'BAG', city: 'Baguio City', province: 'Benguet' },
  { name: 'Pampanga', code: 'PAM', city: 'San Fernando', province: 'Pampanga' },
  { name: 'Laguna', code: 'LAG', city: 'Santa Rosa', province: 'Laguna' },
  { name: 'Batangas', code: 'BTG', city: 'Batangas City', province: 'Batangas' },
  { name: 'Cavite', code: 'CAV', city: 'Imus', province: 'Cavite' },
  { name: 'Bulacan', code: 'BUL', city: 'Malolos', province: 'Bulacan' },
  { name: 'General Santos', code: 'GEN', city: 'General Santos', province: 'South Cotabato' },
];

const STATUSES = ['available', 'unavailable', 'on_job', 'offline'];

const seed = async () => {
  try {
    await connectDB();
    console.log('Connected to database. Starting seed...\n');

    // Clear existing data
    await User.deleteMany({});
    await Branch.deleteMany({});
    console.log('Cleared existing users and branches.\n');

    // Create admin user
    const admin = await User.create({
      firstName: 'System',
      lastName: 'Admin',
      email: 'admin@techavail.com',
      password: 'admin123',
      role: 'admin',
      phone: '09170000000',
      status: 'available',
    });
    console.log(`Created admin: ${admin.email} (password: admin123)`);

    // Create branches
    const createdBranches = [];
    for (const b of BRANCHES) {
      const branch = await Branch.create({
        name: b.name,
        code: b.code,
        address: { city: b.city, province: b.province },
      });
      createdBranches.push(branch);
    }
    console.log(`Created ${createdBranches.length} branches.\n`);

    // Create a branch manager and 3 technicians per branch
    let techCount = 0;
    let managerCount = 0;

    for (const branch of createdBranches) {
      // Branch manager
      const manager = await User.create({
        firstName: `Manager`,
        lastName: branch.code,
        email: `manager.${branch.code.toLowerCase()}@techavail.com`,
        password: 'manager123',
        role: 'branch_manager',
        branch: branch._id,
        phone: `0917${String(managerCount + 1).padStart(7, '0')}`,
        status: 'available',
      });

      // Assign manager to branch
      await Branch.findByIdAndUpdate(branch._id, { manager: manager._id });
      managerCount++;

      // Technicians (3 per branch)
      for (let i = 1; i <= 3; i++) {
        const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
        await User.create({
          firstName: `Tech${i}`,
          lastName: branch.code,
          email: `tech${i}.${branch.code.toLowerCase()}@techavail.com`,
          password: 'tech123',
          role: 'technician',
          branch: branch._id,
          phone: `0918${String(techCount + 1).padStart(7, '0')}`,
          status,
        });
        techCount++;
      }
    }

    console.log(`Created ${managerCount} branch managers.`);
    console.log(`Created ${techCount} technicians.\n`);
    console.log('--- Seed Summary ---');
    console.log(`Admin:    admin@techavail.com / admin123`);
    console.log(`Managers: manager.<code>@techavail.com / manager123`);
    console.log(`Techs:    tech<n>.<code>@techavail.com / tech123`);
    console.log(`Example:  manager.mnl@techavail.com, tech1.mnl@techavail.com`);
    console.log('\nDone!');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seed();
