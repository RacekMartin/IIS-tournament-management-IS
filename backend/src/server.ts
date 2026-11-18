import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from "cors";
import { db } from "../prisma/db.js";
import { UPLOADS_DIR } from "./uploads.js";
import router from './routes/index.js';


const app = express();

app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173", //! NEEDS TO BE UPDATED ONCE WE HAVE ACTUALLY DEPLOYED THE APP
  credentials: true,
}));
app.use(express.json());
const port = process.env.PORT ? process.env.PORT : 8000;

app.use("/uploads", express.static(UPLOADS_DIR));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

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

app.listen(port, () => {
    console.log(`Listening on port http://localhost:${port}`);
});

// graceful shutdown
process.on("SIGINT", async () => {
  await db.$disconnect();
  process.exit(0);
});
