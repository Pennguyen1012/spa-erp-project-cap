# System Requirements Specification (SyRS): Spa Management ERP

Version 0.1 (Draft) | 19 December 2026 | Author: Nguyen Quang Thinh | Basis: ISO/IEC/IEEE 29148:2018 (tailored, lightweight)

Source: [StRS v0.7](StRS.md) and [BRS v0.8](BRS.md). The StRS says what each stakeholder needs. This document says what the system as a whole shall do and be, so that the SRS can then specify the software in detail. It covers the MVP only: the needs marked Must in the StRS. Deferred needs are listed in section 9 and are not specified here.

## 1. Introduction

### 1.1 Conventions

- System requirements are numbered SYS-nnn, interfaces IF-nn, system elements SE-nn, and open points SOI-nn.
- Each requirement states one thing and uses "shall". "Traces to" gives the StRS need (SN) and the business requirement (BR) or policy (BP) it comes from.
- **Verification:** T = test (automated or manual test), I = inspection (read the configuration or code), D = demonstration (show it working), A = analysis (calculate or reason).
- **Baseline** compares each requirement with the CAP project as it stands: **Built** (works and is tested or visible in the code), **Partial** (some of it exists), **New** (nothing yet).
- Figures marked "(proposed)" are my suggestions for the owner to confirm (section 11).

### 1.2 References

- StRS v0.7 and BRS v0.8 (this project).
- ISO/IEC/IEEE 29148:2018.
- Vietnam Personal Data Protection Law (Law No. 91/2025/QH15) and Decree No. 356/2025/ND-CP, in force since 1 January 2026.
- The CAP project `spa-erp-project-cap` (README, `db/schema.cds`, `srv/`).

## 2. System overview

### 2.1 Purpose and boundary

The system is a web application that the spa's staff use in a browser to record bookings, assign therapists and rooms, manage shifts and absences, and track deposits. One spa runs one deployment, with one branch (BR-081).

```mermaid
flowchart LR
  A[Admin] --> UI
  F[Front office] --> UI
  S[Shift manager] --> UI
  X[Excel shift file] --> UI
  subgraph SYS[Spa ERP - one deployment]
    UI[Web UI, English] --> API[Staff OData service]
    API --> RULES[Rules, optimizer, slot grid]
    RULES --> DB[(SQLite file on persistent disk)]
    AUTH[Basic authentication over HTTPS] --- API
  end
  HOST[Free host: HTTPS, disk, backups] --- SYS
```

**Inside the boundary:** bookings, assignment, conflict prevention, cancellation and deposit records, therapist profiles, shifts (typed or imported), absences, rooms and beds, spa settings, customer records, roles and login, customer data requests.

**Outside the boundary:** payments (the deposit is only recorded), therapists (they do not use the system), customers (no portal, accounts or notifications in the MVP), e-invoicing, email, SMS and Zalo, reports, inventory, commission, packages and groups.

### 2.2 Users

| User | Role | Main use |
| --- | --- | --- |
| Spa admin / owner | `Admin` | Settings, master data, auto-assign switch, deposit review, customer data requests |
| Front office | `FrontOffice` | Bookings, assignment, cancellation, deposits, customers |
| Shift manager (or other staff) | `ShiftManager` | Weekly shifts, emergency absences |

A staff member may hold several roles.

### 2.3 Operating environment

A Node.js LTS server running SAP CAP, behind HTTPS, on free hosting with a persistent disk. Users work in a desktop browser at the reception desk. Times are spa local time (Asia/Ho_Chi_Minh, UTC+7).

## 3. System elements and design decisions

| ID | Element | Decision | Baseline |
| --- | --- | --- | --- |
| SE-01 | Web UI | Fiori Elements apps generated from CDS annotations, English only, free and open-source components | Partial: list preview annotations only |
| SE-02 | Staff service | `BookingService`, OData V4 at `/odata/v4/booking` | Built |
| SE-03 | Business logic | Pure rules (`rules.js`), 15-minute slot grid (`time.js`), day optimizer (`optimizer.js`) | Built |
| SE-04 | Persistence | SQLite database in a single file on a persistent disk, one application instance | Partial: SQLite in use, data lost on restart |
| SE-05 | Access control | CAP basic authentication over HTTPS, accounts kept on the server, roles enforced by CDS annotations | Partial: roles enforced, logins mocked for development only |
| SE-06 | Shift import | Reads an Excel file of shifts and saves it through the same validation as typed shifts | New |
| SE-07 | Hosting | Free host with TLS, persistent disk and a way to copy backups elsewhere | New |

