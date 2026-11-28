import type { RequestHandler } from "express";
import { authService } from "./auth.service";

const userRegister: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.createUserIntoDB(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === "23505"
    ) {
      res.status(409).json({
        success: false,
        message: "email already registered",
      });
      return;
    }

    const createError =
      err instanceof Error ? err.message : "Something Went Wrong";
    res.status(500).json({
      success: false,
      message: createError,
    });
  }
};

export const authController = {
  userRegister,
};
