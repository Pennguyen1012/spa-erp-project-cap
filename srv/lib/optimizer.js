// Day optimizer (decision 3C: global optimization across the day's bookings).
// Engine: most-constrained-first construction with randomized restarts,
// an eject-and-reinsert repair step, and hill-climbing. No optimality guarantee;
// it is reproducible (seeded) and bounded in time. Swap this file to change the engine.
const { therapistCheck, leadScore, roomOptions } = require("./rules");

const W_ASSIGNED = 10000; // an assigned booking always beats any soft gain
const BALANCE_DIV = 200; // workload balance: penalty = sum(minutes^2) / BALANCE_DIV

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cloneOcc = (o) => ({ t: new Set(o.t), b: new Set(o.b) });

/** Eligible Leads for a booking, sorted by soft score (auto mode: default gender rule is hard). */
function leadOptions(ctx, pb, occ) {
  const out = [];
  for (const t of ctx.therapists.values()) {
    if (t.seniority === "Trainee") continue; // v1: Trainees are paired manually as Support/Lead
    const r = therapistCheck(ctx, pb, t, "Lead", occ, { auto: true });
    if (r.errors.length === 0)
      out.push({ id: t.id, name: t.name, score: leadScore(ctx, pb, t) });
  }
  return out.sort((a, b) => b.score - a.score);
}

function options(ctx, pb, occ) {
  return { leads: leadOptions(ctx, pb, occ), rooms: roomOptions(ctx, pb, occ) };
}
const feasible = (pb, o) => o.leads.length >= pb.guests && o.rooms.length >= 1;

function newState(baseOcc) {
  return {
    assign: new Map(),
    occ: cloneOcc(baseOcc),
    minutes: new Map(),
    soft: 0,
  };
}

function marginal(state, tid, d) {
  const m = state.minutes.get(tid) || 0;
  return ((m + d) ** 2 - m ** 2) / BALANCE_DIV;
}

/** Pick therapists (balanced, optionally randomized) and a room. */
function choose(state, pb, o, rng, randomness) {
  const ranked = o.leads
    .map((l) => ({
      ...l,
      adj:
        l.score -
        marginal(state, l.id, pb.durationMin) +
        (randomness ? rng() * randomness : 0),
    }))
    .sort((a, b) => b.adj - a.adj);
  const leads = ranked.slice(0, pb.guests);
  const rooms = o.rooms
    .map((r) => ({
      ...r,
      adj: r.score + (randomness ? rng() * randomness : 0),
    }))
    .sort((a, b) => b.adj - a.adj);
  return { leads, room: rooms[0] };
}

function place(state, pb, ch) {
  for (const l of ch.leads) {
    for (let i = pb.first; i < pb.first + pb.count; i++)
      state.occ.t.add(`${l.id}:${i}`);
    state.minutes.set(l.id, (state.minutes.get(l.id) || 0) + pb.durationMin);
  }
  for (const b of ch.room.bedIds)
    for (let i = pb.first; i < pb.first + ch.room.slotCount; i++)
      state.occ.b.add(`${b}:${i}`);
  const soft = ch.leads.reduce((s, l) => s + l.score, 0) + ch.room.score;
  state.soft += soft;
  state.assign.set(pb.id, { ...ch, soft });
}

function unplace(state, pb) {
  const ch = state.assign.get(pb.id);
  if (!ch) return null;
  for (const l of ch.leads) {
    for (let i = pb.first; i < pb.first + pb.count; i++)
      state.occ.t.delete(`${l.id}:${i}`);
    state.minutes.set(l.id, state.minutes.get(l.id) - pb.durationMin);
  }
  for (const b of ch.room.bedIds)
    for (let i = pb.first; i < pb.first + ch.room.slotCount; i++)
      state.occ.b.delete(`${b}:${i}`);
  state.soft -= ch.soft;
  state.assign.delete(pb.id);
  return ch;
}

function objective(state) {
  let bal = 0;
  for (const m of state.minutes.values()) bal += m * m;
  return state.assign.size * W_ASSIGNED + state.soft - bal / BALANCE_DIV;
}

const overlaps = (a, b) => a.startMin < b.endMin && b.startMin < a.endMin;

function construct(ctx, pbs, baseOcc, rng, randomness) {
  const state = newState(baseOcc);
  let remaining = [...pbs];
  const unassigned = [];
  while (remaining.length) {
    // most constrained booking first (fewest candidate Leads, then fewest rooms)
    let best = null;
    for (const pb of remaining) {
      const o = options(ctx, pb, state.occ);
      const key = feasible(pb, o)
        ? o.leads.length * 100 + o.rooms.length + (randomness ? rng() * 0.9 : 0)
        : -1;
      if (key === -1) continue;
      if (!best || key < best.key) best = { pb, o, key };
    }
    if (!best) {
      unassigned.push(...remaining);
      break;
    }
    place(state, best.pb, choose(state, best.pb, best.o, rng, randomness));
    remaining = remaining.filter((p) => p !== best.pb);
    // anything that became infeasible is parked as unassigned for the repair step
    const stuck = remaining.filter(
      (p) => !feasible(p, options(ctx, p, state.occ)),
    );
    if (stuck.length) {
      unassigned.push(...stuck);
      remaining = remaining.filter((p) => !stuck.includes(p));
    }
  }
  return { state, unassigned };
}

