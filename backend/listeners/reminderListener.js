const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start [${startTs}] Appt ${appointmentNo} | ${doctorName} | ${date} ${timeSlot}`
    );

    // Simulate 2-second SMS reminder delivery without blocking HTTP response
    await delay(2000);

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done  [${doneTs}] SMS sent for Appt ${appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
