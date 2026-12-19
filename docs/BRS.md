# Business Requirements Specification: Spa Management ERP

Version 0.8 (Draft) | 19 December 2026 | Author: Nguyen Quang Thinh | Basis: ISO/IEC/IEEE 29148:2018 (tailored)

## 1. Introduction

### 1.1 Purpose

This document states why a generic medium-sized spa needs a spa management ERP, which part of the business it covers, and what the business requires from it. It is the first document in the requirements chain. The Stakeholder Requirements Specification (StRS), the System Requirements Specification (SyRS) and the Software Requirements Specification (SRS) follow from it, in that order.

### 1.2 Conventions

- Business policies are numbered BP-nn, business requirements BR-nnn, constraints BC-nn, assumptions A-nn and open issues OI-nn.
- Each business requirement states one need and uses 'shall'. The Source column says where it came from. Priorities are assigned in the StRS.
- TBD marks something not yet decided. Every TBD has an entry in section 8.

### 1.3 Definitions

| Term | Meaning |
| --- | --- |
| Booking | A customer's reservation of a service on a date and start time for one or more guests |
| Guest (pax) | A person receiving a treatment |
| Front office | The receptionist role that takes bookings and arranges the schedule |
| Therapist | A staff member who delivers treatments |
| Seniority | A therapist's level: Trainee, Standard or Advanced |
| Service category | A group of treatments that share skill and seniority requirements |
| Walk-in customer | A non-member customer who books ad hoc, either a local or a foreign tourist |
| Member | A customer who holds a package or prepaid card (rules TBD, see OI-19) |
| Group | Several guests booked together in one group booking, across one or more rooms (rules TBD, see OI-18) |
| Package (bundle) | Several services sold together, for example a 90-minute massage plus a facial |
| Prepaid card | A card paid in advance whose sessions are deducted as they are used, for example buy 5, get 1 free |
| Customer portal | The online service where customers log in with their own account to request and manage bookings |
| Deposit | An advance amount recorded per guest for a booking. It is returned if the booking is cancelled and kept by the spa on a no-show (see BP-03) |
| Pending | The status of an online booking request that the front office has not yet confirmed |
| Booking history | The record of every change made to a booking and its assignment: what changed, from what to what, who changed it and when |
| No-show | A booked customer who does not arrive |
| Late cancellation | A cancellation made less than the cut-off time (default 2 hours) before the booking's start time |
| VIP | A service pack, not a customer title (see BP-11) |
| Private room | A room locked to a single booking for its whole duration |
| Shared room | A room with several beds, each usable by a separate booking |

### 1.4 References

- ISO/IEC/IEEE 29148:2018, Systems and software engineering, Life cycle processes, Requirements engineering.
- Vietnam Personal Data Protection Law (Law No. 91/2025/QH15) and Decree No. 356/2025/ND-CP, both in force since 1 January 2026. They replace Decree No. 13/2023/ND-CP.

### 1.5 Tailoring

The requirements chain is four separate documents: the Business Requirements Specification (BRS, this document), the Stakeholder Requirements Specification (StRS), the System Requirements Specification (SyRS) and the Software Requirements Specification (SRS). The SyRS is not merged into the SRS (OI-14, resolved).

### 1.6 Revision history

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 15 December 2026 | First draft |
| 0.2 | 18 December 2026 | Updated after StRS v0.1: groups, packages, billing, commission, inventory, reports, notifications, languages, portal and roles; open issues renumbered |
| 0.3 | 19 December 2026 | Deposit is kept on a no-show (BP-03, BR-007); booking history added (BP-26, BR-100); stale Pending online requests flagged (BP-25, BR-062); walk-in and portal added as channels; staff may hold several roles; four-document chain fixed (OI-14 resolved); OI-22 added |
| 0.4 | 19 December 2026 | Release plan added (2.4): the first release is an MVP with Must needs only; BC-08 added; BC-07 marked outside the MVP; OI-23 added |
| 0.5 | 19 December 2026 | Review fixes: settings for groups and Pending flag split into BR-083; BR-100 history visible to staff only; new BR-025, BR-063, BR-064; BR-050 (manual e-invoice fallback), BR-051 (stock counts) and BR-052 (statement) clarified; OI-10 resolved (one deployment per spa, BR-081) |
| 0.6 | 19 December 2026 | Open issues split by release: only OI-07, OI-08, OI-09, OI-12 and OI-23 must be settled before the MVP; all others are post-MVP |
| 0.7 | 19 December 2026 | OI-23 resolved: the MVP interface is in English only; only OI-07, OI-08, OI-09 and OI-12 remain before the MVP |
| 0.8 | 19 December 2026 | OI-07, OI-08, OI-09, OI-12 resolved: VIP is a service pack only; 2-hour cancellation cut-off, late cancellation keeps the deposit (BP-03, BR-007), front office records returns and admin reviews them (BP-27, BR-009); data protection under PDPL 91/2025 with 24-month retention (BP-28, BR-044, BR-045, A-06); MVP target late February to early March 2027 (BC-06); no open issue blocks the MVP |

