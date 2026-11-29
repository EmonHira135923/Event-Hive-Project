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

const updateEvents: RequestHandler = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid Event ID",
      });
    }

    const body = req.body ?? {};
    const { title, description, category, date, location, total_seats, price } =
      body;
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];
    const providedFields = Object.keys(body).filter((field) =>
      allowedFields.includes(field),
    );
    const unknownFields = Object.keys(body).filter(
      (field) => !allowedFields.includes(field),
    );

    if (providedFields.length === 0 || unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          unknownFields.length > 0
            ? "Only updatable event fields are allowed"
            : "At least one field is required",
      });
    }

    if (
      ("title" in body &&
        (typeof title !== "string" || title.trim() === "")) ||
      ("description" in body &&
        (typeof description !== "string" || description.trim() === "")) ||
      ("category" in body &&
        (typeof category !== "string" || category.trim() === "")) ||
      ("date" in body &&
        (typeof date !== "string" || isNaN(Date.parse(date)))) ||
      ("location" in body &&
        (typeof location !== "string" || location.trim() === "")) ||
      ("total_seats" in body &&
        (typeof total_seats !== "number" ||
          !Number.isInteger(total_seats) ||
          total_seats <= 0)) ||
      ("price" in body && (typeof price !== "number" || price < 0))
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

export const eventsMiddleware = { createEvents, updateEvents };