/** Repair: try to fit each unassigned booking by temporarily ejecting one overlapping booking. */
function repair(ctx, state, unassigned, byId, rng) {
  let progress = true;
  while (progress) {
    progress = false;
    for (const u of [...unassigned]) {
      const candidates = [...state.assign.keys()]
        .map((id) => byId.get(id))
        .filter((a) => overlaps(a, u));
      for (const a of candidates.sort(() => rng() - 0.5)) {
        const ejected = unplace(state, a);
        const ou = options(ctx, u, state.occ);
        if (feasible(u, ou)) {
          place(state, u, choose(state, u, ou, rng, 0));
          const oa = options(ctx, a, state.occ);
          if (feasible(a, oa)) {
            place(state, a, choose(state, a, oa, rng, 0));
            unassigned.splice(unassigned.indexOf(u), 1);
            progress = true;
            break;
          }
          unplace(state, u); // swapping one for the other gains nothing
        }
        place(state, a, ejected); // revert
      }
    }
  }
}

/** Hill-climb: re-place each booking if the whole-day objective improves. */
function improve(ctx, state, byId, rng, passes = 2) {
  for (let p = 0; p < passes; p++) {
    const ids = [...state.assign.keys()].sort(() => rng() - 0.5);
    for (const id of ids) {
      const pb = byId.get(id);
      const before = objective(state);
      const old = unplace(state, pb);
      const o = options(ctx, pb, state.occ);
      if (feasible(pb, o)) {
        place(state, pb, choose(state, pb, o, rng, 0));
        if (objective(state) + 1e-9 < before) {
          unplace(state, pb);
          place(state, pb, old);
        }
      } else place(state, pb, old);
    }
  }
}

/** Why a booking could not be assigned (against fixed reservations only). */
function diagnose(ctx, pb, baseOcc) {
  const tally = new Map();
  let eligible = 0,
    total = 0;
  for (const t of ctx.therapists.values()) {
    if (t.seniority === "Trainee") continue;
    total++;
    const r = therapistCheck(ctx, pb, t, "Lead", baseOcc, { auto: true });
    if (r.errors.length === 0) eligible++;
    else {
      const key = r.errors[0].replace(t.name, "<therapist>");
      tally.set(key, (tally.get(key) || 0) + 1);
    }
  }
  const reasons = [...tally.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, n]) => `${n} of ${total}: ${k}`);
  const rooms = roomOptions(ctx, pb, baseOcc).length;
  if (rooms === 0) reasons.unshift("No suitable room is free for that time");
  if (eligible >= pb.guests && rooms > 0)
    reasons.unshift(
      "Eligible therapists and rooms exist but are taken by other bookings in the plan",
    );
  return reasons;
}

/**
 * optimize(ctx, pbs, opts) -> { assignments, unassigned, objective, restarts }
 * ctx.occ holds reservations that must not move (confirmed bookings).
 */
function optimize(ctx, pbs, opts = {}) {
  const { seed = 42, timeMs = 1500, maxRestarts = 300 } = opts;
  const rng = mulberry32(seed);
  const byId = new Map(pbs.map((p) => [p.id, p]));
  let best = null,
    restarts = 0;
  const t0 = Date.now();
  while (
    restarts < maxRestarts &&
    (restarts === 0 || Date.now() - t0 < timeMs)
  ) {
    const { state, unassigned } = construct(
      ctx,
      pbs,
      ctx.occ,
      rng,
      restarts === 0 ? 0 : 6,
    );
    repair(ctx, state, unassigned, byId, rng);
    improve(ctx, state, byId, rng);
    const score = objective(state);
    if (!best || score > best.score)
      best = { state, unassigned: [...unassigned], score };
    restarts++;
  }
  const assignments = [...best.state.assign.entries()].map(([id, ch]) => ({
    bookingId: id,
    therapists: ch.leads.map((l) => ({ id: l.id, name: l.name, role: "Lead" })),
    roomId: ch.room.roomId,
    roomName: ch.room.name,
    bedIds: ch.room.bedIds,
    slotCount: ch.room.slotCount,
  }));
  const unassigned = best.unassigned.map((pb) => ({
    bookingId: pb.id,
    reasons: diagnose(ctx, pb, ctx.occ),
  }));
  return {
    assignments,
    unassigned,
    objective: Math.round(best.score),
    restarts,
  };
}

module.exports = { optimize, options, leadOptions };
