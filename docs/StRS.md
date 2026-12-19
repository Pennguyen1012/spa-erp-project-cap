# Stakeholder Requirements Specification (StRS): Spa Management ERP

Version 0.7 (Draft) | 19 December 2026 | Author: Nguyen Quang Thinh | Basis: ISO/IEC/IEEE 29148:2018 (tailored, lightweight)

Source: [BRS v0.8](BRS.md). This document says what each stakeholder needs. The SyRS and then the SRS will turn these needs into verifiable requirements.

**Priority (MoSCoW, confirmed by the owner):** M = Must, S = Should, C = Could.

**Release plan (owner decision, 19 December 2026):** the first release is an MVP and delivers only the Must (M) needs. Should (S) and Could (C) needs stay recorded here but are deferred to later releases. Reason: one developer and no budget (BC-01, BC-03). See "Release scope" in section 2.

## 1. Stakeholders

| Stakeholder | Uses the system? | Role |
| --- | --- | --- |
| Spa admin / owner | Yes | `Admin` |
| Front office (receptionist) | Yes | `FrontOffice` |
| Shift manager (or other staff) | Yes | `ShiftManager` |
| Customers (walk-in, member, group) | Yes, via the online portal | `Customer` |
| Therapists | No. Their skills and shifts are entered for them | none |

A staff member can hold several roles.

## 2. Stakeholder needs

### Front office

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-F01 | Record every booking, from any channel, in one place with the customer's preferences (requested therapist, preferred therapist gender, hand pressure, language) | M | BR-001 to 003 |
| SN-F02 | See a suggested therapist and room that follow the spa's rules, and always be able to override it | M | BR-010 to 013 |
| SN-F03 | Never double-book a therapist, bed or room, and keep room preparation time | M | BR-014, 015 |
| SN-F04 | When the requested therapist is busy, offer a new time with them or another therapist | M | BR-016 |
| SN-F05 | Record the deposit; mark a booking cancelled or no-show; record the deposit outcome (returned or kept) under the spa's deposit policy, with proof for a manual return. A no-show or a late cancellation keeps the deposit unless I override it with a reason; the admin can review returns and overrides | M | BR-005 to 009 |
| SN-F06 | Confirm bookings requested online (they wait as Pending until confirmed) | S | BR-060 |
| SN-F07 | Book a group of N guests as one booking across several rooms, with rooms close together whenever possible | S | BR-042 |
| SN-F08 | Record an invoice per booking (service, amount, payment method) under Vietnamese tax and e-invoice rules. First version: the spa issues the e-invoice outside the system and the system records its number | S | BR-050 |
| SN-F09 | Retrieve a customer's booking history | S | BR-041 |
| SN-F10 | Sell bundled sessions (for example a 90-minute massage plus facial) and prepaid cards (buy 5, get 1 free), and deduct each session used | C | BR-053 |
| SN-F11 | Be flagged when an online request has stayed Pending too long, so none is forgotten | S | BR-062 |
| SN-F12 | Be told when a customer cancels online, so I can return the deposit and record it | S | BR-063 |

### Spa admin

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-A01 | Configure the spa: opening hours, service durations, categories and minimum seniority, rooms and beds, preparation time, and the deposit amount and rules (rules may vary by service or group size, OI-18), and the late-cancellation cut-off (default 2 hours) | M | BR-080 |
| SN-A02 | Maintain therapist profiles: gender, seniority, permitted categories, pressures, languages | M | BR-020, 021 |
| SN-A03 | Switch automatic assignment on or off | M | BR-012 |
| SN-A04 | Control who may do what by role | M | BR-092 |
| SN-A11 | Show, correct, delete or anonymize a customer's personal data when the customer asks, and clear customer profiles with no booking for 24 months | M | BR-044, 045 |
| SN-A05 | Bookings report, including cancellations and no-shows as a short section | S | BR-070 |
| SN-A06 | Utilization report for therapists and rooms | S | BR-071 |
| SN-A07 | Revenue report | C | BR-072 |
| SN-A08 | Track inventory: consumables (oils, towels) with usage worked out from periodic stock counts, and retail products with sales | C | BR-051 |
| SN-A09 | Calculate therapist commission from configurable rules, and produce a commission statement per therapist | C | BR-052 |
| SN-A10 | Configure which rooms are close together (for groups) and how long a Pending request may wait before it is flagged | S | BR-083 |

