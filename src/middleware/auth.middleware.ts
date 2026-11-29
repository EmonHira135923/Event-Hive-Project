import type { NextFunction, RequestHandler, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { jwtHelper } from "../utils/jwtHelper";

const verifyToken: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers?.authorization;
    if (!authHeader) {
      throw new AppError("Missing token", 401);
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : authHeader;

    if (!token || token.includes(" ")) {
      throw new AppError("invalid token", 401);
    }

    const decoded = jwtHelper.verifyToken(token);

    if (!decoded || typeof decoded === "string") {
      throw new AppError("invalid token", 401);
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError("invalid token", 401));
  }
};

const verifyRoles = (...roles: string[]): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError("caller is not an organizer", 403));
    }
    next();
  };
};

export const authMiddleware = {
  verifyToken,
  verifyRoles,
};
