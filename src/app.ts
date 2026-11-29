import express from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.routes";
import globalErrorHandler from "./middleware/globalErrorHandler";
import { eventRoutes } from "./modules/event/event.routes";
import { bookingRoutes } from "./modules/booking/booking.routes";

const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);
app.use(express.json());
app.use(express.urlencoded());

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is Event Hive Project",
  });
});

app.use(globalErrorHandler);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings",bookingRoutes);

export default app;
