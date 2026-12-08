const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const clinicEmitter = require('../events/clinicEvents');

const router = express.Router();

// POST /api/v1/appointments (Protected: Patient/Doctor/Admin)
router.post('/', authGuard, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: 'Selected doctor not found.' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ message: 'Selected doctor is currently unavailable.' });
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
      patientEmail: req.user.email,
      doctorName: doctor.name,
      date,
      timeSlot,
      fee,
    });

    res.status(201).json({ appointment: populated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/my (Protected: logged-in patient's bookings)
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, timeSlot: 1 });
    res.json({ appointments });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments (Protected + Role-restricted: doctor or admin)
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

    res.json({ appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:appointmentNo/status (Protected + Role-restricted: doctor or admin)
router.patch('/:appointmentNo/status', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedTransitions = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
    if (!allowedTransitions.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const appointment = await Appointment.findOne({ appointmentNo: req.params.appointmentNo });
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const previousStatus = appointment.status;
    appointment.status = status;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');

    clinicEmitter.emit('appointment.statusChanged', {
      appointmentNo: appointment.appointmentNo,
      previousStatus,
      newStatus: status,
      updatedBy: req.user.email,
    });

    res.json({ appointment: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:appointmentNo/cancel (Protected: patient cancels own booked appointment)
router.patch('/:appointmentNo/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne({ appointmentNo: req.params.appointmentNo });
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    if (
      req.user.role === 'patient' &&
      appointment.patientId.toString() !== req.user.id
    ) {
      return res.status(403).json({ message: 'You can only cancel your own appointments.' });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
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
      cancelledBy: req.user.email,
    });

    res.json({ appointment: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
