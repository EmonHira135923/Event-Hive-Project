import type { RequestHandler } from "express";
import { authService } from "./auth.service";
import { pool } from "../../config/db";

const getAllUser: RequestHandler = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM users;
      `);

    res.status(200).json({
      success: true,
      message: "User Here",
      data: result.rows,
    });
  } catch (err: unknown) {
    const createError =
      err instanceof Error ? err.message : "Something Went Wrong";
    res.status(500).json({
      success: false,
      message: createError,
    });
  }
};
const userRegister: RequestHandler = async (req, res) => {
  try {
    const result = await authService.createUserIntoDB(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (err: unknown) {
    const createError =
      err instanceof Error ? err.message : "Something Went Wrong";
    res.status(500).json({
      success: false,
      message: createError,
    });
  }
};

const userLogin: RequestHandler = async (req, res) => {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.loginUserIntoDB(email, password);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user,
      },
    });
  } catch (err) {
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
  userLogin,
  getAllUser,
};
