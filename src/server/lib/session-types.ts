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
  [key: string]: unknown;
}
