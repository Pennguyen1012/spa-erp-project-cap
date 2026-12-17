const cds = require("@sap/cds");
const {
  loadDayContext,
  toPlanBooking,
  release,
  persist,
} = require("./lib/context");
const { optimize, options } = require("./lib/optimizer");
const { validateAssignment } = require("./lib/rules");
const { toMin, toTime, gridErrors } = require("./lib/time");

const keyOf = (p) => (p && p.ID ? p.ID : p);
const toPlanItem = (a) => ({
  bookingId: a.bookingId,
  roomId: a.roomId,
  roomName: a.roomName,
  therapists: a.therapists.map((t) => ({
    id: t.id,
    name: t.name,
    role: t.role,
  })),
});

module.exports = class BookingService extends cds.ApplicationService {
  async init() {
    const E = cds.entities("spa");

    /** Plan the given bookings of one date; optionally write the result. */
    const plan = async (date, bookingIds, apply) => {
      const rows = await SELECT.from(E.Bookings).where({
        ID: { in: bookingIds },
      });
      const ctx = await loadDayContext(date, bookingIds);
      const pbs = rows.map((r) => toPlanBooking(r, ctx));
      const result = optimize(ctx, pbs);
      if (apply) {
        const byId = new Map(pbs.map((p) => [p.id, p]));
        for (const a of result.assignments) {
          await release(a.bookingId);
          await persist(
            byId.get(a.bookingId),
            date,
            a.therapists.map((t) => ({ id: t.id, role: "Lead" })),
            a.roomId,
            a.bedIds,
            a.slotCount,
          );
        }
        for (const u of result.unassigned)
          await UPDATE(E.Bookings, u.bookingId).set({ status: "Pending" });
      }
      return result;
    };
    const asPlanResult = (date, apply, r) => ({
      date,
      applied: !!apply,
      objective: r.objective,
      restarts: r.restarts,
      assigned: r.assignments.length,
      unassignedCount: r.unassigned.length,
      assignments: r.assignments.map(toPlanItem),
      unassigned: r.unassigned,
    });

    // ---------- create: derive end time, validate the slot grid ----------
    this.before("CREATE", "Bookings", async (req) => {
      const d = req.data;
      const svc = await SELECT.one.from(E.Services).where({ ID: d.service_ID });
      if (!svc) return req.error(400, "Unknown service");
      if (!d.customer_ID) return req.error(400, "Customer is required");
      if (!d.date || !d.startTime)
        return req.error(400, "Date and start time are required");
      const start = toMin(d.startTime);
      const errs = gridErrors(start, svc.durationMin);
      if (errs.length) return req.error(400, errs.join("; "));
      d.endTime = toTime(start + svc.durationMin);
      d.guests = d.guests || 1;
      if (d.guests > 2)
        return req.error(400, "Maximum 2 guests per booking (couple)");
      if (d.guests === 2) d.isVip = true; // couples use private rooms
      d.status = "Pending";
      d.room_ID = null;
    });

    // ---------- auto-assign (admin switch in Settings) ----------
    this.after("CREATE", "Bookings", async (data, req) => {
      const s = await SELECT.one.from(E.Settings).where({ ID: 1 });
      if (s && s.autoAssign === false) return;
      const r = await plan(req.data.date, [req.data.ID], true);
      if (r.unassigned.length)
        req.info(`Saved as Pending: ${r.unassigned[0].reasons.join("; ")}`);
    });

    // ---------- suggest: ranked candidates, nothing written ----------
    this.on("suggest", "Bookings", async (req) => {
      const id = keyOf(req.params[0]);
      const row = await SELECT.one.from(E.Bookings).where({ ID: id });
      if (!row) return req.reject(404, "Booking not found");
      const ctx = await loadDayContext(row.date, [id]);
      const pb = toPlanBooking(row, ctx);
      const o = options(ctx, pb, ctx.occ);
      const r = optimize(ctx, [pb], { timeMs: 200, maxRestarts: 5 });
      return {
        feasible: r.assignments.length === 1,
        therapistOptions: o.leads.map((l) => ({
          id: l.id,
          name: l.name,
          score: l.score,
        })),
        roomOptions: o.rooms.map((x) => ({
          id: x.roomId,
          name: x.name,
          score: x.score,
        })),
        plan: r.assignments.length ? toPlanItem(r.assignments[0]) : null,
        reasons: r.unassigned.length ? r.unassigned[0].reasons : [],
      };
    });

    // ---------- assign: manual, validated with the same rules ----------
    this.on("assign", "Bookings", async (req) => {
      const id = keyOf(req.params[0]);
      const row = await SELECT.one.from(E.Bookings).where({ ID: id });
      if (!row) return req.reject(404, "Booking not found");
      if (row.status === "Cancelled")
        return req.reject(400, "Booking is cancelled");
      const ctx = await loadDayContext(row.date, [id]);
      const pb = toPlanBooking(row, ctx);
      const list = (req.data.therapists || []).map((x) => ({
        id: x.therapist,
        role: x.role || "Lead",
      }));
      const v = validateAssignment(ctx, pb, list, req.data.room, ctx.occ);
      if (v.errors.length) return req.reject(400, v.errors.join("; "));
      v.warnings.forEach((w) => req.warn(w));
      await release(id);
      await persist(pb, row.date, list, req.data.room, v.bedIds, v.slotCount);
      return SELECT.one.from(req.subject);
    });

    this.on("cancel", "Bookings", async (req) => {
      const id = keyOf(req.params[0]);
      const row = await SELECT.one.from(E.Bookings).where({ ID: id });
      if (!row) {
        return req.reject(404, "Booking not found");
      }
      if (row.status === "Cancelled") {
        return req.reject(400, "Booking is already cancelled");
      }
      const { reason } = req.data;
      if (!["CustomerRequest", "NoShow"].includes(reason)) {
        return req.reject(
          400,
          "cancellation reason must be CustomerRequest or NoShow",
        );
      }
      await release(id);
      await UPDATE(E.Bookings, id).set({
        status: "Cancelled",
        cancelReason: reason,
      });
      return SELECT.one.from(req.subject);
    });

    // ---------- 3C: optimize one day ----------
    this.on("optimizeDay", async (req) => {
      const { date, apply } = req.data;
      const rows = await SELECT.from(E.Bookings).where({
        date,
        status: { in: ["Pending", "NeedsReassign"] },
      });
      if (!rows.length)
        return asPlanResult(date, apply, {
          assignments: [],
          unassigned: [],
          objective: 0,
          restarts: 0,
        });
      return asPlanResult(
        date,
        apply,
        await plan(
          date,
          rows.map((r) => r.ID),
          apply,
        ),
      );
    });

    // ---------- 1C: absence -> release affected bookings -> re-plan (substitution) ----------
    this.on("reportAbsence", async (req) => {
      const { therapist, fromDate, toDate, reason } = req.data;
      if (!therapist || !toDate || !fromDate) {
        return req.reject(400, "therapist, toDate, fromDate are required");
      }
      if (toDate < fromDate)
        return req.reject(400, "toDate is before fromDate");
      await INSERT.into(E.Absences).entries({
        therapist_ID: therapist,
        fromDate,
        toDate,
        reason,
      });
      const slots = await SELECT.from(E.TherapistSlots).where({
        therapist_ID: therapist,
        date: { between: fromDate, and: toDate },
      });
      const affected = [
        ...new Map(slots.map((s) => [s.booking_ID, s.date])).entries(),
      ]; // [bookingId, date]
      for (const [bid] of affected) {
        await release(bid);
        await UPDATE(E.Bookings, bid).set({ status: "NeedsReassign" });
      }
      const byDate = new Map();
      affected.forEach(([bid, date]) =>
        byDate.set(date, [...(byDate.get(date) || []), bid]),
      );
      let reassigned = 0;
      const still = [];
      for (const [date, ids] of byDate) {
        const r = await plan(date, ids, true);
        reassigned += r.assignments.length;
        r.unassigned.forEach((u) => {
          still.push(u.bookingId);
        });
        for (const u of r.unassigned)
          await UPDATE(E.Bookings, u.bookingId).set({
            status: "NeedsReassign",
          });
      }
      return { affected: affected.length, reassigned, stillUnassigned: still };
    });

    // ---------- guard: schedule changes must not bypass the slot grid ----------
    const EDITABLE = [
      "ID",
      "notes",
      "depositPaid",
      "channel",
      "modifiedAt",
      "modifiedBy",
    ];

    this.before("UPDATE", "Bookings", (req) => {
      const blocked = Object.keys(req.data).filter(
        (f) => !EDITABLE.includes(f),
      );
      if (blocked.length)
        return req.reject(
          400,
          `Cannot edit ${blocked.join(", ")}: cancel and rebook instead`,
        );
    });

    this.before("DELETE", "Bookings", (req) =>
      req.reject(405, "Bookings cannot be deleted: use cancel instead"),
    );

    return super.init();
  }
};
