import { pool } from "../../config/db";
import { Schema } from "../../config/Schema";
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

export const authService = {
  createUserIntoDB,
};
