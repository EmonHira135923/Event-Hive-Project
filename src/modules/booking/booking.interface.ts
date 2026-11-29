export type Status_bookings = "confirmed" | "cancelled";
export interface IBookings {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: Status_bookings;
  created_at: Date;
  updated_at: Date;
}

export interface ICreateBooking {
  event_id: number;
  tickets_booked: number;
}
