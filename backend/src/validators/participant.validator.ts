import z from "zod";
import { RequestState } from "../generated/prisma/enums.js";
import { participantIdBodySchema } from "./shared.validator.js";

export const joinRequestStateUpdateBodySchema = z.object({
    ...participantIdBodySchema.shape,
    joinRequestState: z.enum(RequestState)
});