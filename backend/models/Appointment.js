const mongoose = require('mongoose');

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: {
        values: ALLOWED_SLOTS,
        message: 'Invalid time slot selected',
      },
    },
    visitType: {
      type: String,
      enum: {
        values: ['in-person', 'video'],
        message: 'Visit type must be in-person or video',
      },
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
        message: 'Invalid appointment status',
      },
      default: 'booked',
    },
  },
  {
    collection: 'Appointment',
    timestamps: true,
  }
);

// Compound index to prevent double-booking non-cancelled appointments
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'cancelled' } },
  }
);

// Compound index for fast patient appointment history (newest first)
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.ALLOWED_SLOTS = ALLOWED_SLOTS;