## 2. Business purpose and scope

### 2.1 Business purpose

A spa matches customer wishes with therapist skills, therapist availability and suitable rooms. In the target business the front office arranges this schedule by hand, which is slow and ineffective. Booking information is scattered across paper notes and messages, so details must be confirmed around the team. The purpose of the ERP is to give the spa one reliable place for bookings, staff, rooms and the daily schedule, and to make assignment faster and consistent with the spa's own rules.

### 2.2 Business scope

In scope (business capabilities to be documented and built):

- Booking and scheduling, including therapist and room assignment, and group bookings across several rooms
- Shift and absence management
- Customer profiles and history
- Deposit tracking (recording only)
- Booking history: a record of changes to bookings and assignments
- Billing: an invoice per booking, including tax and e-invoice rules (approach TBD, OI-17)
- Inventory: consumables with their usage, and retail products with their sales
- Therapist commission calculated from rules (rules TBD, OI-16)
- Packages: bundled sessions and prepaid cards (rules TBD, OI-19)
- An online booking portal with customer accounts
- Customer notifications by email and SMS or Zalo (cost fallback TBD, OI-20)
- Management reports: bookings, utilization and revenue
- An interface in Vietnamese and English

Out of scope:

- Collecting or processing payments inside the system. The deposit is only recorded.
- Setting business targets or KPIs. The ERP only reports; management sets targets outside it.
- Multiple branches in the first release. The first deployment supports a single branch.
- Member discounts and loyalty points (not requested).

### 2.3 Business overview

The reference business is a generic medium-sized spa with the following scale.

| Item | Range |
| --- | --- |
| Bookings per day | 15-20 (low season), 25-50 (average), up to 80 (peak: summer and weekends) |
| Opening hours | 09:00-21:00 |
| Therapists | 12-20 |
| Treatment rooms | 5-10 |
| Beds | 12-25 |
| Service durations | 60, 90 or 120 minutes |

### 2.4 Release plan

Because the system is built by one person with no budget (BC-01, BC-03), the first release is a minimum viable product (MVP). It delivers the business requirements that trace to Must needs in the StRS. The other capabilities in section 2.2 stay in scope and are planned for later releases.

| Release | Business requirements |
| --- | --- |
| MVP | Booking intake, cancellation, no-show and deposit recording (BR-001 to 009); assignment (BR-010 to 016); therapist profiles, shifts and absences (BR-020 to 024); rooms and beds (BR-030 to 032); a basic customer record with data protection (BR-040, BR-044, BR-045); configuration, single branch and capacity (BR-080 to 082); staff roles and therapists outside the system (BR-092 for staff, BR-093) |
| Later | Customer booking history (BR-041); groups (BR-042); members, packages and prepaid cards (BR-043, BR-053); billing (BR-050); inventory (BR-051); commission (BR-052); customer portal, accounts and customer role (BR-060 to 064, BR-092 for customers); reports (BR-070 to 072); notifications (BR-090); bilingual interface (BR-091); booking history for staff (BR-100); printable shift schedule (BR-025); group and Pending-flag settings (BR-083) |

In the MVP the booking channels recorded by the front office are hotline, mobile, website, email and walk-in. The interface is in English only (OI-23, resolved); Vietnamese comes with BR-091 in a later release.

## 3. Business context

### 3.1 Business environment

Treatments take place in wet and dry rooms. Shared rooms are divided into beds with improvised curtain dividers. One or two private rooms serve VIP bookings and couples. Customers are local residents and foreign tourists. Demand peaks in summer and at weekends.

