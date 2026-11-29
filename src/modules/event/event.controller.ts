import type { RequestHandler } from "express";
import { eventsService } from "./event.service";
import sendResponse from "../../utils/sendResponse";

const createEvents: RequestHandler = async (req, res, next) => {
  try {
    const eventData = {
      ...req.body,
      organizer_id: req.user!.id,
    };
    const result = await eventsService.createEventIntoDB(eventData);
    sendResponse(res, {
      status: 201,
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents: RequestHandler = async (req, res, next) => {
  try {
    const search = req.query.search as string | undefined;
    const result = await eventsService.getEventFromDB(search);
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Events retrieved successfully",
      data: result.rows ?? [],
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvents: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await eventsService.getSingleEventsFromDB(id);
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

    sendResponse(res, {
      status: 200,
      success: true,
      message: "Event retrieved successfully",
      data: eventData,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvents: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await eventsService.updateEventsFromDB(
      req.body,
      id,
      Number(req.user!.id),
    );
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Event updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await eventsService.deleteEvents(id, Number(req.user!.id));
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvents,
  getAllEvents,
  getSingleEvents,
  updateEvents,
  deleteEvent,
};
