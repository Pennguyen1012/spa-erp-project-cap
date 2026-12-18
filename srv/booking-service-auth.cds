// Authorization for the staff service (BookingService).
// Roles: Admin, FrontOffice, ShiftManager. Customers use PortalService instead.
// Default deny: every entity and action below is listed explicitly.
using {BookingService} from './booking-service';

annotate BookingService with @(requires: [
    'Admin',
    'FrontOffice',
    'ShiftManager'
]);

// ---------- Master data: staff read, Admin writes ----------
annotate BookingService.Settings with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.ServiceCategories with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.Services with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.Therapists with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.TherapistCategories with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.TherapistPressures with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.TherapistLanguages with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.Rooms with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

annotate BookingService.Beds with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : 'Admin'
    }
]);

// ---------- Shifts and absences: ShiftManager and Admin write ----------
annotate BookingService.Shifts with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : [
            'Admin',
            'ShiftManager'
        ]
    }
]);

annotate BookingService.Absences with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: 'WRITE',
        to   : [
            'Admin',
            'ShiftManager'
        ]
    }
]);

// ---------- Customers: front office and Admin ----------
annotate BookingService.Customers with @(restrict: [{
    grant: [
        'READ',
        'WRITE'
    ],
    to   : [
        'Admin',
        'FrontOffice'
    ]
}]);

// ---------- Bookings ----------
// Bound actions are granted by name inside the entity restriction.
annotate BookingService.Bookings with @(restrict: [
    {
        grant: 'READ',
        to   : [
            'Admin',
            'FrontOffice',
            'ShiftManager'
        ]
    },
    {
        grant: [
            'WRITE',
            'suggest',
            'assign',
            'cancel'
        ],
        to   : [
            'Admin',
            'FrontOffice'
        ]
    }
]);

// Assignments and slots are written only by the service logic, never directly.
annotate BookingService.BookingTherapists with @(restrict: [{
    grant: 'READ',
    to   : [
        'Admin',
        'FrontOffice',
        'ShiftManager'
    ]
}]);

annotate BookingService.TherapistSlots with @(restrict: [{
    grant: 'READ',
    to   : [
        'Admin',
        'FrontOffice',
        'ShiftManager'
    ]
}]);

annotate BookingService.BedSlots with @(restrict: [{
    grant: 'READ',
    to   : [
        'Admin',
        'FrontOffice',
        'ShiftManager'
    ]
}]);

// ---------- Unbound actions ----------
annotate BookingService.optimizeDay with @(requires: [
    'Admin',
    'FrontOffice'
]);

annotate BookingService.reportAbsence with @(requires: [
    'Admin',
    'ShiftManager'
]);
