import z from "zod";
import { idSchema } from "./shared.validator.js";

export const messageSeenParamsSchema = z.object({
    messageId: idSchema,
});
