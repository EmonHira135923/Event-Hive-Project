import type { RequestHandler } from "express";

const createEvents: RequestHandler = async (req, res, next) => {
  try {
    const { title, description, category, date, location, total_seats, price } =
      req.body;

    if (
      typeof title !== "string" ||
      title.trim() === "" ||
      typeof description !== "string" ||
      description.trim() === "" ||
      typeof category !== "string" ||
      category.trim() === "" ||
      typeof date !== "string" ||
      isNaN(Date.parse(date)) ||
      typeof location !== "string" ||
      location.trim() === "" ||
      typeof total_seats !== "number" ||
      total_seats <= 0 ||
      !Number.isInteger(total_seats) ||
      typeof price !== "number" ||
      price < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const eventsMiddleware = { createEvents };
