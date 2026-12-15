import { existsSync } from "fs";
import { z } from "@hono/zod-openapi";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export const env = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DATABASE_URL: z.url(),
    DEV_USER: z.string().optional(),
    S3_ENDPOINT: z.url(),
    S3_BUCKET: z.string().min(1),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_REGION: z.string().min(1),
  })
  .parse(process.env);
