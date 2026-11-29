import type { Request, Response, NextFunction } from "express";
import sendResponse from "../utils/sendResponse";

type ErrorWithStatus = Error & {
  statusCode?: number;
  type?: string;
  code?: string;
};

const globalErrorHandler = (
  err: ErrorWithStatus,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (err.type === "entity.parse.failed") {
    return sendResponse(res, {
      status: 400,
      success: false,
      message: "Validation Error",
    });
  }

  if (err.code === "23505") {
    return sendResponse(res, {
      status: 409,
      success: false,
      message: "email already registered",
    });
  }

  const status = err.statusCode ?? 500;
  const message =
    status === 500 ? "Internal Server Error" : err.message;

  return sendResponse(res, {
    status,
    success: false,
    message,
  });
};

export default globalErrorHandler;
