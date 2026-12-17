using spa from '../db/schema';

type TherapistRef {
    therapist : UUID;
    role      : String;
} // role: Lead | Support

type PlanTherapist {
    id   : UUID;
    name : String;
    role : String;
}

type PlanItem {
    bookingId  : UUID;
    therapists : many PlanTherapist;
    roomId     : UUID;
    roomName   : String;
}

type UnassignedItem {
    bookingId : UUID;
    reasons   : many String;
}

type PlanResult {
    date            : Date;
    applied         : Boolean;
    objective       : Integer;
    restarts        : Integer;
    assigned        : Integer;
    unassignedCount : Integer;
    assignments     : many PlanItem;
    unassigned      : many UnassignedItem;
}

type TherapistOption {
    id    : UUID;
    name  : String;
    score : Integer;
}

type RoomOption {
    id    : UUID;
    name  : String;
    score : Integer;
}

type Suggestion {
    feasible         : Boolean;
    therapistOptions : many TherapistOption;
    roomOptions      : many RoomOption;
    plan             : PlanItem;
    reasons          : many String;
}

type SubstitutionResult {
    affected        : Integer;
    reassigned      : Integer;
    stillUnassigned : many UUID;
}

service BookingService {
    // master data (CRUD)
    entity Settings            as projection on spa.Settings;
    entity Customers           as projection on spa.Customers;
    entity ServiceCategories   as projection on spa.ServiceCategories;
    entity Services            as projection on spa.Services;
    entity Therapists          as projection on spa.Therapists;
    entity TherapistCategories as projection on spa.TherapistCategories;
    entity TherapistPressures  as projection on spa.TherapistPressures;
    entity TherapistLanguages  as projection on spa.TherapistLanguages;
    entity Shifts              as projection on spa.Shifts;
    entity Absences            as projection on spa.Absences;
    entity Rooms               as projection on spa.Rooms;
    entity Beds                as projection on spa.Beds;
    entity BookingTherapists   as projection on spa.BookingTherapists;

    entity Bookings            as projection on spa.Bookings
        actions {
            action suggest()                                         returns Suggestion; // ranked candidates + best plan, nothing is written
            action assign(therapists: many TherapistRef, room: UUID) returns Bookings; // manual assignment, validated
            action cancel()                                          returns Bookings;
        };

    // slot grid is maintained by the service only
    @readonly
    entity TherapistSlots      as projection on spa.TherapistSlots;

    @readonly
    entity BedSlots            as projection on spa.BedSlots;

    action optimizeDay(date: Date, apply: Boolean)                                      returns PlanResult; // 3C: plan all unassigned bookings of the day
    action reportAbsence(therapist: UUID, fromDate: Date, toDate: Date, reason: String) returns SubstitutionResult;
    action cancel(reason: spa.CancelReason)                                             returns Bookings;
}
