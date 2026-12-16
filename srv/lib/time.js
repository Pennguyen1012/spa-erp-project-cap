// Slot grid: 15-minute slots from 09:00 to 21:00 (48 slots, index 0..47)
const OPEN_MIN = 9 * 60;
const CLOSE_MIN = 21 * 60;
const SLOT_MIN = 15;
const SLOT_COUNT = (CLOSE_MIN - OPEN_MIN) / SLOT_MIN;

const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};

const toTime = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}:00`;

/**First slot index and number of slots for a start time and a length in minutes. */
const slotSpan = (startMin, minutes) => ({
  first: (startMin - OPEN_MIN) / SLOT_MIN,
  count: Math.ceil(minutes / SLOT_MIN),
});

/** Returns an array of error strings (empty when the time fits the grid) */
function gridErrors(startMin, durationMin) {
  const errors = [];
  if ((startMin - OPEN_MIN) % SLOT_MIN !== 0) {
    errors.push("Start time must be on a 15-minute boundary");
  }
  if (startMin < OPEN_MIN) {
    errors.push("Start time is before opening (09:00)");
  }
  if (startMin + durationMin > CLOSE_MIN) {
    errors.push("Booking would end after closing (21:00)");
  }

  return errors;
}

module.exports = {
  OPEN_MIN,
  CLOSE_MIN,
  SLOT_MIN,
  SLOT_COUNT,
  toMin,
  toTime,
  slotSpan,
  gridErrors,
};
