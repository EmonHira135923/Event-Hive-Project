import type { RequestHandler } from "express";
import { bookingsService } from "./booking.service";

const createBooking: RequestHandler = async (req, res) => {
  try {
    const result = await bookingsService.createBookingIntoDB(
      req.body,
      req.user!.id,
    );
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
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

const getAllBooking: RequestHandler = async (req, res) => {
  try {
    const result = await bookingsService.getAllBookingFromDB(
      Number(req.user!.id),
    );
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result ?? [],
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

export const bookingController = {
  createBooking,
  getAllBooking,
};
