const API_BASE = "http://localhost:8000/api/v1";

// TODO: REMOVE THIS ONCE LOGIN PAGE IS DONE!!!!
//taylor.singh@example.test
//jamie.chen@example.test
//alex.morgan@example.test
const DEV_LOGIN = import.meta.env.DEV
  ? { email: "sam.rivera@example.test", password: "dev-password-123" }
  : undefined;

export const hasDevAutoLogin = Boolean(DEV_LOGIN);

type LoginResponse = {
  data?: { accessToken?: string };
  error?: string;
};

let accessToken: string | undefined;
let loginRequest: Promise<string> | undefined;

async function getAccessToken(): Promise<string | undefined> {
  if (!DEV_LOGIN) return undefined;
  if (accessToken) return accessToken;

  loginRequest ??= (async () => {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(DEV_LOGIN),
    });
    const result = (await response.json().catch(() => ({}))) as LoginResponse;

    if (!response.ok) {
      throw new Error(result.error ?? `Development login failed (${response.status}).`);
    }
    if (!result.data?.accessToken) {
      throw new Error("Development login response did not include an access token.");
    }

    accessToken = result.data.accessToken;
    return accessToken;
  })();

  return loginRequest;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await getAccessToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(input, { ...init, headers });
}
