import type { Response } from "express";

type IResponse<T> = {
  status: number;
  success: boolean;
  message: string;
  data?: T;
};

const sendResponse = <T>(res: Response, data: IResponse<T>) => {
  res.status(data.status).json({
    success: data.success,
    message: data.message,
    data: data.data,
  });
};

export default sendResponse;