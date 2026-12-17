// Database-bound helpers: load a day's context, convert rows, write/release assignments.
const cds = require("@sap/cds");
const { toMin, slotSpan } = require("./time");

async function loadDayContext(date, replanIds = []) {
  const E = cds.entities("spa");
  const rows = async (q) => await q;
  const ths = await rows(SELECT.from(E.Therapists));
  const tc = await rows(SELECT.from(E.TherapistCategories));
  const tp = await rows(SELECT.from(E.TherapistPressures));
  const tl = await rows(SELECT.from(E.TherapistLanguages));
  const cats = await rows(SELECT.from(E.ServiceCategories));
  const svcs = await rows(SELECT.from(E.Services));
  const custs = await rows(SELECT.from(E.Customers));
  const shifts = await rows(SELECT.from(E.Shifts).where({ date }));
  const abs = await rows(
    SELECT.from(E.Absences).where({
      fromDate: { "<=": date },
      toDate: { ">=": date },
    }),
  );
  const rooms = await rows(SELECT.from(E.Rooms));
  const beds = await rows(SELECT.from(E.Beds));
  const tslots = await rows(SELECT.from(E.TherapistSlots).where({ date }));
  const bslots = await rows(SELECT.from(E.BedSlots).where({ date }));

  const therapists = new Map(
    ths.map((t) => [
      t.ID,
      {
        id: t.ID,
        name: t.name,
        gender: t.gender,
        seniority: t.seniority,
        active: t.active !== false,
        categories: new Set(),
        pressures: new Set(),
        languages: new Map(),
      },
    ]),
  );
  tc.forEach((r) =>
    therapists.get(r.therapist_ID)?.categories.add(r.category_code),
  );
  tp.forEach((r) => therapists.get(r.therapist_ID)?.pressures.add(r.pressure));
  tl.forEach((r) =>
    therapists.get(r.therapist_ID)?.languages.set(r.language, r.proficiency),
  );

  const shiftMap = new Map();
  shifts.forEach((s) => {
    const a = shiftMap.get(s.therapist_ID) || [];
    a.push({ start: toMin(s.startTime), end: toMin(s.endTime) });
    shiftMap.set(s.therapist_ID, a);
  });

  const occ = { t: new Set(), b: new Set() };
  const skip = new Set(replanIds);
  tslots
    .filter((r) => !skip.has(r.booking_ID))
    .forEach((r) => occ.t.add(`${r.therapist_ID}:${r.slot}`));
  bslots
    .filter((r) => !skip.has(r.booking_ID))
    .forEach((r) => occ.b.add(`${r.bed_ID}:${r.slot}`));

  return {
    date,
    therapists,
    occ,
    shifts: shiftMap,
    absent: new Set(abs.map((a) => a.therapist_ID)),
    categories: new Map(
      cats.map((c) => [c.code, { code: c.code, minSeniority: c.minSeniority }]),
    ),
    services: new Map(
      svcs.map((s) => [
        s.ID,
        {
          id: s.ID,
          categoryCode: s.category_code,
          durationMin: s.durationMin,
          roomType: s.roomType,
        },
      ]),
    ),
    customers: new Map(
      custs.map((c) => [
        c.ID,
        { id: c.ID, gender: c.gender, pressure: c.preferredPressure },
      ]),
    ),
    rooms: rooms.map((r) => ({
      id: r.ID,
      name: r.name,
      roomType: r.roomType,
      isPrivate: !!r.isPrivate,
      prepMinutes: r.prepMinutes ?? 10,
      active: r.active !== false,
      beds: beds.filter((b) => b.room_ID === r.ID).map((b) => b.ID),
    })),
  };
}

/** Booking row -> planning object. */
function toPlanBooking(row, ctx) {
  const svc = ctx.services.get(row.service_ID);

  if (!svc) {
    throw new Error(`Booking ${row.ID}: unknown service ${row.service_ID}`);
  }

  const startMin = toMin(row.startTime),
    durationMin = svc.durationMin;
  const { first, count } = slotSpan(startMin, durationMin);
  const guests = row.guests || 1;
  return {
    id: row.ID,
    customerId: row.customer_ID,
    serviceId: row.service_ID,
    categoryCode: svc.categoryCode,
    roomType: svc.roomType,
    startMin,
    endMin: startMin + durationMin,
    durationMin,
    first,
    count,
    guests,
    vipEffective: !!row.isVip || guests >= 2,
    pressure: row.pressure || null,
    genderPref: row.genderPreference || null,
    language: row.languageRequired || null,
    requestedId: row.requestedTherapist_ID || null,
  };
}

/** Remove every reservation of a booking. */
async function release(bookingId) {
  const E = cds.entities("spa");
  await DELETE.from(E.TherapistSlots).where({ booking_ID: bookingId });
  await DELETE.from(E.BedSlots).where({ booking_ID: bookingId });
  await DELETE.from(E.BookingTherapists).where({ booking_ID: bookingId });
  await UPDATE(E.Bookings, bookingId).set({ room_ID: null });
}

/** Persist one assignment. therapists: [{id, role}], bedIds + slotCount from the room option. */
async function persist(pb, date, therapists, roomId, bedIds, slotCount) {
  if (
    !therapists?.length ||
    !bedIds?.length ||
    !Number.isInteger(slotCount) ||
    slotCount < pb.count
  ) {
    throw new Error(`Invalid assignment for booking ${pb.id}`);
  }

  const E = cds.entities("spa");
  await INSERT.into(E.BookingTherapists).entries(
    therapists.map((t) => ({
      booking_ID: pb.id,
      therapist_ID: t.id,
      role: t.role,
    })),
  );
  const tRows = [];
  for (const t of therapists)
    for (let i = pb.first; i < pb.first + pb.count; i++)
      tRows.push({ therapist_ID: t.id, date, slot: i, booking_ID: pb.id });
  await INSERT.into(E.TherapistSlots).entries(tRows); // primary key = double-booking guard
  const bRows = [];
  for (const b of bedIds)
    for (let i = pb.first; i < pb.first + slotCount; i++)
      bRows.push({ bed_ID: b, date, slot: i, booking_ID: pb.id });
  await INSERT.into(E.BedSlots).entries(bRows);
  await UPDATE(E.Bookings, pb.id).set({ room_ID: roomId, status: "Confirmed" });
}

module.exports = { loadDayContext, toPlanBooking, release, persist };
