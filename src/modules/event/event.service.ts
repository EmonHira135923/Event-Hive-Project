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

export const eventsService = {
  createEventIntoDB,
  getEventFromDB,
  getSingleEventsFromDB,
};
