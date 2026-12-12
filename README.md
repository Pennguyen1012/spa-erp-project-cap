# SPA MANAGEMENT ERP (SAP CAP)

A back-office and front-office system for medium-sized spas, built with the SAP Cloud Application Programming Model (CAP, Node.js). It replaces paper notes and hand-arranged schedules with a single system that handles bookings and suggests with therapist and room to assign.

## The problem
Spa front offices in Nha Trang usually arrange the daily schedule by hand. Booking details are scattered across paper notes and chat messages, making the receptionists confirming information around the team, matching customers to the right therapist and room manually. The process is slow and error-prone.

## Goal
* Capture bookings from every channel (hotline, mobile, website, email) in one place.
* Suggest a therapist and a room for each booking based on explicit, configurable rules.
* Let the receptionist override any suggestion manually, with the same rules validating the choice.
* Stay reusable for other medium-sized spas, not tied to a single business.

## Target scale
| Item | Range |
| --- | --- |
| Bookings per day | 15-20 (low season), 25-50 (average), up to 80 (peak) |
| Opening hours | 09:00-21:00 |
| Therapists | 12-20 |
| Treatment rooms | 5-10 (12-25 beds) |
| Service durations | 60 / 90 / 120 minutes |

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

```bash
# Prerequisites: Node.js (LTS) and the CAP development kit
npm install -g @sap/cds-dk

git clone https://github.com/Pennguyen1012/spa-erp-project-cap
cd spa-erp-project-cap
npm install

# Run locally with live reload
cds watch
```

The app serves at `http://localhost:4004` by default.

## Project structure

```text
db/         domain model (CDS) and seed data (CSV)
srv/        services and handlers (business rules, matching)
test/       tests
```

## Design decisions

To be documented as they are made (conflict detection, matching algorithm, and how couples and trainees are modeled).

## License

TBD
