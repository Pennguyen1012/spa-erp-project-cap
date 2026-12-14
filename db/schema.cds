namespace spa;

using {cuid, managed} from '@sap/cds/common';

type Gender            : String(10) enum {
    Female;
    Male;
}

type Seniority         : String(10) enum {
    Trainee;
    Standard;
    Advanced;
}

type HandPressure      : String(10) enum {
    Light;
    Medium;
    Strong;
}

type Proficiency       : String(15) enum {
    Basic;
    Conversational;
}

type RoomType          : String(5) enum {
    Dry;
    Wet;
}

type Role              : String(10) enum {
    Lead;
    Support;
}

type SchedulingChannel : String(10) enum {
    Hotline;
    Mobile;
    Website;
    Email;
    WalkIn;
}

type BookingStatus     : String(15) enum {
    Pending;
    Confimed;
    NeedsReassign;
    Cancelled;
}

entity Settings {
    key ID         : Integer;
        autoAssign : Boolean default true; // can be switched off by the spa admin role
}

entity Customers : cuid, managed {
    name              : String(100);
    phone             : String(30);
    gender            : Gender;
    prefferedPressure : HandPressure;
    prefferedLanguage : String(20);
}

entity ServiceCategories {
    key code         : String(20);
        name         : String(100);
        minSeniority : Seniority // lowest seniority allowed to lead this category

}

entity Services : cuid {
    code     : String(20);
    name     : String(100);
    category : Association to ServiceCategories;
    duration : Integer;
    roomType : RoomType;
}

entity Therapists : cuid, managed {
    name       : String(100);
    gender     : Gender;
    seniority  : Seniority;
    active     : Boolean default true;
    categories : Composition of many TherapistsCategories;
    pressures  : Composition of many TherapistPressures;
    languages  : Composition of many TherapistLanguages;
}

entity TherapistsCategories {
    key therapist : Association to Therapists;
    key category  : Association to ServiceCategories;
}

entity TherapistPressures {
    key therapist : Association to Therapists;
    key pressure  : HandPressure;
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
    isPrivate   : Boolean default false; // this option is dependent on the availability of private rooms and the booking
    prepMinutes : Integer default 10; // cleaning time after each booking
    active      : Boolean default true;
    beds        : Composition of many Beds
                      on beds.room = $self;
}

entity Beds : cuid {
    room  : Association to Rooms;
    label : String(20);
}

entity Bookings : cuid, managed {
    customer           : Association to Customers;
    service            : Association to Services;
    date               : Date;
    startTime          : Time;
    endTime            : Time;
    guests             : Integer default 1;
    isVip              : Boolean default false;
    pressure           : HandPressure;
    genderPreference   : Gender;
    languageRequired   : String(20);
    requestedTherapist : Association to Therapists;
    room               : Association to Rooms;
    status             : BookingStatus default 'Pending';
    channel            : SchedulingChannel;
    depositPaid        : Boolean default false;
    notes              : String(500);
    therapists         : Composition of many BookingTherapists
                             on therapists.booking = $self;
}

entity BookingTherapists {
    key booking   : Association to Bookings;
    key therapist : Association to Therapists;
        role      : Role;
}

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
