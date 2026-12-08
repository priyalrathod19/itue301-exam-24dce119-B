const mongoose = require('mongoose');

const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Invalid or missing doctorId' });
  }

  if (!date) {
    return res.status(400).json({ success: false, message: 'Appointment date is required' });
  }

  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Invalid date format' });
  }

  // Normalize today and requested date to UTC midnight for accurate comparison
  const todayUTC = new Date();
  todayUTC.setUTCHours(0, 0, 0, 0);
  const bookingDateUTC = new Date(Date.UTC(parsedDate.getUTCFullYear(), parsedDate.getUTCMonth(), parsedDate.getUTCDate()));

  if (bookingDateUTC < todayUTC) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}` });
  }

  if (visitType && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' });
  }

  // Attach normalized UTC midnight date to req so controller uses the exact same Date object
  req.normalizedDate = bookingDateUTC;
  next();
};

module.exports = validateAppointment;