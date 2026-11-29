import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import config from "../config/env";

const generateToken = (payload: JwtPayload) => {
  const payLoad = jwt.sign(payload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  } as SignOptions);
  return payLoad;
};

const verifyToken = (token: string) => {
  const Token = jwt.verify(token, config.jwt_secret);
  return Token;
};

export const jwtHelper = {
  generateToken,
  verifyToken,
};
