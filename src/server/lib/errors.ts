import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  public statusCode: number;
  public fieldErrors?: Record<string, string>;
  public isUserSafe: boolean;
  public retryAfter?: number;

  constructor(
    message: string,
    statusCode = 400,
    options?: {
      fieldErrors?: Record<string, string>;
      isUserSafe?: boolean;
      retryAfter?: number;
    }
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.fieldErrors = options?.fieldErrors;
    this.isUserSafe = options?.isUserSafe ?? true;
    this.retryAfter = options?.retryAfter;
  }
}

export function withApiErrors<T extends unknown[]>(
  handler: (req: NextRequest, ...args: T) => Promise<NextResponse>
) {
  return async (req: NextRequest, ...args: T): Promise<NextResponse> => {
    try {
      return await handler(req, ...args);
    } catch (err: unknown) {
      if (err instanceof AppError) {
        const headers: Record<string, string> = {};
        if (err.statusCode === 429 && err.retryAfter) {
          headers["Retry-After"] = String(err.retryAfter);
        }

        const body: { error: string; fieldErrors?: Record<string, string> } = {
          error: err.message,
        };
        if (err.fieldErrors) {
          body.fieldErrors = err.fieldErrors;
        }

        return NextResponse.json(body, {
          status: err.statusCode,
          headers: Object.keys(headers).length > 0 ? headers : undefined,
        });
      }

      if (err instanceof ZodError) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of err.issues) {
          const path = issue.path.join(".") || "form";
          fieldErrors[path] = issue.message;
        }
        return NextResponse.json(
          {
            error: err.issues[0]?.message || "Validation failed",
            fieldErrors,
          },
          { status: 400 }
        );
      }

      // Unexpected/internal errors (e.g. Mongo timeout, ECONNREFUSED, SMTP failure)
      // Log server-side only without exposing stack traces, hostnames, or URIs to the client
      console.error("[Internal Auth/API Error]:", err);

      return NextResponse.json(
        {
          error: "Service temporarily unavailable. Please try again in a minute.",
        },
        { status: 503 }
      );
    }
  };
}