### 3.2 Business model

The spa sells timed treatments delivered by therapists in suitable rooms. Each booking carries a deposit per guest. Members and groups exist as customer types. Members hold bundled sessions or prepaid cards (for example buy 5, get 1 free). Billing includes tax and e-invoice rules, and several rules are still open (OI-16 to OI-19).

### 3.3 Current information environment

| Information | Where it lives today |
| --- | --- |
| Booking requests | Hotline, mobile, website, email and walk-in at the counter, handled by the front office. Online requests will also arrive through the customer portal |
| Booking details | Paper notes and a handwritten flow diagram |
| Weekly shift schedule | Excel file or typed in |
| Emergency absence decisions | Zalo messages, outside any system |

### 3.4 Stakeholders

| Stakeholder | Interest |
| --- | --- |
| Spa admin / owner | Configures the spa, enables or disables auto-assignment, receives reports |
| Front office (receptionist) | Takes bookings from all channels, confirms details, assigns therapists and rooms |
| Shift manager (or another staff member) | Sets the weekly shifts, records emergency absences and substitutes |
| Therapists | Deliver treatments; their skills and shifts drive assignment. They do not use the system |
| Customers | Walk-in (local or foreign tourist), members and groups who book treatments, online with their own account or through the front office |

### 3.5 Goals and objectives

No numeric targets are set in this document. The ERP does not manage business targets; it reports.

| ID | Goal |
| --- | --- |
| G-01 | Keep all bookings, whatever the channel, in one reliable place |
| G-02 | Reduce the manual effort of arranging the daily schedule |
| G-03 | Prevent conflicting use of therapists and rooms |
| G-04 | Apply the spa's skill, seniority and preference rules consistently when assigning |
| G-05 | Handle staff absences with a clear record of what changed |
| G-06 | Give management reports on how the business runs |
| G-07 | Allow other medium-sized spas to adopt the same system through configuration, each with its own deployment |
| G-08 | Let customers request and manage their own bookings online |
| G-09 | Keep customers informed with booking confirmations and reminders |
| G-10 | Sell and track bundled sessions and prepaid cards |

## 4. Business processes

### 4.1 Booking and deposit

1. A customer asks for a treatment by hotline, mobile, website, email or in person at the counter. Requests made through the customer portal follow section 4.7.
2. The front office records the details and confirms them with the customer.
3. The deposit is arranged outside the system and recorded in it.
4. The front office chooses a therapist and a room (assisted or automatic, see 4.2).
5. The booking is confirmed.

### 4.2 Assignment

1. The booking's service decides the skills and minimum seniority required.
2. Therapists lacking the required skills, seniority or hand pressure are filtered out. Language applies only when the customer asks for it. Gender preference is taken into account.
3. The spa admin can enable or disable automatic assignment. The front office can always assign manually.
4. If the requested therapist is busy, the front office offers either a new time with that therapist or another therapist.
5. A room is chosen to suit the service (wet or dry), the guests and the VIP rules. Room preparation time is held after each booking.

### 4.3 Cancellation and no-show

1. The front office marks the booking as cancelled or as no-show. A customer can also cancel their own booking online.
2. The reason is recorded: customer request or no-show.
3. If the booking was cancelled before the cut-off, the deposit is returned to the customer. If it is a no-show or a late cancellation, the spa keeps the deposit, unless the front office overrides this and records the reason (for example a flight delay or illness).
4. The front office records the deposit return, or the decision to keep the deposit, manually in the system, with a reference to the invoice or proof for a return. The admin can review all deposit returns and overrides.

### 4.4 Weekly shift planning

1. The weekly shift schedule is set on the preceding Sunday.
2. It is entered by importing an Excel file or by typing it in.

### 4.5 Emergency absence

1. The shift manager (or another staff member) marks the therapist as absent.
2. The substitute is decided outside the system (Zalo).
3. The outcome is recorded and affected bookings are reassigned. Each change is kept in the booking history.

### 4.6 Group booking

1. The front office records one group booking with the number of guests.
2. Therapists and rooms are assigned for the guests (rules TBD, OI-18).
3. The rooms for the group are placed close together whenever possible.

### 4.7 Online booking

