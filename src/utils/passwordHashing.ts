import bcrypt from "bcrypt";

const hashPassword = async (pass: string) => {
  return await bcrypt.hash(pass, 10);
};

const comparePassword = async (pass: string, hashPass: string) => {
  return await bcrypt.compare(pass, hashPass);
};

export const passwordHelper = {
  hashPassword,
  comparePassword,
};
