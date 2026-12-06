import { createRoute, z } from "@hono/zod-openapi";
import { UserSchema, ErrorSchema } from "../schema.ts";
import { createRouter } from "../lib/router.ts";
const getMe = createRoute({
  method: "get",
  path: "/me",
  operationId: "getMe",
  summary: "ログイン中のユーザーを取得する",
  description: "ログイン中のユーザーを取得する",
  tags: ["meta"],
  responses: {
    200: {
      description: "ログイン中のユーザー",
      content: { "application/json": { schema: z.object({ user: UserSchema }) } },
    },
    401: {
      description: "X-Forwarded-User が空（本番では通常起きない保険）",
      content: { "application/json": { schema: ErrorSchema } },
    },
  },
});
export const meRoutes = createRouter().openapi(getMe, (c) => {
  c.header("Cache-Control", "private, no-store");
  return c.json({ user: { username: c.get("username") } }, 200);
});
