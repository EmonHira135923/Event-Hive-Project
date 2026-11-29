import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import type { ICreateBooking } from "./booking.interface";

const createBookingIntoDB = async (
  payload: ICreateBooking,
  attendeeID: number,
) => {
  const { event_id, tickets_booked } = payload;

  const getEvent = await pool.query(Schema.findEventByID, [event_id]);
  const event = getEvent.rows[0];
  const totalPrice = Number(event.price) * tickets_booked;

  await pool.query(Schema.updateAvailableSeats, [tickets_booked, event_id]);

  const result = await pool.query(Schema.createBookingsQuery, [
    event_id,
    attendeeID,
    tickets_booked,
    totalPrice,
    "confirmed",
  ]);
  return result;
};

export const bookingsService = {
  createBookingIntoDB,
};
