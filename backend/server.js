require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

const requestLogger = require('./middleware/requestLogger');
const authGuard = require('./middleware/authGuard');
const authorize = require('./middleware/authorize');
const validateAppointment = require('./middleware/validateAppointment');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const cache = require('./utils/cache');
const appointmentEvents = require('./events/appointmentEvents');
require('./listeners/reminderListener'); // Register listener once at server startup

const app = express();

// Global Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch((err) => console.error('MongoDB connection failed:', err.message));

// ==========================================
// 1. POST /api/v1/auth/register (Public)
// ==========================================
app.post('/api/v1/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Role is ALWAYS forced to 'patient' regardless of client input
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'patient'
    });

    res.status(201).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 2. POST /api/v1/auth/login (Public)
// ==========================================
app.post('/api/v1/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '1h'
    });

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 3. GET /api/v1/doctors (Public, Cached 60s)
// ==========================================
app.get('/api/v1/doctors', async (req, res, next) => {
  try {
    const cacheKey = 'doctors:all';
    const cachedDoctors = cache.get(cacheKey);

    if (cachedDoctors) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json({ success: true, doctors: cachedDoctors });
    }

    const doctors = await Doctor.find().sort({ name: 1 });
    cache.set(cacheKey, doctors);

    res.setHeader('X-Cache', 'MISS');
    res.status(200).json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 4. PATCH /api/v1/doctors/:id (Doctor Only)
// ==========================================
app.patch('/api/v1/doctors/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    // Invalidate cache so next GET /doctors reflects updated availability
    cache.del('doctors:all');

    res.status(200).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 5. POST /api/v1/appointments (Patient Only)
// ==========================================
app.post(
  '/api/v1/appointments',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
      const bookingDate = req.normalizedDate;

      // (a) Verify doctor exists and is available
      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable'
        });
      }

      // (b) Check for slot clash (non-cancelled appointment for same doctor, date & timeSlot)
      const existingClash = await Appointment.findOne({
        doctorId,
        date: bookingDate,
        timeSlot,
        status: { $ne: 'cancelled' }
      });

      if (existingClash) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor'
        });
      }

      // (c) Compute fee on server (80% rounded for video visits)
      const computedFee =
        visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;

      // (d) Generate unique appointmentNo
      const randomDigits = Math.floor(100 + Math.random() * 900);
      const appointmentNo = `MS${Date.now()}${randomDigits}`;

      // (e) Save appointment and respond 201
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: bookingDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked'
      });

      // Emit async event AFTER preparing response so HTTP response is never blocked
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: bookingDate.toISOString().split('T')[0],
        timeSlot: appointment.timeSlot
      });

      res.status(201).json({ success: true, appointment });
    } catch (err) {
      next(err);
    }
  }
);

// ==========================================
// 6. GET /api/v1/appointments/my (Patient Only)
// ==========================================
app.get('/api/v1/appointments/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 7. PATCH /api/v1/appointments/:id/cancel (Owner Only)
// ==========================================
app.patch('/api/v1/appointments/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate('doctorId', 'name specialization');
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Must be the owner who booked it
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointments' });
    }

    // Allowed only when status is 'booked'
    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment with status '${appointment.status}'`
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// ==========================================
// 8. PATCH /api/v1/appointments/:id/status (Doctor Only)
// ==========================================
app.patch('/api/v1/appointments/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body;
    const VALID_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const currentIndex = VALID_FLOW.indexOf(appointment.status);
    const nextIndex = VALID_FLOW.indexOf(nextStatus);

    // Must move forward strictly by 1 step
    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${nextStatus}'`
      });
    }

    appointment.status = nextStatus;
    await appointment.save();

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// 404 & Global Error Handlers (Must be registered last)
app.use(notFoundHandler);
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`MediSlot Backend running on http://localhost:${PORT}`);
});