Decisions made by the owner on 19 December 2026: SQLite file on a persistent disk, and CAP basic authentication over HTTPS with users kept on the server. Both fit the one-developer, no-budget constraints (BC-01, BC-03).

### 3.1 Findings from the current code

These do not change the requirements. They are things the SRS and the build must correct.

1. The bound action `Bookings.cancel()` has no parameters in `booking-service.cds`, but its handler requires a `reason`. An unbound `cancel(reason)` is also declared, with no handler and no explicit restriction, so it falls under the service-wide rule that lets any staff role call it.
2. `booking-service-auth.cds` mentions a `PortalService` that does not exist. It is not part of the MVP.
3. The mocked users include `customer1` and `customer2`. The MVP has no customer role, so these must not exist in production.
4. Opening hours (09:00 to 21:00) and the 15-minute grid are constants in `srv/lib/time.js`. `Settings` holds only `autoAssign`.
5. Deposit is only a `depositPaid` flag. There is no amount, outcome, proof or late-cancellation logic.
6. The automatic plan never uses a Trainee. Trainee pairing (BP-09) is done by manual assignment, which is acceptable for the MVP.

## 4. Functional requirements

### 4.1 Bookings

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-001 | The system shall let `Admin` and `FrontOffice` create and edit a booking holding the customer, service, date, start time, number of guests (1 or 2), channel (Hotline, Mobile, Website, Email, WalkIn), and the preferences: requested therapist, therapist gender, hand pressure and language | SN-F01; BR-001 to 003 | T | Built |
| SYS-002 | The system shall derive the end time as the start time plus the service duration | SN-F01; BR-002 | T | Built |
| SYS-003 | The system shall reject a booking that does not start on a 15-minute boundary, starts before opening or ends after closing, and shall say which of these is the reason | BR-004; BP-02 | T | Built |
| SYS-004 | The system shall accept only service durations of 60, 90 or 120 minutes when a service is saved | BR-004; BP-01 | T | New |
| SYS-005 | The system shall give each booking a status: Pending, Confirmed, NeedsReassign or Cancelled. A new booking is Pending, becomes Confirmed when a valid assignment is saved, and becomes NeedsReassign when its assignment is released | SN-F01, SN-S02 | T | Built |
| SYS-006 | The system shall not delete a booking. A booking is cancelled instead | BR-006 | T | Built |
| SYS-007 | The system shall keep a customer record with name, phone, gender, preferred pressure and preferred language | SN-F01; BR-040 | T | Built |
| SYS-008 | The system shall give `FrontOffice` a day schedule that lists bookings of a chosen date and can be filtered by status | SN-F01 | D | Partial |

