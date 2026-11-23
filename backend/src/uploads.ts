import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The directory where uploaded files are stored
//export const UPLOADS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "uploads");

// We are using vercel for depoyment which reads from its disk storage but uploads to /tmp
const BASE_DIR = process.env.VERCEL
  ? "/tmp"
  : join(dirname(fileURLToPath(import.meta.url)), "..");

export const UPLOADS_DIR = join(BASE_DIR, "uploads");

// Ensure the uploads directory exists
export const TEAM_LOGO_DIR = join(UPLOADS_DIR, "teams");

mkdirSync(TEAM_LOGO_DIR, { recursive: true });

// Accepted image MIME types mapped to the file extension used on disk.
// SVG is deliberately excluded because it can contain executable scripts.
const MIME_TO_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

// Returns the on-disk extension for a MIME type, or null if unsupported.
export function logoExtension(mimetype: string): string | null {
  return MIME_TO_EXT[mimetype] ?? null;
}
