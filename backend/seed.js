require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({}),
    Doctor.deleteMany({}),
    Appointment.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);

  const [patient, doctorUser1, doctorUser2, admin] = await User.create([
    {
      name: 'Aarav Patel',
      email: 'patient@medislot.com',
      password: passwordHash,
      phone: '9876543210',
      role: 'patient',
    },
    {
      name: 'Dr. Meera Shah',
      email: 'doctor@medislot.com',
      password: passwordHash,
      phone: '9876543211',
      role: 'doctor',
    },
    {
      name: 'Dr. Rohan Desai',
      email: 'rohan@medislot.com',
      password: passwordHash,
      phone: '9876543212',
      role: 'doctor',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.com',
      password: passwordHash,
      phone: '9876543213',
      role: 'admin',
    },
  ]);

  const doctors = await Doctor.create([
    {
      name: 'Dr. Meera Shah',
      specialization: 'General Physician',
      consultationFee: 500,
      isAvailable: true,
      userId: doctorUser1._id,
    },
    {
      name: 'Dr. Rohan Desai',
      specialization: 'Cardiologist',
      consultationFee: 900,
      isAvailable: true,
      userId: doctorUser2._id,
    },
    {
      name: 'Dr. Kavita Joshi',
      specialization: 'Dermatologist',
      consultationFee: 650,
      isAvailable: true,
    },
    {
      name: 'Dr. Vikram Mehta',
      specialization: 'Orthopedic',
      consultationFee: 800,
      isAvailable: false,
    },
  ]);

  await Appointment.create([
    {
      appointmentNo: 'MS-1001',
      patientId: patient._id,
      doctorId: doctors[0]._id,
      date: new Date('2026-12-09T00:00:00.000Z'),
      timeSlot: '09:30',
      visitType: 'video',
      fee: 400,
      status: 'booked',
    },
    {
      appointmentNo: 'MS-1002',
      patientId: patient._id,
      doctorId: doctors[1]._id,
      date: new Date('2026-12-09T00:00:00.000Z'),
      timeSlot: '11:00',
      visitType: 'in-person',
      fee: 900,
      status: 'checked-in',
    },
  ]);

  console.log('Seeded users, doctors, and appointments successfully!');
  console.log('Demo credentials (password: password123):');
  console.log('  Patient: patient@medislot.com');
  console.log('  Doctor:  doctor@medislot.com');
  console.log('  Admin:   admin@medislot.com');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
