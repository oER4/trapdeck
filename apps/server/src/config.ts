import { existsSync } from "fs";
import { z } from "@hono/zod-openapi";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export const env = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DATABASE_URL: z.url(),
    DEV_USER: z.string().optional(),
  })
  .parse(process.env);
