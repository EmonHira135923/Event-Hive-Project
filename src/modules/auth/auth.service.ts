import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
import { jwtHelper } from "../../utils/jwtHelper";
import { passwordHelper } from "../../utils/passwordHashing";
import type { IUser } from "./auth.interface";

const createUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const hashPassword = await passwordHelper.hashPassword(password);
  const result = await pool.query(Schema.createUserQuery, [
    name,
    email,
    hashPassword,
    role ?? "attendee",
  ]);
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (email: string, password: string) => {
  const isUserValid = await pool.query(Schema.isUserValidQuery, [email]);
  const isUser = isUserValid.rows[0];

  const user = {
    id: isUser.id,
    name: isUser.name,
    email: isUser.email,
    role: isUser.role,
  };

  const token = jwtHelper.generateToken(user);
  const refreshToken = jwtHelper.generateToken(user);

  return { user, token };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
