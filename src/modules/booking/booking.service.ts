import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import type { ICreateBooking } from "./booking.interface";

const createBookingIntoDB = async (
  payload: ICreateBooking,
  attendeeID: number,
) => {
  const { event_id, tickets_booked } = payload;

  const getEvent = await pool.query(Schema.findEventByIDQuery, [event_id]);
  const event = getEvent.rows[0];
  const totalPrice = Number(event.price) * tickets_booked;

  await pool.query(Schema.updateAvailableSeatsQuery, [
    tickets_booked,
    event_id,
  ]);

  const result = await pool.query(Schema.createBookingsQuery, [
    event_id,
    attendeeID,
    tickets_booked,
    totalPrice,
    "confirmed",
  ]);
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

export const bookingsService = {
  createBookingIntoDB,
  getAllBookingFromDB,
};
