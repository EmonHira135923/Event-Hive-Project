import type { RequestHandler } from "express";
import { eventsService } from "./event.service";

const createEvents: RequestHandler = async (req, res) => {
  try {
    const eventData = {
      ...req.body,
      organizer_id: req.user!.id,
    };
    const result = await eventsService.createEventIntoDB(eventData);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error: unknown) {
    const err =
      error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({
      success: false,
      message: err,
    });
  }
};

const getAllEvents: RequestHandler = async (req, res) => {
  try {
    const search = req.query.search as string | undefined;
    const result = await eventsService.getEventFromDB(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows ?? [],
    });
  } catch (error: unknown) {
    const err =
      error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({
      success: false,
      message: err,
    });
  }
};

const getSingleEvents: RequestHandler = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid Event ID",
      });
    }

    const result = await eventsService.getSingleEventsFromDB(id);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event Not Found",
      });
    }

    const event = result.rows[0];

    const eventData = {
      id: event.id,
      title: event.title,
      description: event.description,
      category: event.category,
      date: event.date,
      location: event.location,
      total_seats: event.total_seats,
      available_seats: event.available_seats,
      price: event.price,
      organizer_id: event.organizer_id,

      organizer: {
        id: event.organizer_user_id,
        name: event.organizer_name,
        email: event.organizer_email,
      },

      created_at: event.created_at,
      updated_at: event.updated_at,
    };

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: eventData,
    });
  } catch (error: unknown) {
    const err =
      error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({
      success: false,
      message: err,
    });
  }
};

const updateEvents: RequestHandler = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updateResult = await eventsService.updateEventsFromDB(
      req.body,
      id,
      Number(req.user!.id),
    );

    if (updateResult.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event Not Found",
      });
    }

    if (updateResult.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "Only the event organizer can update this event",
      });
    }

    if (updateResult.status === "insufficient_seats") {
      return res.status(400).json({
        success: false,
        message: "Total seats cannot be lower than confirmed tickets sold",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updateResult.result.rows,
    });
  } catch (error: unknown) {
    const err =
      error instanceof Error ? error.message : "Internal Server Error";
    res.status(500).json({
      success: false,
      message: err,
    });
  }
};

const deleteEvent: RequestHandler = async (req, res) => {
  const id = Number(req.params.id);
  const result = await eventsService.deleteEvents(id);
  if (result.status === "confirmed_bookings") {
    return res.status(400).json({
      success: false,
      message: "event has confirmed bookings ",
    });
  }
  if (result.status === "not_found") {
    return res.status(404).json({
      success: false,
      message: "event not found",
    });
  }
  return res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvents,
  getAllEvents,
  getSingleEvents,
  updateEvents,
  deleteEvent,
};
