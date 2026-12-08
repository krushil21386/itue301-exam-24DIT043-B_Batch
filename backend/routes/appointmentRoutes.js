const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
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

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType } = req.body;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: 'Selected doctor not found.',
        });
      }
      if (!doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor is currently unavailable.',
        });
      }

      // Prevent double-booking for the same doctor, date, and timeSlot
      const conflict = await Appointment.findOne({
        doctorId,
        date,
        timeSlot,
        status: { $ne: 'cancelled' },
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: 'This time slot is already booked for the selected doctor.',
        });
      }

      // Fee rule: consultationFee, or 80% rounded to nearest rupee for video
      const fee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const count = await Appointment.countDocuments();
      const appointmentNo = `MS-${String(1001 + count + Math.floor(Math.random() * 90)).padStart(4, '0')}-${Date.now().toString().slice(-3)}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId: doctor._id,
        date,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      const populated = await Appointment.findById(appointment._id)
        .populate('doctorId', 'name specialization consultationFee')
        .populate('patientId', 'name email phone');

      // Non-blocking background work via EventEmitter
      clinicEmitter.emit('appointment.booked', {
        appointmentNo: appointment.appointmentNo,
        patientId: req.user.id,
        doctorName: doctor.name,
        date,
        timeSlot,
        fee,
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
      .populate('doctorId', 'name specialization consultationFee')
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

// PATCH /api/v1/appointments/:id/status (Doctor only: move appointment to next status)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const allowedStatuses = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
    const requestedStatus = req.body?.status;
    const nextStatus = requestedStatus || NEXT_STATUS[appointment.status];

    if (!nextStatus || !allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'No valid next status available for this appointment.',
      });
    }

    const previousStatus = appointment.status;
    appointment.status = nextStatus;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    clinicEmitter.emit('appointment.statusChanged', {
      appointmentNo: appointment.appointmentNo,
      previousStatus,
      newStatus: nextStatus,
      updatedBy: req.user.id,
    });

    res.json({ success: true, appointment: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only: 403 if not owner)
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
