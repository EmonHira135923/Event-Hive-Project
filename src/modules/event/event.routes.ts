import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();
router.post(
  "/",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.createEvents,
);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvents);
router.patch(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.updateEvents,
);
router.delete(
  "/:id",
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventController.deleteEvent,
);

export const eventRoutes = router;