### Shift manager

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-S01 | Set the weekly shifts, by importing an Excel file or typing them in | M | BR-022 |
| SN-S02 | Record an emergency absence and the chosen substitute, and see which bookings were affected and reassigned | M | BR-023, 024 |
| SN-S03 | Print or export the weekly shift schedule, so therapists can see their shifts | S | BR-025 |

### Customers

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-C01 | Request a booking online with my own account | S | BR-060 |
| SN-C02 | See my bookings and their status, and cancel my own booking | S | BR-061 |
| SN-C03 | Get a booking confirmation or reminder by email and by SMS or Zalo | S | BR-090 |
| SN-C04 | Have my data visible only to me and to the spa | M | BR-092 |
| SN-C05 | Register an account, reset my password and edit my profile | S | BR-064 |

### Everyone

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-X01 | Use the interface in Vietnamese or English | S | BR-091 |
| SN-X02 | A system that stays usable at peak: up to 80 bookings a day, 20 therapists, 10 rooms, 25 beds | M | BR-082 |
| SN-X03 | One branch first. Each spa runs its own deployment of the system | M | BR-081 |

### All staff (`Admin`, `FrontOffice`, `ShiftManager`)

| ID | Need | Pri | Traces to |
| --- | --- | --- | --- |
| SN-ST01 | See the history of changes to a booking and its assignment (what changed, who, when), including reassignments after an absence. Customers never see it | S | BR-100, 024 |

### Release scope

**MVP (Must needs):** SN-F01, SN-F02, SN-F03, SN-F04, SN-F05, SN-A01, SN-A02, SN-A03, SN-A04, SN-A11, SN-S01, SN-S02, SN-C04, SN-X02, SN-X03.

**Deferred to later releases (Should and Could needs):** SN-F06 to SN-F12, SN-A05 to SN-A10, SN-S03, SN-C01 to SN-C03, SN-C05, SN-X01, SN-ST01.

How the MVP applies a Must need that touches a deferred feature:

| Need | In the MVP |
| --- | --- |
| SN-F01 | Channels recorded by the front office: hotline, mobile, website, email and walk-in. The customer portal channel comes later |
| SN-A01 | Applies in full. The settings that belong to deferred features (rooms close together, Pending-flag time) are in SN-A10 |
| SN-A04 | Roles `Admin`, `FrontOffice` and `ShiftManager`. The `Customer` role comes with the portal |
| SN-C04 | Customers have no account in the MVP, so their data is visible only to staff roles. Customer-only access comes with the portal |
| Interface language | English only (SN-X01 deferred). Vietnamese comes later with SN-X01 |

## 3. Constraints and risks

- No budget: only free and open-source tools and free hosting (BC-01).
- MVP delivery target: late February to early March 2027 (BC-06, set by the owner).
- Built with SAP CAP (Node.js), by one developer (BC-02, BC-03).
- **Risk (deferred):** e-invoice providers and SMS or Zalo messaging often cost money. This conflicts with the no-budget constraint. SN-F08 and SN-C03 are outside the MVP, so the MVP uses no paid service. SN-F08 starts with a manual fallback (the e-invoice is issued outside the system); SN-C03 still needs a free or manual fallback when it is scheduled.

## 4. Notes for the SyRS and SRS

- The SyRS and SRS specify the MVP (Must needs) in full. Deferred needs are listed as future scope and are not specified yet. The design should not block them: for example, do not hard-code the 2-guest limit, and keep room for packages and for a customer role.

- The current system allows at most 2 guests per booking. Group bookings (SN-F07) need more, and rooms need a "close together" attribute.
- Packages (SN-F10) need a balance of sessions per customer.
- Therapists do not log in, so no screens or roles are needed for them.
- Each spa runs its own deployment (single-tenant). The system needs no tenant separation; other spas reuse it through configuration and their own deployment.
- Deposit policy: returned on a cancellation made at least 2 hours before the start, kept on a no-show or a late cancellation unless the front office overrides it with a recorded reason. The cut-off is a setting, not hard-coded. The front office records returns; the admin reviews them afterwards.
- Data protection: Law 91/2025/QH15 and Decree 356/2025/ND-CP apply (they replaced Decree 13/2023). The MVP has no customer portal, so staff handle customers' requests to see, correct or delete their data. Invoice and tax records are kept separately (assumed 10 years, to be confirmed by the spa's accountant).
- Consumables (SN-A08): therapists and the front office do not record usage per treatment. The admin enters periodic stock counts, and usage is the difference between counts plus purchases.
- Booking history (SN-ST01) is for staff roles only and is never shown through the customer portal.
- Portal bookings are created as Pending and never auto-assigned. The front office confirms them.
- A customer who cancels online gets the cancel reason `CustomerRequest`.
- The time after which a Pending request is flagged is a setting (SN-A10). Its default value is open (OI-22).
- Booking history (SN-ST01) covers status, cancellation, therapist, room and time changes, and reassignments after an absence.

