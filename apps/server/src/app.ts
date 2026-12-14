import { OpenAPIHono } from "@hono/zod-openapi";
import { createMiddleware } from "hono/factory";
import type { Env } from "./env.ts";
import { env } from "./config.ts";
import { meRoutes } from "./routes/me.ts";
import { tagRoutes } from "./routes/tags.ts";
import { likeRoutes } from "./routes/likes.ts";
import { commentRoutes } from "./routes/comment.ts";
import { slideRoutes } from "./routes/slide.ts";
import { bookmarkStateSchema } from "./schema.ts";
import { handleError } from "./lib/error.ts";
import { csrf } from "hono/csrf";
import { bookMarkRoutes } from "./routes/bookmarks.ts";
const auth = createMiddleware<Env>(async (c, next) => {
  const devUser = env.NODE_ENV === "production" ? "" : (env.DEV_USER ?? "");
  const username = c.req.header("X-Forwarded-User") ?? devUser;
  if (username === "") {
    return c.json({ code: "UNAUTHENTICATED", message: "ログインが必要です" }, 401);
  }
  c.set("username", username);
  await next();
});

export const api = new OpenAPIHono<Env>();
api.onError(handleError);
api.use(csrf());
api.use(auth);
api.route("/", meRoutes);
api.route("/", tagRoutes);
api.route("/", likeRoutes);
api.route("/", commentRoutes);
api.route("/", slideRoutes);
api.route("/", bookMarkRoutes);