### 4.2 Assignment and conflicts

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-010 | The system shall, on request, return ranked therapist and room candidates and a best plan for a booking without saving anything | SN-F02; BR-011 | T | Built |
| SYS-011 | The system shall apply these rules to every suggestion and every manual assignment: the therapist has the service category and at least its minimum seniority; the therapist offers the requested pressure; the language matches only when the customer asked for one; gender follows the default (female customer: female therapist, male customer: either, couple: chosen) unless the booking says otherwise; VIP rules (Trainee never on VIP, Standard only on request, Advanced always); a Trainee is accompanied by a Standard or Advanced therapist; the room type (wet or dry) fits the service | SN-F02; BR-011; BP-05 to BP-14 | T | Built |
| SYS-012 | The system shall accept a manual assignment by `Admin` or `FrontOffice` if it passes the same rules, and shall reject it with every broken rule listed in plain English | SN-F02; BR-013 | T | Built |
| SYS-013 | The system shall assign automatically when a booking is created, unless the auto-assign setting is off. Only `Admin` shall change that setting | SN-A03; BR-012; BP-17 | T | Built |
| SYS-014 | The system shall plan all Pending and NeedsReassign bookings of a day together, either as a preview or applied. The search shall be time-bounded and repeatable | SN-F02; BR-010 | T | Built |
| SYS-015 | When the requested therapist is busy, the system shall offer the front office (a) the next free start times that day with that therapist and (b) other eligible therapists at the original time | SN-F04; BR-016; BP-15 | T | Partial |
| SYS-016 | The system shall write an assignment (therapists, room or beds, slots) as one unit: all of it or none of it | SN-F03; BR-014 | T | Built |
| SYS-017 | The system shall prevent two bookings from using the same therapist or the same bed in the same 15-minute slot, even when two requests arrive at the same time | SN-F03; BR-014 | T | Built |
| SYS-018 | The system shall lock a private room to one booking for its whole duration, and give a couple booking a private room with two beds | BR-031, 032; BP-12 | T | Built |
| SYS-019 | The system shall hold each room for its preparation time (default 10 minutes) after every booking | SN-F03; BR-015; BP-04 | T | Built |
| SYS-020 | The system shall assign a therapist only inside a shift that covers the whole booking and not during an absence | BR-022, 024 | T | Built |

### 4.3 Cancellation and deposit

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-021 | The system shall let `Admin` and `FrontOffice` cancel a booking with the reason CustomerRequest or NoShow, release its slots, and refuse to cancel it twice | SN-F05; BR-006, 008 | T | Built |
| SYS-022 | The system shall calculate the deposit of a booking as the number of guests times the deposit per guest setting (default 100,000 VND) and let the front office mark it as received | SN-F05; BR-005; BP-03 | T | Partial |
| SYS-023 | The system shall mark a cancellation as late when it is made less than the cut-off time before the start time. The cut-off is a setting (default 120 minutes). It shall use spa local time | SN-F05; BR-007 | T | New |
| SYS-024 | For a cancelled booking whose deposit was received, the system shall set the deposit outcome to Returned when the cancellation is before the cut-off, and to Kept when it is a no-show or a late cancellation | SN-F05; BR-007; BP-03 | T | New |
| SYS-025 | The system shall let `FrontOffice` override a Kept outcome to Returned, and shall require a written reason for the override | SN-F05; BR-007 | T | New |
| SYS-026 | The system shall require a proof reference (for example a transfer reference or receipt number) before a deposit is recorded as returned. The system does not move money | SN-F05; BR-007; A-03 | T | New |
| SYS-027 | The system shall record who set each deposit outcome or override, and when, and shall let `Admin` list all returns and overrides | SN-F05; BR-009; BP-27 | T | New |

### 4.4 Staff, shifts and absences

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-030 | The system shall let `Admin` maintain therapist profiles: gender, seniority, active flag, permitted categories, one to three pressures, and languages with proficiency | SN-A02; BR-020 | T | Built |
| SYS-031 | The system shall let `Admin` maintain service categories with their minimum seniority, and services with category, duration and room type | SN-A01; BR-021 | T | Built |
| SYS-032 | The system shall let `ShiftManager` and `Admin` type in weekly shifts | SN-S01; BR-022 | T | Built |
| SYS-033 | The system shall let `ShiftManager` and `Admin` import weekly shifts from an Excel file (format in IF-03) | SN-S01; BR-022 | T | New |
| SYS-034 | The system shall check every row of an imported file. If any row is invalid, it shall save nothing and list each invalid row with the reason. A shift that already exists (same therapist, date and start) shall be updated, not duplicated | SN-S01 | T | New |
| SYS-035 | The system shall let `ShiftManager` and `Admin` record an absence (therapist, from date, to date, reason) and the substitute therapist chosen outside the system | SN-S02; BR-023 | T | Partial |
| SYS-036 | When an absence is recorded, the system shall find the affected bookings, release their assignments, mark them NeedsReassign and plan them again. It shall report how many were affected, reassigned and still unassigned | SN-S02; BR-024 | T | Built |
| SYS-037 | The system shall show `ShiftManager` and `FrontOffice` the affected bookings after an absence, with their new assignment or a clear "still unassigned" mark | SN-S02 | D | Partial |

