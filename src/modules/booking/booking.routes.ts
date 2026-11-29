import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";
import { bookingMiddleware } from "../../middleware/bookings.middleware";

const router = Router();

router.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer", "attendee"),
  bookingMiddleware.createBookings,
  bookingController.createBooking,
);
router.get("/",authMiddleware.verifyToken,bookingController.getAllBooking);

export const bookingRoutes = router;
