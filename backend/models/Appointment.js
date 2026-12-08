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
      type: String,
      required: [true, 'Appointment date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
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
      required: [true, 'Visit type is required'],
      enum: {
        values: ['in-person', 'video'],
        message: 'Visit type must be in-person or video',
      },
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
      min: [80, 'Fee must be at least ₹80'],
      max: [10000, 'Fee cannot exceed ₹10,000'],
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

// Prevent double-booking for the same doctor, date, and timeSlot when not cancelled
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'cancelled' } },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.ALLOWED_SLOTS = ALLOWED_SLOTS;
