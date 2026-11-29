import type { RequestHandler } from "express";
import { bookingsService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

const createBooking: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingsService.createBookingIntoDB(
      req.body,
      req.user!.id,
    );
    sendResponse(res, {
      status: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const getAllBooking: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingsService.getAllBookingFromDB(
      Number(req.user!.id),
    );
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result ?? [],
    });
  } catch (error) {
    next(error);
  }
};

const cancelBooking: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingsService.cancelBookingIntoDB(
      Number(req.params.id),
      Number(req.user!.id),
    );
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getAllBooking,
  cancelBooking,
};
