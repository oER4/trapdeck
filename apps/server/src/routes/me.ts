import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import type { Env } from "../env.ts";
import { UserSchema, ErrorSchema } from "../schema.ts";

const getMe = createRoute({
  method: "get",
  path: "/me",
  operationId: "getMe",
  summary: "ログイン中のユーザーを取得する",
  description: "ログイン中のユーザーを取得する",
  tags: ["meta"],
  responses: {
    200: z.object({
      description: "ログイン中のユーザー",
      content: { "application/json": { schema: z.object({ user: UserSchema }) } },
    }),
    401: z.object({
      description: "X-Forwarded-User",
      content: { "application/json": { schema: ErrorSchema } },
    }),
  },
});
export const meRoutes = new OpenAPIHono<Env>().openapi(getMe, (c) => {
  c.header("Cache-Control", "private, no-cache, no-store, must-revalidate");
  return c.json({ user: { username: c.get("username") } }, 200);
});
