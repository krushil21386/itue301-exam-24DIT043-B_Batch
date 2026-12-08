const EventEmitter = require('events');

class AppointmentEventEmitter extends EventEmitter {}

// Export a single shared EventEmitter instance
module.exports = new AppointmentEventEmitter();