### 4.5 Configuration, rooms and deployment scope

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-040 | The system shall let `Admin` set opening hours, deposit per guest, late-cancellation cut-off, and the auto-assign switch, and shall let `FrontOffice` read them | SN-A01, SN-A03; BR-080 | T | Partial |
| SYS-041 | The system shall use the configured opening hours in all booking checks, keep the 15-minute grid, and refuse a change of hours that would leave an existing future booking outside them | SN-A01; BR-080 | T | New |
| SYS-042 | The system shall let `Admin` maintain rooms (wet or dry, private or shared, preparation minutes, active) and their beds | SN-A01; BR-030 | T | Built |
| SYS-043 | The system shall serve one spa and one branch per deployment. It shall have no branch or tenant field | SN-X03; BR-081 | I | Built |

## 5. Security and data protection

### 5.1 Access

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-050 | The system shall refuse every request from a user who is not logged in | SN-A04; BR-092 | T | Built |
| SYS-051 | The system shall support the roles `Admin`, `FrontOffice` and `ShiftManager`, give a user holding several roles the combined rights, and refuse anything not explicitly allowed (default deny) | SN-A04; BR-092 | T | Built |
| SYS-052 | The system shall enforce the permission matrix in 5.2 | SN-A04; BR-092 | T | Partial (see 3.1, finding 1) |
| SYS-053 | In production the system shall authenticate staff with HTTP basic authentication over HTTPS. Accounts and roles are kept on the server, outside source control. No development or demo account shall exist in production | SN-A04 | I, T | New |
| SYS-054 | The system shall not store passwords in plain text. If the CAP built-in method cannot meet this, the SRS shall specify a custom password check with salted hashes | SN-A04 | I | New |
| SYS-055 | The system shall accept requests over HTTPS only | SN-A04; SN-C04 | I | New |

### 5.2 Permission matrix

| Data or action | Admin | FrontOffice | ShiftManager |
| --- | --- | --- | --- |
| Settings | read, write | read | none |
| Services, categories, therapists, rooms, beds | read, write | read | read |
| Shifts, absences | read, write | read | read, write |
| Customers | read, write | read, write | none |
| Bookings | read, write, suggest, assign, cancel | read, write, suggest, assign, cancel | read |
| Optimize a day | yes | yes | no |
| Record an absence | yes | no | yes |
| Import shifts | yes | no | yes |
| Deposit overrides, deposit review | review all | record and override | none |
| Anonymize customer data | yes | no | no |

Slot tables and booking-therapist links are read-only for all roles. Only the service logic writes them.

### 5.3 Customer data

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-056 | The system shall show customer personal data (name, phone, preferences) only to `Admin` and `FrontOffice` | SN-C04; BR-092, 044 | T | Partial |
| SYS-057 | The system shall have no customer role, customer account or customer portal in the MVP | SN-C04 | I | Built |
| SYS-058 | The system shall keep only these customer fields: name, phone, gender, preferred pressure, preferred language. Booking notes shall carry a visible warning not to enter health details | SN-C04; BR-044; BP-28 | I | Partial |
| SYS-059 | The system shall let `Admin` and `FrontOffice` view and correct a customer record when the customer asks | SN-A11; BR-045 | D | Built |
| SYS-060 | The system shall let `Admin` anonymize a customer on request: name, phone and preferences are replaced by neutral values, the time is recorded, and the bookings remain linked to the anonymized record. This cannot be undone | SN-A11; BR-045 | T | New |
| SYS-061 | The system shall let `Admin` list customers with no booking in the last 24 months and anonymize them after confirming. A scheduled run is outside the MVP | SN-A11; BR-045; BP-28 | T | New |
| SYS-062 | The system shall not write customer names or phone numbers to logs or error messages | BR-044 | I | New |

## 6. Quality requirements