## 5. BRS open issues (as of BRS v0.8)

**Resolved here**

| BRS issue | Decision |
| --- | --- |
| OI-01 Billing | Invoice per booking plus tax and e-invoice rules (approach: OI-17) |
| OI-02 Inventory | Consumables and retail products |
| OI-03 Payroll | Commission calculated from rules (rules: OI-16) |
| OI-04 Groups | One group booking across several rooms, rooms close together |
| OI-05 Membership | Bundled sessions and prepaid cards (details: OI-19) |
| OI-06 Portal | Customer accounts; bookings stay Pending until confirmed; customers may cancel their own |
| OI-07 VIP | A service pack only, not a customer title |
| OI-08 Cancellation | 2-hour cut-off (default); late cancellation keeps the deposit like a no-show unless the front office overrides it; front office records the return, admin reviews |
| OI-09 Data protection | PDPL 91/2025 and Decree 356/2025 apply; staff-only access; view, correct or delete on request; 24-month retention for inactive profiles |
| OI-10 Reuse | One deployment per spa (single-tenant); other spas reuse the system through configuration |
| OI-11 Language | Vietnamese and English |
| OI-12 Deadline | MVP target late February to early March 2027 |
| OI-13 Notifications | Email and SMS or Zalo |
| OI-14 Document set | Four separate documents: BRS, StRS, SyRS, SRS |
| OI-15 Reports | Bookings, utilization, revenue |
| OI-23 MVP language | English only in the MVP; Vietnamese added later (SN-X01) |

**Still open**

No open issue blocks the MVP. All issues below are post-MVP and wait for their release.

| ID | Question | When |
| --- | --- | --- |
| OI-16 | Commission rules (rates, per service, per therapist level) | Post-MVP |
| OI-17 | E-invoice legal basis, provider and cost. The fallback is manual (issued outside the system, number recorded) | Post-MVP |
| OI-18 | Group rules: maximum size, deposit, therapist per guest, cancelling part of a group | Post-MVP |
| OI-19 | Package rules: validity period, transfer, refund, what the free session can be | Post-MVP |
| OI-20 | Notification timing, provider and cost | Post-MVP |
| OI-21 | Matching a new online account to an existing walk-in customer record | Post-MVP |
| OI-22 | How long a Pending online request may wait before it is flagged, and who is notified | Post-MVP |

## 6. Revision history

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 18 December 2026 | First draft |
| 0.2 | 19 December 2026 | Aligned with BRS v0.3: new needs SN-F11 and SN-X04; deposit kept on no-show (SN-F05); Pending-flag setting added to SN-A01; trace numbers corrected (SN-A04, A06, A07, C02, C03, C04, X01); OI-14 resolved and OI-22 added |
| 0.3 | 19 December 2026 | MVP scope: only Must needs in the first release, Should and Could deferred (release plan and release scope added); priorities confirmed by the owner; risk on paid services marked deferred; open issues tagged by MVP need; OI-23 added; aligned with BRS v0.4 |
| 0.4 | 19 December 2026 | Review fixes: SN-A01 no longer holds settings for deferred features (new SN-A10); history restricted to staff (SN-X04 replaced by SN-ST01); new needs SN-F12, SN-C05, SN-S03; SN-F01, SN-F05, SN-F08, SN-A01, SN-A08, SN-A09 clarified; SN-F11 reordered; OI-10 resolved (one deployment per spa); aligned with BRS v0.5 |
| 0.5 | 19 December 2026 | Open issues: only OI-07, OI-08, OI-09, OI-12 and OI-23 are needed before the MVP; all others post-MVP; aligned with BRS v0.6 |
| 0.6 | 19 December 2026 | OI-23 resolved: the MVP interface is in English only; aligned with BRS v0.7 |
| 0.7 | 19 December 2026 | OI-07, OI-08, OI-09, OI-12 resolved; new Must need SN-A11 (personal data requests and 24-month clearing); SN-F05 and SN-A01 updated for the 2-hour cut-off; delivery target added; no open issue blocks the MVP; aligned with BRS v0.8 |