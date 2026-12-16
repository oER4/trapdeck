import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { api } from "./app.ts";
import { env } from "./config.ts";
import { handleNotFound } from "./lib/error.ts";

const app = new Hono();
app.use(logger());
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      workerSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https://q.trap.jp", "https://placehold.co"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
    },
  }),
);

// ① API
app.route("/api/v1", api);
// ② ない API は JSON の 404（index.html に流さない）
app.all("/api/*", handleNotFound);

if (env.NODE_ENV === "production") {
  // ③ ファイルがあれば返す
  app.use(
    "/*",
    serveStatic({
      root: "../web/dist",
      onFound: (_, c) => {
        if (c.req.path.startsWith("/assets/")) {
          c.header("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          c.header("Cache-Control", "no-cache");
        }
      },
    }),
  );
  // ④ それでもない GET は index.html（React Router に任せる）
  app.get(
    "*",
    serveStatic({
      root: "../web/dist",
      path: "index.html",
      onFound: (_, c) => c.header("Cache-Control", "no-cache"),
    }),
  );
}

serve({ fetch: app.fetch, port: 8787 });
