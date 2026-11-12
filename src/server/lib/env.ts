import { z } from "zod";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const STATE_CODE_REGEX = /^[0-9]{2}$/;

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required and cannot be empty"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters long"),
  APP_URL: z.string().min(1, "APP_URL is required and cannot be empty"),
  CRON_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional(),
  SELLER_NAME: z.string().optional(),
  SELLER_GSTIN: z.string().optional(),
  SELLER_ADDRESS: z.string().optional(),
  SELLER_STATE: z.string().optional(),
  SELLER_STATE_CODE: z.string().optional(),
  INVOICE_PREFIX: z.string().default("EOP"),
});

const productionEnvSchema = baseEnvSchema.extend({
  NODE_ENV: z.literal("production"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters long"),
  SMTP_HOST: z.string().min(1, "SMTP_HOST is required in production"),
  SMTP_PORT: z.string().min(1, "SMTP_PORT is required in production"),
  SMTP_USER: z.string().min(1, "SMTP_USER is required in production"),
  SMTP_PASS: z.string().min(1, "SMTP_PASS is required in production"),
  SMTP_FROM: z.string().min(1, "SMTP_FROM is required in production"),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required in production"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required in production"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required in production"),
  UPSTASH_REDIS_REST_URL: z.string().min(1, "UPSTASH_REDIS_REST_URL is required in production"),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1, "UPSTASH_REDIS_REST_TOKEN is required in production"),
  RAZORPAY_KEY_ID: z.string().min(1, "RAZORPAY_KEY_ID is required in production"),
  RAZORPAY_KEY_SECRET: z.string().min(1, "RAZORPAY_KEY_SECRET is required in production"),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1, "RAZORPAY_WEBHOOK_SECRET is required in production"),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().min(1, "NEXT_PUBLIC_RAZORPAY_KEY_ID is required in production"),
  SELLER_NAME: z.string().min(1, "SELLER_NAME is required in production"),
  SELLER_GSTIN: z.string().regex(GSTIN_REGEX, "SELLER_GSTIN must be a valid 15-character Indian GSTIN format"),
  SELLER_ADDRESS: z.string().min(1, "SELLER_ADDRESS is required in production"),
  SELLER_STATE: z.string().min(1, "SELLER_STATE is required in production"),
  SELLER_STATE_CODE: z.string().regex(STATE_CODE_REGEX, "SELLER_STATE_CODE must be a 2-digit state code"),
});

function validateEnv() {
  const isProduction =
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build";
  const schema = isProduction ? productionEnvSchema : baseEnvSchema;
  const result = schema.safeParse(process.env);

  if (!result.success) {
    const errorDetails = result.error.issues
      .map((err: z.ZodIssue) => `  - ${err.path.join(".")}: ${err.message}`)
      .join("\n");
    throw new Error(
      `[CRITICAL ENV CONFIGURATION ERROR]: Environment validation failed:\n${errorDetails}`
    );
  }

  return result.data;
}

export const env = validateEnv();
export type Env = typeof env;
