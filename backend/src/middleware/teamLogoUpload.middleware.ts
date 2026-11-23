import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ValidationError } from "../errors/errors.js";

// Logos are held in memory until the service validates them, then written to
// disk as "/uploads/teams/<teamId>.<ext>" so the path is stable per team.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 4 * 1024 * 1024 }, // Vercel allows less then 5 MB, so lets use 4
});

const uploadSingleLogo = upload.single("logo");

export function uploadTeamLogo(req: Request, res: Response, next: NextFunction) {
    uploadSingleLogo(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
            return next(new ValidationError(err.message));
        }
        if (err) {
            return next(err);
        }
        return next();
    });
}
