require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany([
      { name: 'Dr. Aarav Mehta', specialization: 'Cardiologist', consultationFee: 800, isAvailable: true },
      { name: 'Dr. Priya Sharma', specialization: 'Dermatologist', consultationFee: 500, isAvailable: true },
      { name: 'Dr. Rohan Patel', specialization: 'Orthopedic', consultationFee: 1000, isAvailable: false }
    ]);
    console.log('Seeded 3 doctors:', doctors.map((d) => `${d.name} (${d._id})`));

    // Create a doctor login account for testing Doctor endpoints & DoctorPanel
    await User.deleteOne({ email: 'doctor@medislot.com' });
    const hashedPassword = await bcrypt.hash('Doctor@123', 10);
    await User.create({
      name: 'Dr. Aarav Mehta',
      email: 'doctor@medislot.com',
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor'
    });
    console.log('Seeded doctor login: doctor@medislot.com / Doctor@123');

    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seedDatabase();