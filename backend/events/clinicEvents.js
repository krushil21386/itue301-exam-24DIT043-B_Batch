const EventEmitter = require('events');

class ClinicEventEmitter extends EventEmitter {}

const clinicEmitter = new ClinicEventEmitter();

// Asynchronous background listeners (non-blocking)
clinicEmitter.on('appointment.booked', ({ appointmentNo, patientEmail, doctorName, date, timeSlot, fee }) => {
  setImmediate(() => {
    console.log(
      `[EventEmitter:BG] Confirmation queued for ${appointmentNo} -> Patient: ${patientEmail}, Doctor: ${doctorName}, Slot: ${date} ${timeSlot}, Fee: ₹${fee}`
    );
  });
});

clinicEmitter.on('appointment.statusChanged', ({ appointmentNo, previousStatus, newStatus, updatedBy }) => {
  setImmediate(() => {
    console.log(
      `[EventEmitter:BG] Status notification for ${appointmentNo}: ${previousStatus} -> ${newStatus} (by ${updatedBy})`
    );
  });
});

clinicEmitter.on('appointment.cancelled', ({ appointmentNo, cancelledBy }) => {
  setImmediate(() => {
    console.log(
      `[EventEmitter:BG] Cancellation alert for ${appointmentNo} processed (by ${cancelledBy})`
    );
  });
});

module.exports = clinicEmitter;
