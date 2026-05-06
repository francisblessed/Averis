const TOKEN_KEY = "kel.token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "provider" | "patient" | "marketplace_provider" | "care_navigator";
  practiceId: string | null;
};

class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function api<T = any>(
  path: string,
  opts: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(opts.headers);
  if (opts.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const tok = tokenStorage.get();
  if (tok && opts.auth !== false) headers.set("authorization", `Bearer ${tok}`);
  const res = await fetch(`/api${path}`, { ...opts, headers });
  const ct = res.headers.get("content-type") ?? "";
  const data = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = (data as any)?.error ?? `HTTP ${res.status}`;
    throw new ApiError(msg, res.status, data);
  }
  return data as T;
}

export const apiUrl = (path: string) => `/api${path}`;

export { ApiError };
