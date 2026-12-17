using {BookingService} from './booking-service';

annotate BookingService.Bookings with @(
    UI.SelectionFields: [
        date,
        status
    ],
    UI.LineItem       : [
        {
            Value: date,
            Label: 'Date'
        },
        {
            Value: startTime,
            Label: 'Start'
        },
        {
            Value: endTime,
            Label: 'End'
        },
        {
            Value: customer.name,
            Label: 'Customer'
        },
        {
            Value: service.name,
            Label: 'Service'
        },
        {
            Value: room.name,
            Label: 'Room'
        },
        {
            Value: status,
            Label: 'Status'
        },
        {
            $Type : 'UI.DataFieldForAction',
            Action: 'BookingService.cancel',
            Label : 'Cancel booking'
        }
    ]
);

annotate BookingService.Bookings with {
    date   @title: 'Date';
    status @title: 'Status';
};
