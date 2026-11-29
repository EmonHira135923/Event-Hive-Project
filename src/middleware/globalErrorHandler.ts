import type { Request, Response, NextFunction } from "express";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.log({ err });

  let statusCode = err.statusCode ?? 500;
  let message = err.message || "Internal Server Error";
  let errDetails = err;

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON format",
    });
  }

  res.status(statusCode).send({
    message,
    error: errDetails,
  });
};

export default globalErrorHandler;
