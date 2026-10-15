import { AppError } from "../errors/errors.js";
import type { NextFunction, Request, Response } from "express";

// NOTE: error handling middleware always needs to have this 4 argument signature to work
// for more information visit https://expressjs.com/en/5x/guide/using-middleware/
export const errorMiddleware = (err: AppError, req: Request, res: Response, next: NextFunction) => {
    res.status(err.statusCode)
        .send({
            status: 'error',
            message: err.message,
        });
}