1. A customer logs in to the portal with their own account and requests a booking.
2. The booking stays Pending and is not assigned automatically.
3. The front office confirms it by assigning a therapist and a room.
4. If a request stays Pending longer than a set time, it is flagged to the front office (time TBD, OI-22).
5. The customer can see the booking and cancel it. The cancel reason is then recorded as customer request.

### 4.8 Bundled sessions and prepaid cards

1. The front office sells a package or a prepaid card to a customer (rules TBD, OI-19).
2. Each session used is deducted from it.

## 5. Business policies and rules

| ID | Policy |
| --- | --- |
| BP-01 | Services last 60, 90 or 120 minutes |
| BP-02 | The spa is open 09:00-21:00 |
| BP-03 | A deposit of 100,000 VND per guest is recorded for each booking. It is returned when the booking is cancelled before the cut-off (default 2 hours before the start time). It is kept by the spa on a no-show or a late cancellation, unless the front office overrides this and records the reason |
| BP-04 | Rooms need a fixed preparation time (about 10 minutes) after each booking |
| BP-05 | Each therapist has one seniority level (Trainee, Standard or Advanced). The service categories a therapist may perform are a separate list per therapist. The categories are Core Body Massage; Thermal (Tools and Herbal); Specialty and High-risk care; Wet room and Hydrotherapy; Facial and Aesthetics; Hair, Scalp and Add-ons |
| BP-06 | The minimum seniority is set per service category |
| BP-07 | Each therapist offers one to three hand pressures: Light, Medium, Strong |
| BP-08 | Therapists have languages with Basic or Conversational proficiency. A language requirement applies only when the customer asks for it, and the required proficiency follows the customer's preference |
| BP-09 | A Trainee is never alone on a booking: a Standard or Advanced therapist must accompany them. Trainees help or do simple tasks on regular bookings only, and need permission for the service category |
| BP-10 | Standard therapists do regular bookings, and VIP bookings only if the customer requests them. Advanced therapists do regular and VIP bookings even when the customer did not specify |
| BP-11 | VIP is a service pack, not a customer title. A private-room booking is VIP unless it is a couple booking. A couple can upgrade a session to the VIP tier |
| BP-12 | A private (VIP) room is locked to one booking for its whole duration. Couples use a private room with two beds |
| BP-13 | Wet rooms and dry rooms serve different services |
| BP-14 | Default gender matching: a female customer gets a female therapist, a male customer may have either, and a couple chooses. A booking can be made otherwise |
| BP-15 | If the requested therapist is busy, the front office offers (A) rescheduling with that therapist or (B) another therapist |
| BP-16 | The weekly shift schedule is set on the preceding Sunday |
| BP-17 | The spa admin can enable or disable automatic assignment; the front office can always assign manually |
| BP-18 | The rooms for a group booking are placed close together whenever possible |
| BP-19 | A booking requested online stays Pending until the front office confirms it; it is never assigned automatically |
| BP-20 | A customer may cancel their own booking online; the cancel reason is then customer request |
| BP-21 | Every cancelled booking records a reason: customer request or no-show |
| BP-22 | Customers can buy bundled sessions (for example a 90-minute massage plus facial) and prepaid cards (for example buy 5, get 1 free); each session used is deducted |
| BP-23 | There are no member discounts or loyalty points |
| BP-24 | Therapists do not use the system; their skills and shifts are entered for them by staff |
| BP-25 | An online request that stays Pending longer than a set time is flagged to the front office (time TBD, OI-22) |
| BP-26 | Every change to a booking or its assignment is kept in the booking history |
| BP-27 | The front office records each deposit return with its proof. The admin reviews returns and overrides afterwards; no second approval is needed |
| BP-28 | The spa collects and keeps only the personal data it needs. A customer profile with no booking for 24 months is deleted or anonymized, and so is a profile whose customer asks for it. Invoice and tax records are kept separately for the period the law requires |

## 6. Business requirements

### 6.1 Booking intake

