import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import { jwtHelper } from "../../utils/jwtHelper";
import { passwordHelper } from "../../utils/passwordHashing";
import { AppError } from "../../utils/AppError";
import type { IUser } from "./auth.interface";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createUserIntoDB = async (payload: IUser) => {
  if (
    !payload ||
    typeof payload.name !== "string" ||
    payload.name.trim() === "" ||
    typeof payload.email !== "string" ||
    !emailRegex.test(payload.email.trim()) ||
    typeof payload.password !== "string" ||
    payload.password.trim() === "" ||
    (payload.role !== undefined &&
      payload.role !== "attendee" &&
      payload.role !== "organizer")
  ) {
    throw new AppError("Validation Error", 400);
  }

  const { name, email, password, role } = payload;
  const cleanEmail = email.trim();
  const existingUser = await pool.query(Schema.isUserValidQuery, [cleanEmail]);
  if (existingUser.rows.length > 0) {
    throw new AppError("email already registered", 409);
  }

  const hashPassword = await passwordHelper.hashPassword(password);
  const result = await pool.query(Schema.createUserQuery, [
    name,
    cleanEmail,
    hashPassword,
    role ?? "attendee",
  ]);
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (email: string, password: string) => {
  if (
    typeof email !== "string" ||
    !emailRegex.test(email.trim()) ||
    typeof password !== "string" ||
    password.trim() === ""
  ) {
    throw new AppError("Validation Error", 400);
  }

  const isUserValid = await pool.query(Schema.isUserValidQuery, [
    email.trim(),
  ]);
  const user = isUserValid.rows[0];
  if (
    !user ||
    !(await passwordHelper.comparePassword(password, user.password))
  ) {
    throw new AppError("invalid email or password", 401);
  }

  const jwtPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwtHelper.generateToken(jwtPayload);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
  };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
