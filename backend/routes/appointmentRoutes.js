const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const clinicEmitter = require('../events/clinicEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function findAppointmentQuery(idOrNo) {
  return mongoose.isValidObjectId(idOrNo)
    ? { _id: idOrNo }
    : { appointmentNo: idOrNo };
}

function toMidnightUTC(dateStr) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType } = req.body || {};
      const utcDate = toMidnightUTC(date);

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: !doctor
            ? 'Selected doctor does not exist.'
            : 'Selected doctor is currently unavailable.',
        });
      }

      // Prevent double-booking for the same doctor, date, and timeSlot
      const conflict = await Appointment.findOne({
        doctorId,
        date: utcDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor.',
        });
      }

      // Compute fee on the server (ignore any fee sent by client)
      const fee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const randomDigits = Math.floor(100 + Math.random() * 900);
      const appointmentNo = `MS${Date.now()}${randomDigits}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId: doctor._id,
        date: utcDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      const populated = await Appointment.findById(appointment._id)
        .populate('doctorId', 'name specialization')
        .populate('patientId', 'name email phone');

      // Non-blocking background work via EventEmitter
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date,
        timeSlot,
      });

      res.status(201).json({ success: true, appointment: populated });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient only)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, timeSlot: 1 });
    res.json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments (Doctor or Admin)
router.get('/', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ userId: req.user.id });
      if (doctorProfile) {
        filter = { doctorId: doctorProfile._id };
      }
    }

    const appointments = await Appointment.find(filter)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone')
      .sort({ date: 1, timeSlot: 1 });

    res.json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only: forward-only transition)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNextStatus = NEXT_STATUS[appointment.status];
    if (!expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance appointment from status "${appointment.status}".`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus && requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: "${appointment.status}" can only move to "${expectedNextStatus}".`,
      });
    }

    const previousStatus = appointment.status;
    appointment.status = expectedNextStatus;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    clinicEmitter.emit('appointment.statusChanged', {
      appointmentNo: appointment.appointmentNo,
      previousStatus,
      newStatus: expectedNextStatus,
      updatedBy: req.user.id,
    });

    res.json({ success: true, appointment: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only: 403 if not owner, allowed only when booked)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only appointments with status "booked" can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    clinicEmitter.emit('appointment.cancelled', {
      appointmentNo: appointment.appointmentNo,
      cancelledBy: req.user.id,
    });

    res.json({ success: true, appointment: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