| ID | Requirement | Source |
| --- | --- | --- |
| BR-001 | The business shall record every booking in one system, whichever channel it arrives through (hotline, mobile, website, email, walk-in at the counter, customer portal) | Owner |
| BR-002 | A booking shall record the customer, the service, the date, the start time, the number of guests and the channel | Owner |
| BR-003 | A booking shall record the customer's stated preferences: requested therapist, therapist gender, hand pressure and required language | Owner, BP-07, BP-08, BP-14 |
| BR-004 | The business shall accept only bookings that fit within opening hours (BP-02) and use a standard service duration (BP-01) | Owner |
| BR-005 | The business shall record the deposit required for each booking (BP-03) and whether it has been received | Owner |
| BR-006 | The business shall be able to cancel a booking and to mark a booking as no-show | Owner |
| BR-007 | For a booking cancelled before the cut-off, the business shall record that the deposit was returned, entered manually with a reference to the invoice or proof. For a no-show or a late cancellation, the business shall record that the deposit was kept, unless the front office overrides this and records the reason. The system shall mark a cancellation as late when it is made less than the cut-off time before the start time | Owner, BP-03 |
| BR-008 | The business shall record why a booking was cancelled: customer request or no-show | Owner, BP-21 |
| BR-009 | The system shall record who entered each deposit return or override and when, so that the admin can review them | Owner, BP-27 |

### 6.2 Assignment

| ID | Requirement | Source |
| --- | --- | --- |
| BR-010 | The business shall assign each booking to the therapist or therapists and the room that will deliver it | Owner |
| BR-011 | The system shall recommend a therapist and a room for a booking according to the policies in section 5 | Owner, BP-05 to BP-14 |
| BR-012 | The spa admin shall be able to enable or disable automatic assignment | Owner, BP-17 |
| BR-013 | The front office shall always be able to assign or change an assignment manually | Owner, BP-17 |
| BR-014 | A therapist shall not be assigned to two bookings at the same time, and a bed or private room shall not be assigned to two bookings at the same time | Owner |
| BR-015 | After each booking, the business shall hold the room space for the fixed preparation time before it is used again | Owner, BP-04 |
| BR-016 | When the requested therapist is busy, the system shall offer the front office the two options in BP-15 | Owner, BP-15 |

### 6.3 Staff, skills and shifts

| ID | Requirement | Source |
| --- | --- | --- |
| BR-020 | The business shall maintain a profile for each therapist: gender, seniority, permitted service categories, hand pressures, and languages with proficiency | Owner, BP-05 to BP-08 |
| BR-021 | The business shall define the minimum seniority for each service category | Owner, BP-06 |
| BR-022 | The business shall maintain a weekly shift schedule for therapists, entered by importing an Excel file or by typing it in | Owner, BP-16 |
| BR-023 | Authorized staff (the shift manager or another staff member) shall be able to record an emergency absence and the substitute chosen outside the system | Owner |
| BR-024 | When a therapist is absent, the business shall identify the bookings affected and have each of them reassigned, with each change kept in the booking history (BR-100) | Owner, G-05 |
| BR-025 | The business shall produce the weekly shift schedule in a form that can be printed or exported, so that therapists, who do not use the system, can see their shifts | Scope decision |

### 6.4 Rooms and beds

| ID | Requirement | Source |
| --- | --- | --- |
| BR-030 | The business shall maintain its rooms with their type (wet or dry), whether they are private or shared, and their beds | Owner, BP-13 |
| BR-031 | A private room shall be locked to one booking for the booking's whole duration | Owner, BP-12 |
| BR-032 | A couple booking shall be given a private room with two beds | Owner, BP-12 |

### 6.5 Customers

| ID | Requirement | Source |
| --- | --- | --- |
| BR-040 | The business shall keep customer records that distinguish walk-in customers (local or foreign tourist), members and groups | Owner |
| BR-041 | The business shall be able to retrieve a customer's booking history | Scope decision |
| BR-042 | For a group, the business shall book N guests as one group booking across several rooms and place the rooms close together whenever possible (rules TBD, OI-18) | Owner |
| BR-043 | For a member, the business shall record the packages and prepaid cards the customer holds (rules TBD, OI-19) | Owner |
| BR-044 | The business shall collect and keep only the personal data it needs about a customer (for example name, phone, email, nationality or language, and treatment preferences). Only authorized staff shall see it (BR-092) | Owner, BP-28 |
| BR-045 | The business shall be able to show, correct, and delete or anonymize a customer's personal data when the customer asks, and shall delete or anonymize a customer profile with no booking for 24 months. Invoice and tax records are kept separately for the period the law requires and are anonymized if the customer asks for deletion | Owner, BP-28, A-06 |

