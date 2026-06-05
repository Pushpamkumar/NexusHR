const { PrismaClient } = require('@prisma/client');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment configurations
dotenv.config();

const EmployeeProfile = require('../models/EmployeeProfile');

const prisma = new PrismaClient();

const usersToSeed = [
  {
    email: 'admin@company.com',
    password: 'password123',
    role: 'MANAGEMENT_ADMIN',
    firstName: 'Aman',
    lastName: 'Gupta',
    department: 'Management'
  },
  {
    email: 'manager@company.com',
    password: 'password123',
    role: 'SENIOR_MANAGER',
    firstName: 'Siddharth',
    lastName: 'Rao',
    department: 'Engineering'
  },
  {
    email: 'recruiter@company.com',
    password: 'password123',
    role: 'HR_RECRUITER',
    firstName: 'Priya',
    lastName: 'Sharma',
    department: 'Human Resources'
  },
  {
    email: 'employee@company.com',
    password: 'password123',
    role: 'EMPLOYEE',
    firstName: 'Rohan',
    lastName: 'Verma',
    department: 'Engineering'
  }
];

async function main() {
  console.log('Starting database seeding...');

  // 1. Connect MongoDB
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI missing in environment config.');
  }
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB.');

  // Clear existing profiles
  await EmployeeProfile.deleteMany({});
  console.log('Cleared existing MongoDB employee profiles.');

  // 2. Loop through users, insert in Postgres & MongoDB
  const hashedPw = bcrypt.hashSync('password123', 12);
  const currentYear = new Date().getFullYear();

  let managerId = null;

  for (const item of usersToSeed) {
    // Check if user already exists
    let user = await prisma.user.findUnique({
      where: { email: item.email }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: item.email,
          passwordHash: hashedPw,
          role: item.role,
          authProvider: 'email',
          isActive: true
        }
      });
      console.log(`Created SQL User: ${item.email} (${item.role})`);
    } else {
      console.log(`SQL User ${item.email} already exists.`);
    }

    // Keep track of manager ID for employee linkage
    if (item.role === 'SENIOR_MANAGER') {
      managerId = user.id;
    }

    // Seed MongoDB profile
    await EmployeeProfile.create({
      employeeId: user.id,
      firstName: item.firstName,
      lastName: item.lastName,
      gender: item.firstName === 'Priya' ? 'Female' : 'Male',
      dateOfBirth: new Date('1995-05-15'),
      phone: '+91 98765 43210',
      personalEmail: item.email,
      department: item.department,
      managerId: managerId || user.id, // self-managed if first or admin
      status: 'ACTIVE',
      joiningDate: new Date('2024-01-10'),
      bankDetails: {
        accountNumber: '123456789012',
        ifscCode: 'SBIN0001234',
        bankName: 'State Bank of India'
      },
      pan: `ABCDE${Math.floor(1000 + Math.random() * 9000)}F`,
      ssn: `SSN-${Math.floor(100 + Math.random() * 900)}-${Math.floor(10 + Math.random() * 90)}`
    });

    // Seed Leave Balances in SQL
    const leaveTypes = ['CASUAL', 'SICK', 'EARNED', 'MATERNITY_PATERNITY'];
    for (const type of leaveTypes) {
      await prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveType_year: {
            employeeId: user.id,
            leaveType: type,
            year: currentYear
          }
        },
        update: {},
        create: {
          employeeId: user.id,
          leaveType: type,
          allocated: type === 'MATERNITY_PATERNITY' ? 180.0 : type === 'EARNED' ? 15.0 : 12.0,
          used: 0.0,
          pending: 0.0,
          year: currentYear
        }
      });
    }
  }

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await mongoose.disconnect();
  });
