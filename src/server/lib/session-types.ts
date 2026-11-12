export function getSessionCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-eyeopsy_session" : "eyeopsy_session";
}

export const SESSION_COOKIE_NAME = "eyeopsy_session";

export interface SessionPayload {
  userId: string;
  email: string;
  role: "merchant" | "admin" | "consumer";
  status: string;
  merchantStatus?: string;
  merchantCode?: string;
  applicationId?: string;
  tokenVersion: number;
  adminRole?: "super_admin" | "operations" | "accounts" | "support";
  createdAt?: number;
  lastActiveAt?: number;
  [key: string]: unknown;
}

