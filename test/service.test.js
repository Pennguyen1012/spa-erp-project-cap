const { test } = require("node:test");
const assert = require("node:assert");
const cds = require("@sap/cds");

const { POST, GET, PATCH, DELETE, axios } = cds.test(__dirname + "/..");
axios.defaults.auth = { username: "reception", password: "reception" };
const as = (name) => ({ auth: { username: name, password: name } });

const uid = (p, n) =>
  `${p}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const T = (n) => uid(1, n),
  C = (n) => uid(2, n),
  S = (n) => uid(3, n),
  R = (n) => uid(4, n);
const DAY = "2026-12-14";

const bookings = async () =>
  (
    await GET(
      `/odata/v4/booking/Bookings?$filter=date eq ${DAY}&$orderby=startTime`,
    )
  ).data.value;

test("optimizeDay (dry run) plans the seeded day without writing", async () => {
  const { data } = await POST("/odata/v4/booking/optimizeDay", {
    date: DAY,
    apply: false,
  });
  console.log(
    `  dry run: assigned ${data.assigned}/14, unassigned ${data.unassignedCount}, restarts ${data.restarts}`,
  );
  data.unassigned.forEach((u) =>
    console.log("   unassigned", u.bookingId.slice(-2), u.reasons),
  );
  assert.ok(data.assigned >= 10, "most seeded bookings should be assignable");
  const slots = (await GET("/odata/v4/booking/TherapistSlots")).data.value;
  assert.strictEqual(slots.length, 0, "dry run must not reserve slots");
});

test("optimizeDay (apply) reserves slots and never double-books", async () => {
  const { data } = await POST("/odata/v4/booking/optimizeDay", {
    date: DAY,
    apply: true,
  });
  assert.ok(data.assigned > 0);
  const slots = (await GET("/odata/v4/booking/TherapistSlots")).data.value;
  const keys = new Set(
    slots.map((s) => `${s.therapist_ID}:${s.date}:${s.slot}`),
  );
  assert.strictEqual(
    keys.size,
    slots.length,
    "no therapist slot is used twice",
  );
  const bs = (await GET("/odata/v4/booking/BedSlots")).data.value;
  assert.strictEqual(
    new Set(bs.map((s) => `${s.bed_ID}:${s.date}:${s.slot}`)).size,
    bs.length,
  );
});

test("business rules hold in the applied plan", async () => {
  const bks = await bookings();
  const th = (await GET("/odata/v4/booking/Therapists")).data.value;
  const bt = (await GET("/odata/v4/booking/BookingTherapists")).data.value;
  const rooms = (await GET("/odata/v4/booking/Rooms")).data.value;
  for (const b of bks.filter((x) => x.status === "Confirmed")) {
    const assigned = bt
      .filter((x) => x.booking_ID === b.ID)
      .map((x) => th.find((t) => t.ID === x.therapist_ID));
    assert.strictEqual(assigned.length, b.guests, "one Lead per guest");
    assert.ok(
      assigned.every((t) => t.seniority !== "Trainee"),
      "auto plan never uses a Trainee alone",
    );
    if (b.isVip)
      assert.ok(
        assigned.every(
          (t) => t.seniority === "Advanced" || t.ID === b.requestedTherapist_ID,
        ),
        "VIP: Advanced, or Standard only on request",
      );
    if (b.genderPreference)
      assert.ok(assigned.every((t) => t.gender === b.genderPreference));
    const room = rooms.find((r) => r.ID === b.room_ID);
    if (b.isVip || b.guests === 2)
      assert.ok(room.isPrivate, "VIP and couples get a private room");
  }
});

test("manual assign rejects a Trainee working alone", async () => {
  const create = await POST("/odata/v4/booking/Bookings", {
    customer_ID: C(1),
    service_ID: S(1),
    date: "2026-12-15",
    startTime: "10:00:00",
    channel: "Hotline",
  });
  const id = create.data.ID;
  await assert.rejects(
    POST(`/odata/v4/booking/Bookings(${id})/BookingService.assign`, {
      therapists: [{ therapist: T(10), role: "Lead" }],
      room: R(1),
    }),
    (e) => /Trainee/.test(JSON.stringify(e.response?.data || e.message)),
  );
});

test("creating a booking off the 15-minute grid is rejected", async () => {
  await assert.rejects(
    POST("/odata/v4/booking/Bookings", {
      customer_ID: C(1),
      service_ID: S(1),
      date: "2026-12-16",
      startTime: "10:10:00",
    }),
    (e) => /15-minute/.test(JSON.stringify(e.response?.data || e.message)),
  );
});

test("a new booking is auto-assigned", async () => {
  const { data } = await POST("/odata/v4/booking/Bookings", {
    customer_ID: C(1),
    service_ID: S(1),
    date: "2026-12-15",
    startTime: "14:00:00",
    channel: "Hotline",
  });
  const saved = (await GET(`/odata/v4/booking/Bookings(${data.ID})`)).data;
  assert.strictEqual(saved.status, "Confirmed");
  assert.ok(saved.room_ID);
});

test("reportAbsence releases the therapist and substitutes", async () => {
  const onDay = new Set((await bookings()).map((b) => b.ID));
  const links = async () =>
    (await GET("/odata/v4/booking/BookingTherapists")).data.value.filter((x) =>
      onDay.has(x.booking_ID),
    );

  const assigned = await links();
  assert.ok(assigned.length > 0, "needs an assigned booking");
  const busy = assigned[0].therapist_ID;

  const { data } = await POST(
    "/odata/v4/booking/reportAbsence",
    {
      therapist: busy,
      fromDate: DAY,
      toDate: DAY,
      reason: "Day off",
    },
    as("shift"),
  );
  assert.ok(data.affected > 0, "at least one booking was affected");
  assert.ok(
    !(await links()).some((x) => x.therapist_ID === busy),
    "absent therapist holds no bookings that day",
  );
});

test("schedule edits and deletes are blocked, notes can change", async () => {
  const [b] = await bookings();
  const url = `/odata/v4/booking/Bookings(${b.ID})`;
  await assert.rejects(
    PATCH(url, { startTime: "20:00:00" }),
    /cancel and rebook/,
  );
  await assert.rejects(PATCH(url, { status: "Pending" }), /cancel and rebook/);
  await assert.rejects(DELETE(url), /use cancel/);
  await PATCH(url, { notes: "Window seat" });
  const saved = (await GET(url)).data;
  assert.strictEqual(saved.notes, "Window seat");
  assert.strictEqual(saved.startTime, b.startTime);
});

test("guests must be 1 or 2", async () => {
  for (const guests of [-1, 0, 3]) {
    await assert.rejects(
      POST("/odata/v4/booking/Bookings", {
        customer_ID: C(1),
        service_ID: S(1),
        date: "2026-12-16",
        startTime: "10:00:00",
        guests,
      }),
      /400|range|guests/i,
      `guests=${guests} should be rejected`,
    );
  }
});

test("an absence needs a therapist and both dates", async () => {
  const count = async () =>
    (await GET("/odata/v4/booking/Absences")).data.value.length;
  const before = await count();
  const full = { therapist: T(1), fromDate: DAY, toDate: DAY };

  for (const field of ["therapist", "fromDate", "toDate"]) {
    await assert.rejects(
      POST(
        "/odata/v4/booking/reportAbsence",
        { ...full, [field]: undefined },
        as("shift"),
      ),
      /are required/,
      `missing ${field} should be rejected`,
    );
  }
  assert.strictEqual(await count(), before, "nothing was saved");
});

test("cancel frees the slots and records each reason", async () => {
  const slots = async (id) =>
    (await GET(`/odata/v4/booking/TherapistSlots?$filter=booking_ID eq ${id}`))
      .data.value;
  const action = (id) =>
    `/odata/v4/booking/Bookings(${id})/BookingService.cancel`;

  await assert.rejects(
    POST(action(uid(7, 999)), { reason: "CustomerRequest" }),
    /404|not found/i,
  );

  for (const reason of ["CustomerRequest", "NoShow"]) {
    const { data } = await POST("/odata/v4/booking/Bookings", {
      customer_ID: C(1),
      service_ID: S(1),
      date: "2026-12-15",
      startTime: "16:00:00",
    });
    assert.ok((await slots(data.ID)).length > 0, "booked before cancelling");
    await assert.rejects(POST(action(data.ID), {}), /reason/i);
    await POST(action(data.ID), { reason });
    await assert.rejects(
      POST(action(data.ID), { reason }),
      /already cancelled/,
    );
    assert.strictEqual((await slots(data.ID)).length, 0);
    const saved = (await GET(`/odata/v4/booking/Bookings(${data.ID})`)).data;
    assert.strictEqual(saved.status, "Cancelled");
    assert.strictEqual(saved.cancelReason, reason);
  }
});

const newBooking = async (extra) =>
  (
    await POST("/odata/v4/booking/Bookings", {
      customer_ID: C(1),
      service_ID: S(1),
      date: "2026-12-15",
      ...extra,
    })
  ).data;
const linksOf = async (id) =>
  (await GET(`/odata/v4/booking/BookingTherapists?$filter=booking_ID eq ${id}`))
    .data.value;
const rowsOf = async (entity, id) =>
  (await GET(`/odata/v4/booking/${entity}?$filter=booking_ID eq ${id}`)).data
    .value;

test("manual assign saves a valid choice", async () => {
  const { ID } = await newBooking({ startTime: "12:00:00" });
  const url = `/odata/v4/booking/Bookings(${ID})/BookingService`;
  const { data: s } = await POST(`${url}.suggest`, {});
  assert.ok(s.plan, "a valid choice exists");
  const therapist = s.plan.therapists[0].id;

  await POST(`${url}.assign`, {
    therapists: [{ therapist, role: "Lead" }],
    room: s.plan.roomId,
  });

  const saved = (await GET(`/odata/v4/booking/Bookings(${ID})`)).data;
  assert.strictEqual(saved.status, "Confirmed");
  assert.strictEqual(saved.room_ID, s.plan.roomId);
  assert.deepStrictEqual(
    (await linksOf(ID)).map((x) => x.therapist_ID),
    [therapist],
  );
  assert.strictEqual(
    (await rowsOf("TherapistSlots", ID)).length,
    4,
    "60 min = 4 slots",
  );
});

test("a couple gets two therapists and a private room", async () => {
  const { ID } = await newBooking({ startTime: "18:00:00", guests: 2 });
  const saved = (await GET(`/odata/v4/booking/Bookings(${ID})`)).data;
  assert.strictEqual(saved.status, "Confirmed");
  assert.strictEqual(saved.isVip, true);

  const links = await linksOf(ID);
  assert.strictEqual(new Set(links.map((x) => x.therapist_ID)).size, 2);
  const room = (await GET(`/odata/v4/booking/Rooms(${saved.room_ID})`)).data;
  assert.strictEqual(room.isPrivate, true);
  const beds = new Set((await rowsOf("BedSlots", ID)).map((x) => x.bed_ID));
  assert.ok(beds.size >= 2, "both guests have a bed");
});
