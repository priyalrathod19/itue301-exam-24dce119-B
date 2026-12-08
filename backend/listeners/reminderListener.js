const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    console.log(`[REMINDER] start at ${new Date().toISOString()} for ${payload.appointmentNo}`);

    // Simulate a 2-second SMS reminder delay without blocking the HTTP response
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done at ${new Date().toISOString()} — SMS sent for ${payload.appointmentNo} (${payload.doctorName}, ${payload.date} at ${payload.timeSlot})`
    );
  } catch (err) {
    // Catch and log errors so the listener never crashes the Node server
    console.error('[REMINDER] error:', err.message);
  }
});