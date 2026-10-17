import { z } from 'zod';

export const registerSchema = z.object({
    firstName: z.string().max(50),
    lastName: z.string().max(50),
    email: z.email().max(255),
    password: z.string().min(8).max(150),
    passwordConfirm: z.string().min(8).max(150)
});

export const loginSchema = z.object({
    email: z.email().max(255),
    password: z.string().min(8).max(150),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;