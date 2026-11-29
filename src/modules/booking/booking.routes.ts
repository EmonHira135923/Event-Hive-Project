import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router();

router.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer", "attendee"),
  bookingController.createBooking,
);
router.get("/", authMiddleware.verifyToken, bookingController.getAllBooking);
router.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer", "attendee"),
  bookingController.cancelBooking,
);

export const bookingRoutes = router;
