import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { eventsMiddleware } from "../../middleware/events.middleware";

const router = Router();
router.post(
  "/", 
  authMiddleware.verifyToken,
  authMiddleware.verifyRoles("organizer"),
  eventsMiddleware.createEvents,
  eventController.createEvents,

);
router.get("/", eventController.getAllEvents);
router.get("/:id",eventController.getSingleEvents);

export const eventRoutes = router;
