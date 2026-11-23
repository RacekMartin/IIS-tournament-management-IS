/// <reference path="./types/express.d.ts" />

import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from "cors";
import { db } from "../prisma/db.js";
import { UPLOADS_DIR } from "./uploads.js";
import router from './routes/index.js';

// create express app
const app = express();

// app settings
app.use(cookieParser());
app.use(cors({
  origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());

// set apps port
const port = process.env.PORT ? process.env.PORT : 8000;

// load uploaded images
app.use("/uploads", express.static(UPLOADS_DIR));

// check if server works correctly
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// default prefix for all routes
app.use('/api/v1', router);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// error handler
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// start the app
app.listen(port, () => {
    console.log(`Listening on port http://localhost:${port}`);
});

// graceful shutdown
process.on("SIGINT", async () => {
  await db.$disconnect();
  process.exit(0);
});
