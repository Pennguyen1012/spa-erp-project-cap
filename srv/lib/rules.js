// Pure business rules: no database access, so they can be unit-tested directly.
const { SLOT_COUNT, slotSpan } = require("./time");

const RANK = { Trainee: 0, Standard: 1, Advanced: 2 };

/** Free-slot checks against an occupancy object { t:Set('id:slot'), b:Set('id:slot') } */
const freeRange = (set, id, first, count) => {
  for (let i = first; i < first + count; i++)
    if (set.has(`${id}:${i}`)) return false;
  return true;
};

/** Gender rule: explicit request is hard; default (female customer -> female therapist) is soft for manual. */
function genderRule(ctx, pb) {
  if (pb.genderPref) return { gender: pb.genderPref, explicit: true };
  const c = ctx.customers.get(pb.customerId);
  if (pb.guests === 1 && c && c.gender === "Female")
    return { gender: "Female", explicit: false };
  return null; // male customer: either; couple: only if the customer chose
}

/**
 * Check one therapist for one booking.
 * role: 'Lead' | 'Support'. opts.auto: apply the default gender rule as a hard rule.
 * opts.group: all therapists on this booking [{id, role}] (needed for the Trainee rule).
 */
function therapistCheck(ctx, pb, t, role, occ, opts = {}) {
  const errors = [],
    warnings = [];
  const { auto = false, group = [] } = opts;
  const name = t.name;

  if (!t.active) errors.push(`${name} is inactive`);
  if (ctx.absent.has(t.id)) errors.push(`${name} is absent on ${ctx.date}`);
  const inShift = (ctx.shifts.get(t.id) || []).some(
    (s) => s.start <= pb.startMin && s.end >= pb.endMin,
  );
  if (!inShift) errors.push(`${name} is not on shift for the full booking`);
  if (!freeRange(occ.t, t.id, pb.first, pb.count))
    errors.push(`${name} is already booked in that time`);

  if (t.seniority === "Trainee" && pb.vipEffective)
    errors.push(`${name} is a Trainee: Trainees work regular bookings only`);

  if (role === "Lead") {
    const cat = ctx.categories.get(pb.categoryCode);
    if (!t.categories.has(pb.categoryCode))
      errors.push(`${name} is not permitted for ${pb.categoryCode}`);
    if (cat && RANK[t.seniority] < RANK[cat.minSeniority])
      errors.push(
        `${name} is below the minimum seniority (${cat.minSeniority}) for ${pb.categoryCode}`,
      );
    if (pb.pressure && !t.pressures.has(pb.pressure))
      errors.push(`${name} does not offer ${pb.pressure} pressure`);
    if (pb.language && !t.languages.has(pb.language))
      errors.push(`${name} does not speak ${pb.language}`);
    if (
      pb.vipEffective &&
      t.seniority === "Standard" &&
      pb.requestedId !== t.id
    )
      errors.push(
        `${name} is Standard: Standard therapists take VIP bookings only when requested`,
      );

    const g = genderRule(ctx, pb);
    if (g && t.gender !== g.gender) {
      const msg = `${name} is ${t.gender}; customer expects ${g.gender}`;
      if (g.explicit || auto) errors.push(msg);
      else warnings.push(msg);
    }
  }

  // A Trainee never works alone
  if (t.seniority === "Trainee") {
    const others = group
      .filter((x) => x.id !== t.id)
      .map((x) => ctx.therapists.get(x.id))
      .filter(Boolean);
    if (!others.some((o) => o.seniority !== "Trainee"))
      errors.push(
        `${name} is a Trainee and needs a Standard or Advanced therapist on the same booking`,
      );
  }
  return { errors, warnings };
}

/** Soft score for a Lead (higher = better fit). */
function leadScore(ctx, pb, t) {
  let s = 0;
  if (pb.requestedId === t.id) s += 50;
  const cat = ctx.categories.get(pb.categoryCode);
  if (!pb.vipEffective && cat)
    s -= 5 * Math.max(0, RANK[t.seniority] - RANK[cat.minSeniority]); // keep Advanced for work that needs them
  const c = ctx.customers.get(pb.customerId);
  if (!pb.pressure && c && c.pressure && t.pressures.has(c.pressure)) s += 8;
  return s;
}

/** Rooms (with the beds to reserve) that can host this booking. */
function roomOptions(ctx, pb, occ) {
  const out = [];
  for (const r of ctx.rooms) {
    if (!r.active || r.roomType !== pb.roomType) continue;
    if (pb.vipEffective && !r.isPrivate) continue; // VIP and couples need a private room
    if (r.beds.length < pb.guests) continue;
    const count = Math.min(
      pb.count + Math.ceil(r.prepMinutes / 15),
      SLOT_COUNT - pb.first,
    );
    let bedIds = null;
    if (r.isPrivate) {
      if (r.beds.every((b) => freeRange(occ.b, b, pb.first, count)))
        bedIds = [...r.beds]; // locked: every bed
    } else {
      const free = r.beds.find((b) => freeRange(occ.b, b, pb.first, count));
      if (free) bedIds = [free];
    }
    if (!bedIds) continue;
    let score = 0;
    if (r.isPrivate && !pb.vipEffective) score -= 20; // do not waste private rooms
    if (r.isPrivate) score -= (r.beds.length - pb.guests) * 2;
    out.push({ roomId: r.id, name: r.name, bedIds, slotCount: count, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Full validation of a (manual) assignment. */
function validateAssignment(ctx, pb, therapistList, roomId, occ) {
  const errors = [],
    warnings = [];
  const ids = therapistList.map((x) => x.id);
  if (new Set(ids).size !== ids.length)
    errors.push("The same therapist is listed twice");
  const leads = therapistList.filter((x) => x.role === "Lead");
  if (leads.length !== pb.guests)
    errors.push(
      `${pb.guests} Lead therapist(s) required for ${pb.guests} guest(s); got ${leads.length}`,
    );
  for (const x of therapistList) {
    const t = ctx.therapists.get(x.id);
    if (!t) {
      errors.push(`Unknown therapist ${x.id}`);
      continue;
    }
    const r = therapistCheck(ctx, pb, t, x.role, occ, {
      auto: false,
      group: therapistList,
    });
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }
  let bedIds = null,
    slotCount = 0;
  const opt = roomOptions(ctx, pb, occ).find((o) => o.roomId === roomId);
  if (!roomId) errors.push("A room is required");
  else if (!opt)
    errors.push(
      "Room is not suitable or not free (type, private requirement, beds, or time conflict)",
    );
  else {
    bedIds = opt.bedIds;
    slotCount = opt.slotCount;
  }
  return { errors, warnings, bedIds, slotCount };
}

module.exports = {
  RANK,
  freeRange,
  genderRule,
  therapistCheck,
  leadScore,
  roomOptions,
  validateAssignment,
  slotSpan,
};
