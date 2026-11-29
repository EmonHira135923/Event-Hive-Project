import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import { AppError } from "../../utils/AppError";
import type { ICreateBooking } from "./booking.interface";

const createBookingIntoDB = async (
  payload: ICreateBooking,
  attendeeID: number,
) => {
  if (
    !payload ||
    !Number.isInteger(payload.event_id) ||
    payload.event_id <= 0 ||
    !Number.isInteger(payload.tickets_booked) ||
    payload.tickets_booked <= 0
  ) {
    throw new AppError("Validation Error", 400);
  }

  const { event_id, tickets_booked } = payload;
  const eventResult = await pool.query(Schema.findEventByIDQuery, [event_id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }

  const event = eventResult.rows[0];
  if (Number(event.organizer_id) === Number(attendeeID)) {
    throw new AppError("Organizers cannot book their own events", 403);
  }
  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError("Event already passed", 400);
  }
  if (event.available_seats < tickets_booked) {
    throw new AppError("Insufficient available seats for this event", 400);
  }

  const result = await pool.query(Schema.createBookingQuery, [
    tickets_booked,
    event_id,
    attendeeID,
  ]);
  if (result.rowCount === 0) {
    throw new AppError("Insufficient available seats for this event", 400);
  }
  return result;
};

const getAllBookingFromDB = async (attendeeID: number) => {
  const result = await pool.query(Schema.getAllBookingQuery, [attendeeID]);

  const bookings = result.rows.map((booking) => ({
    id: booking.id,

    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: booking.event_date,
      location: booking.event_location,
    },

    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
  }));

  return bookings ?? [];
};

const cancelBookingIntoDB = async (bookingID: number, attendeeID: number) => {
  if (!Number.isInteger(bookingID) || bookingID <= 0) {
    throw new AppError("Invalid id", 400);
  }

  const bookingResult = await pool.query(Schema.findBookingByIDQuery, [
    bookingID,
  ]);
  if (bookingResult.rowCount === 0) {
    throw new AppError("Booking not found", 404);
  }

  const booking = bookingResult.rows[0];
  if (Number(booking.attendee_id) !== Number(attendeeID)) {
    throw new AppError("Booking belongs to another user", 403);
  }
  if (booking.status === "cancelled") {
    throw new AppError("Already cancelled", 409);
  }

  const eventResult = await pool.query(Schema.findEventByIDQuery, [
    booking.event_id,
  ]);
  const event = eventResult.rows[0];
  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError("Event already passed", 400);
  }

  const result = await pool.query(Schema.cancelBookingQuery, [bookingID]);
  if (result.rowCount === 0) {
    throw new AppError("Already cancelled", 409);
  }
  return result.rows[0];
};

export const bookingsService = {
  createBookingIntoDB,
  getAllBookingFromDB,
  cancelBookingIntoDB,
};
