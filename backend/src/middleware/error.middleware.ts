import { AppError } from "../errors/errors.js";
import type { NextFunction, Request, Response } from "express";

// NOTE: error handling middleware always needs to have this 4 argument signature to work
// for more information visit https://expressjs.com/en/5x/guide/using-middleware/
export const errorMiddleware = (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).send({
            message: err.message,
        });
    }

    // Anything the services did not translate into an AppError is an unexpected server failure
    console.error(err);
    return res.status(500).send({
        message: "internal server error",
    });
}
