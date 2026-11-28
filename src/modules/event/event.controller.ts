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

export const eventController = { createEvents, getAllEvents };
