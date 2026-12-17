namespace spa;

using {cuid, managed} from '@sap/cds/common';

// ---------- Types ----------
type Gender        : String(10) enum {
    Female;
    Male;
}

type Seniority     : String(10) enum {
    Trainee;
    Standard;
    Advanced;
}

type Pressure      : String(10) enum {
    Light;
    Medium;
    Strong;
}

type Proficiency   : String(15) enum {
    Basic;
    Conversational;
}

type RoomType      : String(5) enum {
    Dry;
    Wet;
}

type Role          : String(10) enum {
    Lead;
    Support;
}

type Channel       : String(10) enum {
    Hotline;
    Mobile;
    Website;
    Email;
    WalkIn;
}

type BookingStatus : String(15) enum {
    Pending;
    Confirmed;
    NeedsReassign;
    Cancelled;
}

type CancelReason  : String(50) enum {
    CustomerRequest;
    NoShow;
}

// ---------- Settings ----------
entity Settings {
    key ID         : Integer;
        autoAssign : Boolean default true; // spa admin switch
}

// ---------- Master data ----------
entity Customers : cuid, managed {
    name              : String(100);
    phone             : String(30);
    gender            : Gender;
    preferredPressure : Pressure;
    preferredLanguage : String(20);
}

entity ServiceCategories {
    key code         : String(20);
        name         : String(100);
        minSeniority : Seniority; // lowest seniority allowed to lead this category
}

entity Services : cuid {
    code        : String(20);
    name        : String(100);
    category    : Association to ServiceCategories;
    durationMin : Integer; // 60 / 90 / 120
    roomType    : RoomType;
}

entity Therapists : cuid, managed {
    name       : String(100);
    gender     : Gender;
    seniority  : Seniority;
    active     : Boolean default true;
    categories : Composition of many TherapistCategories
                     on categories.therapist = $self;
    pressures  : Composition of many TherapistPressures
                     on pressures.therapist = $self;
    languages  : Composition of many TherapistLanguages
                     on languages.therapist = $self;
}

entity TherapistCategories {
    key therapist : Association to Therapists;
    key category  : Association to ServiceCategories;
}

entity TherapistPressures {
    key therapist : Association to Therapists;
    key pressure  : Pressure;
}

entity TherapistLanguages {
    key therapist   : Association to Therapists;
    key language    : String(20);
        proficiency : Proficiency;
}

entity Shifts : cuid {
    therapist : Association to Therapists;
    date      : Date;
    startTime : Time;
    endTime   : Time;
}

entity Absences : cuid, managed {
    therapist : Association to Therapists;
    fromDate  : Date;
    toDate    : Date;
    reason    : String(100);
}

entity Rooms : cuid {
    name        : String(50);
    roomType    : RoomType;
    isPrivate   : Boolean default false; // private = locked to ONE booking (all beds reserved)
    prepMinutes : Integer default 10; // cleaning time after each booking
    active      : Boolean default true;
    beds        : Composition of many Beds
                      on beds.room = $self;
}

entity Beds : cuid {
    room  : Association to Rooms;
    label : String(20);
}

// ---------- Bookings ----------
entity Bookings : cuid, managed {
    customer           : Association to Customers;
    service            : Association to Services;
    date               : Date;
    startTime          : Time;
    endTime            : Time; // derived: startTime + service duration
    guests             : Integer default 1 @assert.range: [
        1,
        2
    ]; // 2 = couple (two therapists, private room)
    isVip              : Boolean default false;
    pressure           : Pressure; // hard requirement when set
    genderPreference   : Gender; // explicit customer request (hard)
    languageRequired   : String(20); // only when the customer asks for it
    requestedTherapist : Association to Therapists;
    room               : Association to Rooms;
    status             : BookingStatus default 'Pending';
    cancelReason       : CancelReason;
    channel            : Channel;
    depositPaid        : Boolean default false;
    notes              : String(500);
    therapists         : Composition of many BookingTherapists
                             on therapists.booking = $self;
}

entity BookingTherapists {
    key booking   : Association to Bookings;
    key therapist : Association to Therapists;
        role      : Role; // Lead performs; Support assists / supervises
}

// ---------- Slot grid: 15-minute slots, 09:00-21:00 = 48 slots (index 0..47) ----------
// The composite primary key is the conflict guard: the database itself rejects double booking.
entity TherapistSlots {
    key therapist : Association to Therapists;
    key date      : Date;
    key slot      : Integer;
        booking   : Association to Bookings;
}

entity BedSlots {
    key bed     : Association to Beds;
    key date    : Date;
    key slot    : Integer;
        booking : Association to Bookings;
}
