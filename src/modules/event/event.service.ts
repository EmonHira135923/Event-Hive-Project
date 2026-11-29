import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import { AppError } from "../../utils/AppError";
import type { IEvent } from "./event.interface";

const isValidDate = (value: string) => {
  if (Number.isNaN(Date.parse(value))) {
    return false;
  }

  const dateOnly = value.slice(0, 10);
  const date = new Date(dateOnly);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === dateOnly
  );
};

const createEventIntoDB = async (payload: IEvent) => {
  if (
    !payload ||
    typeof payload.title !== "string" ||
    payload.title.trim() === "" ||
    typeof payload.description !== "string" ||
    payload.description.trim() === "" ||
    typeof payload.category !== "string" ||
    payload.category.trim() === "" ||
    typeof payload.date !== "string" ||
    !isValidDate(payload.date) ||
    typeof payload.location !== "string" ||
    payload.location.trim() === "" ||
    typeof payload.total_seats !== "number" ||
    !Number.isInteger(payload.total_seats) ||
    payload.total_seats <= 0 ||
    typeof payload.price !== "number" ||
    payload.price < 0
  ) {
    throw new AppError("Validation Error", 400);
  }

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
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid event id", 400);
  }

  const result = await pool.query(Schema.getSingleEventQuery, [id]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};

const updateEventsFromDB = async (
  payload: Partial<IEvent>,
  id: number,
  organizerId: number,
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid id", 400);
  }

  if (!payload) {
    throw new AppError("Validation Error", 400);
  }

  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];
  const fields = Object.keys(payload);
  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    throw new AppError("Validation Error", 400);
  }

  if (
    ("title" in payload &&
      (typeof payload.title !== "string" || payload.title.trim() === "")) ||
    ("description" in payload &&
      (typeof payload.description !== "string" ||
        payload.description.trim() === "")) ||
    ("category" in payload &&
      (typeof payload.category !== "string" ||
        payload.category.trim() === "")) ||
    ("date" in payload &&
      (typeof payload.date !== "string" || !isValidDate(payload.date))) ||
    ("location" in payload &&
      (typeof payload.location !== "string" ||
        payload.location.trim() === "")) ||
    ("total_seats" in payload &&
      (typeof payload.total_seats !== "number" ||
        !Number.isInteger(payload.total_seats) ||
        payload.total_seats <= 0)) ||
    ("price" in payload &&
      (typeof payload.price !== "number" || payload.price < 0))
  ) {
    throw new AppError("Validation Error", 400);
  }

  const eventResult = await pool.query(Schema.findEventByIDQuery, [id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw new AppError("Not the owner", 403);
  }

  const updatePayload = { ...payload };
  if ("total_seats" in payload) {
    const soldResult = await pool.query(Schema.getConfirmedTicketsQuery, [id]);
    const availableSeats =
      Number(payload.total_seats) - Number(soldResult.rows[0].sold);
    if (availableSeats < 0) {
      throw new AppError(
        "total_seats below tickets sold",
        400,
      );
    }
    updatePayload.available_seats = availableSeats;
  }

  const result = await pool.query(Schema.updateEventQuery, [
    updatePayload.title ?? null,
    updatePayload.description ?? null,
    updatePayload.category ?? null,
    updatePayload.date ?? null,
    updatePayload.location ?? null,
    updatePayload.total_seats ?? null,
    updatePayload.available_seats ?? null,
    updatePayload.price ?? null,
    id,
    organizerId,
  ]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};

const deleteEvents = async (id: number, organizerId: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid id", 400);
  }

  const eventResult = await pool.query(Schema.findEventByIDQuery, [id]);
  if (eventResult.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw new AppError("Not the owner", 403);
  }

  const bookingsResult = await pool.query(Schema.hasConfirmedBookingsQuery, [
    id,
  ]);
  if (bookingsResult.rows.length > 0) {
    throw new AppError("Event has confirmed bookings", 400);
  }

  const result = await pool.query(Schema.deleteEventQuery, [id]);
  if (result.rowCount === 0) {
    throw new AppError("Event not found", 404);
  }
  return result;
};

export const eventsService = {
  createEventIntoDB,
  getEventFromDB,
  getSingleEventsFromDB,
  updateEventsFromDB,
  deleteEvents,
};
