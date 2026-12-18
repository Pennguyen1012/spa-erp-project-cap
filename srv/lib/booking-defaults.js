// Validation and defaults for a NEW booking. Used by the portal service.
const cds = require("@sap/cds");
const { toMin, toTime, gridErrors } = require("./time");

/** Completes the booking data in place. Returns an error message, or null when fine. */
async function prepareNewBooking(d) {
  const E = cds.entities("spa");
  const svc = await SELECT.one.from(E.Services).where({ ID: d.service_ID });
  if (!svc) return "Unknown service";
  if (!d.customer_ID) return "Customer is required";
  if (!d.date || !d.startTime) return "Date and start time are required";
  const start = toMin(d.startTime);
  const errs = gridErrors(start, svc.durationMin);
  if (errs.length) return errs.join("; ");
  d.endTime = toTime(start + svc.durationMin);
  d.guests = d.guests || 1;
  if (d.guests < 1 || d.guests > 2) return "Guests must be 1 or 2 (couple)";
  if (d.guests === 2) d.isVip = true; // couples use private rooms
  d.status = "Pending";
  d.room_ID = null;
  return null;
}

module.exports = { prepareNewBooking };
