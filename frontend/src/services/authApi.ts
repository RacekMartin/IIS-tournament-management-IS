import type { CurrentUser } from "../models/user.js";
import { ApiError } from "../errors/ApiError.js";
import { makeApiRequest } from "./apiClient.js";

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  passwordConfirm: string;
};

export interface LoginInput {
  email: string;
  password: string;
};

export interface AuthResponse {
  user: CurrentUser;
  accessToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export async function getCurrentUser(token: string): Promise<CurrentUser | null> {
  try {
    return await makeApiRequest<CurrentUser>(
      "auth/me",
      {},
      token,
      (status) => `Could not load the current user (${status}).`,
    );
  } catch (error) {
    // The layout has always treated an unauthenticated session as signed out.
    if (error instanceof ApiError && error.statusCode === 401) return null;
    throw error;
  }
}

export function register(registerInput: RegisterInput): Promise<AuthResponse> {
  return makeApiRequest<AuthResponse>("auth/register", {
    method: "POST",
    headers: { 'Content-Type': 'application/json' },
    credentials: "include",
    body: JSON.stringify(registerInput),
  });
}

export function login(loginInput: LoginInput): Promise<AuthResponse> {
  return makeApiRequest<AuthResponse>("auth/login", {
    method: "POST",
    headers: { 'Content-Type': 'application/json' },
    credentials: "include",
    body: JSON.stringify(loginInput),
  });
}

export function refreshAccess(): Promise<RefreshResponse> {
  return makeApiRequest<RefreshResponse>("auth/refresh", {
    method: "POST",
    headers: { 'Content-Type': 'application/json' },
    credentials: "include"
  });
}

// todo: add logout logic