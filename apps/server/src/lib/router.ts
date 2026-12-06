import { OpenAPIHono } from "@hono/zod-openapi";
import type { Env } from "../env.ts";

export const createRouter = () =>
  new OpenAPIHono<Env>({
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(
          {
            code: "VALIDATION_FAILED" as const,
            message: "入力が正しくありません",
            details: result.error.issues.map((i) => ({
              field: i.path.join("."),
              message: i.message,
            })),
          },
          400,
        );
      }
    },
  });
