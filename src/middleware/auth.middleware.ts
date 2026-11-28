import type { NextFunction, RequestHandler, Request, Response } from "express";
import { pool } from "../config/db";
import { Schema } from "../config/Schema";
import { passwordHelper } from "../utils/passwordHashing";
import { jwtHelper } from "../utils/jwtHelper";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signUpError: RequestHandler = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (
      typeof name !== "string" ||
      name.trim() === "" ||
      typeof email !== "string" ||
      !emailRegex.test(email.trim()) ||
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

const loginError: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !emailRegex.test(email.trim()) ||
      typeof password !== "string" ||
      password.trim() === ""
    ) {
      res.status(400).json({
        success: false,
        message: "Validation Failure",
      });
      return;
    }

    req.body.email = email.trim();

    const isUserValid = await pool.query(Schema.isUserValidQuery, [
      req.body.email,
    ]);
    if (isUserValid.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "invalid email or password",
      });
    }
    const user = isUserValid.rows[0];
    const comparePassword = await passwordHelper.comparePassword(
      password,
      user.password,
    );

    if (!isUserValid || !comparePassword) {
      return res.status(401).json({
        success: false,
        message: "invalid email or password",
      });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const verifyToken: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers?.authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Invalid Token",
      });
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : authHeader;

    if (!token || token.includes(" ")) {
      return res.status(401).json({
        success: false,
        message: "Invalid Token",
      });
    }

    const decoded = jwtHelper.verifyToken(token);

    if (!decoded || typeof decoded === "string") {
      return res.status(401).json({
        success: false,
        message: "Unauthorized Access",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or Expired Token",
    });
  }
};

const verifyRoles = (...roles: string[]): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "caller is not an organizer",
      });
    }
    next();
  };
};

export const authMiddleware = {
  signUpError,
  loginError,
  verifyToken,
  verifyRoles,
};
