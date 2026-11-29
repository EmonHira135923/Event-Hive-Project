import express from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.routes";
import globalErrorHandler from "./middleware/error.middleware";
import { eventRoutes } from "./modules/event/event.routes";
import { bookingRoutes } from "./modules/booking/booking.routes";
import sendResponse from "./utils/sendResponse";

const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);
app.use(express.json());
app.use(express.urlencoded());

app.get("/", (req, res) => {
  sendResponse(res, {
    status: 200,
    success: true,
    message: "This is Event Hive Project",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use(globalErrorHandler);

export default app;
