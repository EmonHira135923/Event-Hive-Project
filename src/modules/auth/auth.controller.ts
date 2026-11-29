import type { RequestHandler } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const userRegister: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    sendResponse(res, {
      status: 201,
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

const userLogin: RequestHandler = async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const { user, token } = await authService.loginUserIntoDB(
      body.email,
      body.password,
    );
    sendResponse(res, {
      status: 200,
      success: true,
      message: "Login successful",
      data: {
        token,
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  userRegister,
  userLogin,
};
