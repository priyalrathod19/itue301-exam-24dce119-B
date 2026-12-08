const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Export a single shared instance
module.exports = new AppointmentEvents();