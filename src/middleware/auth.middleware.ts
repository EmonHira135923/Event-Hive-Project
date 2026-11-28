import type { RequestHandler } from "express";
import { pool } from "../config/db";
import { Schema } from "../config/Schema";

const signUpError: RequestHandler = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body ?? {};

    if (
      typeof name !== "string" ||
      name.trim() === "" ||
      typeof email !== "string" ||
      email.trim() === "" ||
      typeof password !== "string" ||
      password.trim() === "" ||
      (role !== undefined && role !== "attendee" && role !== "organizer")
    ) {
      res.status(400).json({
        success: false,
        message: "Validation Failure",
      });
      return;
    }

    req.body.name = name.trim();
    req.body.email = email.trim();

    const isEmailValid = await pool.query(Schema.isUserValidQuery, [
      req.body.email,
    ]);

    if (isEmailValid.rows.length > 0) {
      res.status(409).json({
        success: false,
        message: "email already registered",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const authMiddleware = {
  signUpError,
};
