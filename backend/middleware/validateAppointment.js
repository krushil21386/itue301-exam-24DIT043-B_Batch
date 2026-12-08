const mongoose = require('mongoose');
const { ALLOWED_SLOTS } = require('../models/Appointment');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId (ObjectId) is required.',
    });
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({
      success: false,
      message: 'date must be a valid YYYY-MM-DD string.',
    });
  }

  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid calendar date.',
    });
  }

  const todayStr = new Date().toISOString().split('T')[0];
  if (date < todayStr) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}.`,
    });
  }

  if (!visitType || !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be in-person or video.',
    });
  }

  next();
};

module.exports = validateAppointment;
