import type { RequestHandler } from "express";
import { pool } from "../config/db";
import { Schema } from "../config/Schema";

const createBookings: RequestHandler = async (req, res, next) => {
  try {
    const { event_id, tickets_booked } = req.body;

    if (!Number.isInteger(event_id) || event_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid Event ID",
      });
    }

    if (
      !Number.isInteger(event_id) ||
      event_id <= 0 ||
      typeof tickets_booked !== "number" ||
      !Number.isInteger(tickets_booked) ||
      tickets_booked <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
      });
    }

    const getEvent = await pool.query(Schema.findEventByIDQuery, [event_id]);

    if (getEvent.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event Not Found",
      });
    }

    const event = getEvent.rows[0];
    if (event.organizer_id === req.user!.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot book your own event",
      });
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "event already passed",
      });
    }

    if (event.available_seats < tickets_booked) {
      return res.status(400).json({
        success: false,
        message: "insufficient seats",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const bookingMiddleware = {
  createBookings,
};
