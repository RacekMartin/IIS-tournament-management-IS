import z from "zod";
import { idSchema } from "./shared.validator.js";

export const matchParamsSchema = z.object({
    tournamentId: idSchema,
    round: idSchema,
    position: idSchema,
});

export const matchScoreBodySchema = z.object({
    side: z.enum(["A", "B"]),
    points: z.coerce.number().int().nonnegative(),
});