| ID | Requirement | Traces to | Ver. | Baseline |
| --- | --- | --- | --- | --- |
| SYS-070 | The system shall work at the target scale: 80 bookings a day, 20 therapists, 10 rooms, 25 beds, and 5 staff using it at the same time (proposed) | SN-X02; BR-082 | T | New |
| SYS-071 | At that scale, on the chosen host, 95% of these shall finish within the time shown (proposed): creating a booking with automatic assignment, 3 seconds; a suggestion, 3 seconds; opening the day schedule, 2 seconds; planning a day of 80 bookings, 10 seconds | SN-X02 | T | New |
| SYS-072 | When two requests compete for the same therapist or bed slot, exactly one shall succeed and the other shall get a clear conflict message | SN-F03; BR-014 | T | Built |
| SYS-073 | The system shall keep its data across restarts and redeployments, and shall apply schema changes without losing data | SN-X02 | T | New |
| SYS-074 | The system shall copy the database file at least once a day to a place outside the host, keep copies for 30 days, and a restore shall be tested once before go-live (proposed) | BR-045; BC-01 | I, D | New |
| SYS-075 | The system shall start cleanly after the host sleeps or restarts. No uptime figure is promised, because the hosting is free. Planned maintenance shall be outside 09:00 to 21:00 | BC-01 | D | New |
| SYS-076 | The system shall treat all dates and times as spa local time (UTC+7) and convert explicitly wherever it uses the server clock | BR-007 | T | New |
| SYS-077 | The user interface shall be in English and work on the current versions of Chrome and Edge on a 1366 by 768 desktop screen (proposed). The front office shall be able to create a booking and see the suggested therapist and room on one screen | SN-F01, SN-F02 | D | New |
| SYS-078 | The system shall use only free and open-source components and free hosting, and no paid external service | BC-01 | I | Built |
| SYS-079 | The business rules BP-05 to BP-14 shall be separate from the database code and each covered by an automated test that runs on every push in free continuous integration | BC-03 | I | Partial |
| SYS-080 | The system shall run on Node.js LTS on any Linux host with a persistent disk, configured only through environment variables | BC-02 | I | New |
| SYS-081 | Production shall start with no bookings, customers or demo accounts. Demo data shall load only in development | SN-C04 | I | New |

## 7. Interfaces

| ID | Interface | Requirement | Baseline |
| --- | --- | --- | --- |
| IF-01 | User interface | Browser apps for the three roles: front desk (day schedule, bookings, suggest, assign, cancel, deposits, customers), admin (settings, master data, deposit review, customer data requests), shifts (weekly shifts, import, absences). English only | Partial |
| IF-02 | Staff service | OData V4 at `/odata/v4/booking`. Existing: bookings (create, suggest, assign, cancel), `optimizeDay`, `reportAbsence`, master-data entities. New: cancel with deposit outcome and override, alternative times, shift import, anonymize one customer, list and anonymize inactive customers | Partial |
| IF-03 | Shift file | One `.xlsx` workbook, first sheet, one row per shift, columns: therapist (name as in the system), date (YYYY-MM-DD), start time (HH:MM), end time (HH:MM). The first row holds the column names | New |
| IF-04 | Host | HTTPS provided by the host, a persistent disk path for the database file, secrets and settings through environment variables, a way to copy the database file elsewhere | New |

There is no other external interface in the MVP: no payment, email, SMS, Zalo or e-invoice service.

## 8. Data

| Entity | Status | Change needed |
| --- | --- | --- |
| Settings | Partial | Add opening and closing time, deposit per guest, late-cancellation cut-off (SYS-040) |
| Bookings | Partial | Add deposit amount, deposit received, cancelled at, late flag, deposit outcome, outcome reason, proof reference, outcome set by and at (SYS-022 to 027) |
| Absences | Partial | Add substitute therapist (SYS-035) |
| Customers | Partial | Add anonymized at (SYS-060) |
| Services | Built | Validate duration 60, 90 or 120 (SYS-004) |
| Therapists and their categories, pressures, languages; Shifts; Rooms; Beds; ServiceCategories; BookingTherapists; TherapistSlots; BedSlots | Built | None for the MVP. Slot index shall not depend on a fixed 09:00 opening once hours are configurable (SYS-041) |