### 6.6 Billing, inventory, commission and packages

| ID | Requirement | Source |
| --- | --- | --- |
| BR-050 | The business shall record an invoice per booking (service, amount, payment method) under Vietnamese tax and e-invoice rules (legal basis and provider approach TBD, OI-17). Until a provider is chosen, the spa issues the e-invoice outside the system and the system records its number | Scope decision |
| BR-051 | The business shall track the consumables the spa uses (for example oils and towels), with usage worked out from periodic stock counts entered by the admin, and the retail products it sells with their sales | Scope decision |
| BR-052 | The business shall calculate therapist commission from configurable rules (rules TBD, OI-16) and produce a commission statement per therapist | Scope decision |
| BR-053 | The business shall sell and track bundled sessions (for example a 90-minute massage plus a facial) and prepaid cards (for example buy 5, get 1 free), and deduct each session used (rules TBD, OI-19) | Scope decision |

### 6.7 Customer self-service

| ID | Requirement | Source |
| --- | --- | --- |
| BR-060 | Customers shall be able to request a booking online with their own account. The request stays Pending until the front office confirms it | Scope decision |
| BR-061 | Customers shall be able to see their own bookings and their status, and to cancel their own booking; the cancel reason is then recorded as customer request | Owner, BP-20 |
| BR-062 | The system shall flag to the front office any online booking request that stays Pending longer than a set time (time TBD, OI-22) | Scope decision, BP-25 |
| BR-063 | The system shall tell the front office when a customer cancels a booking online, so the deposit return can be arranged and recorded | Scope decision, BR-007 |
| BR-064 | Customers shall be able to register an account, reset their password and edit their profile (matching to an existing customer record: OI-21) | Scope decision |

### 6.8 Reporting

| ID | Requirement | Source |
| --- | --- | --- |
| BR-070 | The system shall give management a bookings report that includes cancellations and no-shows as a short section. Targets and KPIs are set by management outside the ERP | Owner |
| BR-071 | The system shall give management a utilization report for therapists and for rooms | Owner |
| BR-072 | The system shall give management a revenue report | Owner |

### 6.9 Configuration, deployment and capacity

| ID | Requirement | Source |
| --- | --- | --- |
| BR-080 | The ERP shall be configurable per spa: opening hours, service durations, service categories and minimum seniority, rooms and beds, preparation time, the deposit amount and rules (which may vary, OI-18), and the late-cancellation cut-off time | Owner, G-07 |
| BR-081 | The first deployment shall support a single branch. Each spa shall run its own deployment of the ERP (single-tenant); one deployment is not shared between spas | Owner, OI-10 |
| BR-082 | The ERP shall support at least 80 bookings per day, 20 therapists, 10 rooms and 25 beds | Owner, section 2.3 |
| BR-083 | The ERP shall let the spa configure which rooms are close together (for group bookings) and the time after which a Pending request is flagged | Owner, BR-042, BR-062 |

### 6.10 Communication, language and access

| ID | Requirement | Source |
| --- | --- | --- |
| BR-090 | The system shall send customers a booking confirmation or reminder by email and by SMS or Zalo. Where a paid service would be needed, a free or manual fallback is acceptable (OI-20) | Owner |
| BR-091 | The user interface shall be available in Vietnamese and in English | Owner |
| BR-092 | Access shall depend on role: admin, front office, shift manager and customer. A staff member may hold several roles. A customer sees only their own data | Owner |
| BR-093 | Therapists shall not need to use the system; their skills and shifts are entered for them | Owner, BP-24 |

### 6.11 Booking history

| ID | Requirement | Source |
| --- | --- | --- |
| BR-100 | The business shall keep a booking history. For every change to a booking or its assignment (status, cancellation, therapist, room, time, and reassignment after an absence), it shall record what changed, from what to what, who made the change and when. The history shall be visible to staff only; customers shall never see it | Owner, G-05, BP-26 |

## 7. Business constraints

