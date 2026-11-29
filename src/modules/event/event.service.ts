import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import type { IEvent } from "./event.interface";
const createEventIntoDB = async (payload: IEvent) => {
  const {
    organizer_id,
    title,
    price,
    category,
    date,
    location,
    description,
    total_seats,
  } = payload;

  const result = await pool.query(Schema.createEventsQuery, [
    organizer_id,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  ]);

  return result;
};

const getEventFromDB = async (search?: string) => {
  if (search) {
    const result = await pool.query(Schema.searchGetAllEventsQuery, [
      `%${search}%`,
    ]);
    return result;
  }
  const result = await pool.query(Schema.getAllEventsQuery);
  return result;
};

const getSingleEventsFromDB = async (id: number) => {
  const result = await pool.query(Schema.getSingleEventQuery, [id]);
  return result;
};

const updateEventsFromDB = async (
  payload: Partial<IEvent>,
  id: number,
  organizerId: number,
) => {
  const eventResult = await pool.query(
    "SELECT organizer_id FROM events WHERE id = $1",
    [id],
  );

  if (eventResult.rowCount === 0) {
    return { status: "not_found" as const };
  }

  const event = eventResult.rows[0];
  if (Number(event.organizer_id) !== organizerId) {
    return { status: "forbidden" as const };
  }

  const fields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ] as const;
  const values: (string | number | Date)[] = [];
  const setParts: string[] = [];

  for (const field of fields) {
    if (field in payload) {
      values.push(payload[field]!);
      setParts.push(`${field} = $${values.length}`);
    }
  }

  if ("total_seats" in payload) {
    const soldResult = await pool.query(
      `
        SELECT COALESCE(SUM(tickets_booked), 0) AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
      `,
      [id],
    );
    const availableSeats =
      Number(payload.total_seats) - Number(soldResult.rows[0].sold);

    if (availableSeats < 0) {
      return { status: "insufficient_seats" as const };
    }

    values.push(availableSeats);
    setParts.push(`available_seats = $${values.length}`);
  }

  values.push(id);
  values.push(organizerId);

  const query = `
    UPDATE events
    SET ${setParts.join(", ")}, updated_at = NOW()
    WHERE id = $${values.length - 1} AND organizer_id = $${values.length}
    RETURNING *;
  `;

  const result = await pool.query(query, values);
  if (result.rowCount === 0) {
    return { status: "not_found" as const };
  }
  return { status: "updated" as const, result };
};

const deleteEvents = async (id: number) => {
  const bookingsResult = await pool.query(Schema.hasConfirmedBookingsQuery, [
    id,
  ]);
  if (bookingsResult.rows[0].has_confirmed_bookings) {
    return { status: "confirmed_bookings" as const };
  }

  const result = await pool.query(Schema.deleteEventQuery, [id]);
  if (result.rowCount === 0) {
    return { status: "not_found" as const };
  }
  return { status: "deleted" as const };
};

export const eventsService = {
  createEventIntoDB,
  getEventFromDB,
  getSingleEventsFromDB,
  updateEventsFromDB,
  deleteEvents,
};