## 9. Needs left out of the MVP

The design shall not block these, and nothing below is specified yet.

| Needs | Feature | Design note |
| --- | --- | --- |
| SN-F06 to SN-F12, SN-C01 to SN-C03, SN-C05 | Customer portal, accounts, notifications, Pending flag, online cancellation | Keep `Channel` open for a portal value. Keep roles extensible for `Customer`. The `PortalService` mention in the auth file is a placeholder |
| SN-F07 | Groups | Do not hard-code the limit of 2 guests beyond the one validation rule |
| SN-F08 to SN-F10, SN-A08, SN-A09 | Invoices, packages, inventory, commission | None |
| SN-A05 to SN-A07 | Reports | Keep booking and slot data queryable |
| SN-A10, SN-S03, SN-X01, SN-ST01 | Group and Pending settings, printable schedule, Vietnamese UI, booking history | Keep UI text in resource files so a second language can be added |

## 10. Traceability and verification

Every MVP need from the StRS is covered by at least one system requirement.

| Need | System requirements |
| --- | --- |
| SN-F01 | SYS-001 to 003, 005, 007, 008, 077 |
| SN-F02 | SYS-010 to 012, 014, 077 |
| SN-F03 | SYS-016 to 019, 072 |
| SN-F04 | SYS-015 |
| SN-F05 | SYS-021 to 027 |
| SN-A01 | SYS-031, 040 to 042 |
| SN-A02 | SYS-030 |
| SN-A03 | SYS-013, 040 |
| SN-A04 | SYS-050 to 055 |
| SN-A11 | SYS-059 to 061 |
| SN-S01 | SYS-032 to 034 |
| SN-S02 | SYS-035 to 037 |
| SN-C04 | SYS-055 to 058, 081 |
| SN-X02 | SYS-070, 071, 073 |
| SN-X03 | SYS-043 |

Verification plan: rules, assignment, conflicts and deposits are verified by automated tests with the existing `node --test` suite. Import, anonymization and permissions get tests of their own. Scale and speed (SYS-070, 071) are verified with generated data on the chosen host. Hosting, backup and security items (SYS-053 to 055, 074, 075, 080) are verified by inspection and one demonstration before go-live.

## 11. Open points and risks

### 11.1 Points to confirm (SOI)

| ID | Point | Affects |
| --- | --- | --- |
| SOI-01 | Performance figures and the number of simultaneous users | SYS-070, 071 |
| SOI-02 | Backup frequency, place and retention (daily, 30 days) | SYS-074 |
| SOI-03 | Supported browsers and screen size | SYS-077 |
| SOI-04 | Password rules (minimum length, handling of repeated failed logins) | SYS-054 |
| SOI-05 | Which free host: it must offer a persistent disk and acceptable sleep behaviour. If none does, the database decision is reopened | SE-04, SE-07 |
| SOI-06 | Booking notes may hold health details, which can count as sensitive personal data. Confirm how to handle this | SYS-058 |

### 11.2 Risks

| Risk | Effect | Response |
| --- | --- | --- |
| Free hosts may sleep or lose a disk | Slow first request, or lost data | Daily backup outside the host (SYS-074), restore test, SOI-05 |
| SQLite allows one writer at a time and one instance | Limits growth | Enough for the target scale. Revisit with a hosted database if the scale grows |
| CAP basic authentication may keep passwords in plain text | Weak login security | SYS-054, with a custom password check if needed |
| Configurable opening hours versus a slot index fixed to 09:00 | Wrong slots or broken bookings | SYS-041 and the data note in section 8 |
| The unbound `cancel` action is open to any staff role | A shift manager could cancel bookings | Remove or restrict it (section 3.1) |
| Time: SyRS and SRS must finish in about two weeks of an 8 to 10 week plan | Late delivery of the MVP (BC-06) | Keep the SRS to the MVP and reuse this document's tables |

## 12. Revision history

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 19 December 2026 | First draft: MVP system requirements from StRS v0.7 and BRS v0.8, baseline compared with the CAP project, decisions on SQLite file and basic authentication recorded |