| ID | Constraint |
| --- | --- |
| BC-01 | There is no budget: only free and open-source tools and free hosting tiers may be used |
| BC-02 | The system is built with SAP CAP (Node.js) |
| BC-03 | The system is developed and maintained by one person |
| BC-04 | The first deployment supports one branch |
| BC-05 | The system is sized for the scale in section 2.3 |
| BC-06 | The MVP is targeted for delivery in late February to early March 2027 (8 to 10 weeks from 19 December 2026). This is a target set by the owner, not a contract |
| BC-07 | E-invoice providers and SMS or Zalo messaging often cost money. They are outside the MVP and will use a free or manual fallback when scheduled; the approach is TBD (OI-17, OI-20) |
| BC-08 | The first release is an MVP that delivers only the Must needs of the StRS (see 2.4) |

## 8. Assumptions and open issues

### 8.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | This document is written in English |
| A-02 | The deposit is 100,000 VND per guest and the amount is configurable per spa |
| A-03 | Customers pay the deposit outside the system; the system only records it |
| A-04 | The scale figures in section 2.3 represent a generic medium-sized spa |
| A-05 | Customers log in to the portal with their own account; the login method is chosen at deployment |
| A-06 | Invoice and tax records are kept for 10 years, as the owner understands the Vietnamese accounting rules. The spa's accountant should confirm this period |

### 8.2 Open issues

No open issue blocks the MVP. The issues below concern post-MVP features and wait for their release.

| ID | Question | Affects | When |
| --- | --- | --- | --- |
| OI-16 | Commission rules: rates, per service, per therapist level | BR-052 | Post-MVP |
| OI-17 | E-invoice legal basis, provider and cost. The fallback is manual: issued outside the system, number recorded | BR-050 | Post-MVP |
| OI-18 | Group rules: maximum size, deposit, therapist per guest, cancelling part of a group | BR-042 | Post-MVP |
| OI-19 | Package rules: validity period, transfer, refund, what the free session can be | BR-043, BR-053 | Post-MVP |
| OI-20 | Notification timing, provider and cost, with a free or manual fallback | BR-090 | Post-MVP |
| OI-21 | Matching a new online account to an existing walk-in customer record | BR-040 | Post-MVP |
| OI-22 | How long a Pending online request may wait before it is flagged, and who in the front office is notified | BP-25, BR-062, BR-080 | Post-MVP |

**Resolved since v0.1** (OI-14 in v0.3, OI-10 in v0.5, OI-23 in v0.7, OI-07, OI-08, OI-09 and OI-12 in v0.8)

| ID | Decision |
| --- | --- |
| OI-01 | Invoice per booking plus tax and e-invoice rules (approach: OI-17) |
| OI-02 | Inventory covers consumables and retail products |
| OI-03 | Commission is calculated from rules (rules: OI-16) |
| OI-04 | One group booking across several rooms, rooms close together (details: OI-18) |
| OI-05 | Bundled sessions and prepaid cards; no discounts or loyalty points (details: OI-19) |
| OI-06 | Customer accounts; online bookings stay Pending until the front office confirms; customers may cancel their own |
| OI-07 | VIP is a service pack only, not a customer title (BP-11). Repeat-customer perks belong to a later loyalty phase |
| OI-08 | Cut-off is 2 hours before the start time (configurable). A late cancellation keeps the deposit like a no-show unless the front office overrides it with a recorded reason. The front office records the deposit return and the admin reviews it (BP-03, BP-27, BR-007, BR-009) |
| OI-09 | Personal Data Protection Law 91/2025/QH15 and Decree 356/2025/ND-CP apply. Collect only needed data, staff-only access, view, correct or delete on request, delete or anonymize after 24 months without a booking, invoice and tax records kept separately (BP-28, BR-044, BR-045) |
| OI-10 | Each spa runs its own deployment (single-tenant); other spas reuse the system through configuration (BR-080, BR-081) |
| OI-11 | Vietnamese and English |
| OI-12 | MVP target: late February to early March 2027 (BC-06) |
| OI-13 | Email and SMS or Zalo (details: OI-20) |
| OI-14 | Four separate documents: BRS, StRS, SyRS and SRS. The SyRS is not merged into the SRS |
| OI-15 | Bookings (with cancellations and no-shows), utilization and revenue reports |
| OI-23 | The MVP interface is in English only; Vietnamese is added later (BR-091) |

## 9. Next steps

The StRS (v0.7) is derived from this document and sets the MVP scope. Next the SyRS is written, followed by the SRS, both for the MVP, which will turn the stakeholder needs into verifiable software requirements and resolve the open issues above.