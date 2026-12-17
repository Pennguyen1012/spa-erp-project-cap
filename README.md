# Spa Management ERP (SAP CAP)

A back-office and front-office system for medium-sized spas, built with the SAP Cloud Application Programming Model (CAP, Node.js). It aims to replace paper notes and hand-arranged schedules with a single system that handles bookings and suggests which therapist and room to assign.

> **Status:** v0.1, in development. The booking engine works and is tested. There is no front-desk UI or login yet, and the seed data is placeholder data.

## The problem

Spa front offices in Nha Trang usually arrange the daily schedule by hand. Booking details are scattered across paper notes and chat messages, receptionists have to confirm information around the team, and they match customers to therapists and rooms manually. The process is slow and error-prone.

## Goals

- Capture bookings from every channel (hotline, mobile, website, email) in one place.
- Suggest a therapist and a room for each booking based on explicit, configurable rules.
- Let the receptionist override any suggestion manually, with the same rules validating the choice.
- Stay reusable for other medium-sized spas, not tied to a single business.

## Target scale

| Item              | Range                                                |
| ----------------- | ---------------------------------------------------- |
| Bookings per day  | 15-20 (low season), 25-50 (average), up to 80 (peak) |
| Opening hours     | 09:00-21:00                                          |
| Therapists        | 12-20                                                |
| Treatment rooms   | 5-10 (12-25 beds)                                    |
| Service durations | 60 / 90 / 120 minutes                                |

## Domain overview

- **Booking:** customer, service, duration, start time, assigned therapist(s) and room, deposit.
- **Customer:** includes preferences such as therapist gender, hand pressure, and language.
- **Service and service category:** each service belongs to a category with its own minimum seniority.
- **Therapist:** seniority, allowed service categories, hand pressure, languages, gender, and shifts.
- **Room and bed:** wet/dry rooms and private (VIP) rooms; each room has a fixed preparation time between bookings (about 10 minutes).

### Therapist capability model

- **Seniority:** Trainee, Standard, or Advanced (one level per therapist).
- **Service permissions:** a separate list of categories per therapist, such as Core Body Massage, Thermal (Tools and Herbal), Specialty and High-risk care, Wet room and Hydrotherapy, Facial and Aesthetics, and Hair, Scalp and Add-ons.
- **Hand pressure:** Light, Medium, or Strong (one to three per therapist).
- **Languages:** each with a proficiency of Basic or Conversational.

### Business rules (v1)

- A booking needs the skills of the chosen service category. Therapists without the right category permission, seniority, or hand pressure are filtered out.
- A Trainee never works alone: a Trainee must be accompanied by a Standard or Advanced therapist.
- Trainees work only on regular bookings. Standard therapists take VIP bookings only when the customer requests them. Advanced therapists take regular and VIP bookings even when the customer did not specify.
- Private (VIP) rooms are locked to a single booking for its full duration. Couples use private rooms with two beds.
- A foreign-language requirement applies only when the customer asks for it.
- Gender default: a female customer gets a female therapist, a male customer may have either, and a couple chooses. The receptionist can book otherwise.
- If the requested therapist is busy, the receptionist offers either a reschedule with that therapist or another therapist.
- Auto-assignment can be enabled or disabled by the spa admin; the receptionist can always assign manually.

## Tech stack

- [SAP CAP](https://cap.cloud.sap/docs/) with Node.js
- CDS for domain modeling and services
- SQLite for local development

## Getting started

You need Node.js (LTS).

```bash
git clone https://github.com/Pennguyen1012/spa-erp-project-cap
cd spa-erp-project-cap
npm install
npx cds watch    # run locally with live reload
npm test         # run the integration tests
```

The app serves at `http://localhost:4004`. For a quick look at the bookings, open the Fiori preview (development only, needs internet access) and press **Go**:

`http://localhost:4004/$fiori-preview/BookingService/Bookings#preview-app`

The demo bookings are on **2026-12-14**.

## Project structure

```text
db/schema.cds            domain model
db/data/                 seed data (CSV)
srv/booking-service.cds  service definition and actions
srv/booking-service.js   handlers
srv/lib/time.js          slot grid helpers
srv/lib/rules.js         pure business rules (no database)
srv/lib/optimizer.js     day optimizer
srv/lib/context.js       database loading and writing helpers
srv/annotations.cds      Fiori preview columns and filters
test/                    integration tests
```

## Design decisions

| #   | Decision           | Choice                                                                         | Why                                                                                              |
| --- | ------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 1   | Scope of v0.1      | Model + booking validation + matching + shifts, absences, substitution         | Covers the whole front-office loop                                                               |
| 2   | Conflict detection | **15-minute slot grid** (`TherapistSlots`, `BedSlots`), 09:00-21:00 = 48 slots | The composite primary key (resource, date, slot) makes the database itself reject double booking |
| 3   | Matching           | **Day optimizer**: whole-day assignment instead of booking-by-booking          | Avoids early bookings taking the only therapist a later, stricter booking needs                  |
| 4   | Couples / trainees | `BookingTherapists` child entity with a role (`Lead` / `Support`)              | One model handles couples (2 Leads) and Trainee pairing                                          |

**Rooms and beds.** A shared room holds several beds, each reserved separately. A private room is locked by reserving _all_ its beds, so the same slot table covers both. Room preparation time is reserved after every booking.

**Optimizer (`srv/lib/optimizer.js`).** Hard rules filter candidates; the objective maximizes assigned bookings first, then soft fit (requested therapist, not wasting Advanced therapists or private rooms), then balances workload. The search builds plans most-constrained-first with seeded random restarts, repairs by ejecting and re-inserting overlapping bookings, then hill-climbs. It is bounded in time and reproducible but does **not** guarantee a global optimum. The engine sits behind one `optimize()` function so it can be replaced (for example by an external solver).

## API (OData V4, `/odata/v4/booking`)

| Call                                                           | What it does                                                                                       |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `POST /Bookings`                                               | Create a booking; derives end time, validates the grid, auto-assigns unless disabled in `Settings` |
| `POST /Bookings(<id>)/BookingService.suggest`                  | Ranked therapist and room candidates plus the best plan (writes nothing)                           |
| `POST /Bookings(<id>)/BookingService.assign`                   | Manual assignment, validated by the same rules                                                     |
| `POST /Bookings(<id>)/BookingService.cancel`                   | Cancel and release slots                                                                           |
| `POST /optimizeDay` `{ "date": "2026-12-14", "apply": false }` | Plan every Pending or NeedsReassign booking of a day                                               |
| `POST /reportAbsence`                                          | Record an absence, release affected bookings, re-plan them                                         |

## Known issues

- Editing or deleting a booking is not blocked, and can leave time slots wrong or still reserved.
- A negative number of guests is accepted.
- An absence without an end date is accepted but affects no bookings.
- Cancelling a booking that does not exist reports success.

## Known limitations

- The automatic plan never uses Trainees; pairing is done manually with `assign`.
- Absence substitution re-plans the whole booking, including the other therapist on a couple booking.
- Opening hours and the 15-minute grid are constants in `srv/lib/time.js`.
- Data is not kept between restarts in the default local setup.

## Roadmap

- [x] Domain model and seed data
- [x] Booking creation with auto-assignment
- [x] Manual assignment, day optimizer, and absence substitution
- [ ] Fix the known issues
- [ ] Tests for cancel, manual assignment, and couple bookings
- [ ] Authentication and roles
- [ ] Front-desk UI with a day schedule
- [ ] Persistent database and deployment

## License

TBD
