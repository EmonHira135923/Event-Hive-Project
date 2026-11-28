import express from "express";
import cors from "cors";
import { authRoutes } from "./modules/auth/auth.routes";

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

app.use("/api/v1/auth", authRoutes);

export default app;
