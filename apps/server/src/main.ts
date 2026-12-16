import { serve } from "@hono/node-server";
import { api } from "./app.ts";
import { Hono } from "hono";
import { handleNotFound } from "./lib/error.ts";
import { logger } from "hono/logger";
import { env } from "./config.ts";
import { serveStatic } from "@hono/node-server/serve-static";
const app = new Hono();
app.use(logger());
import { secureHeaders } from "hono/secure-headers";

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
app.use(
  "/*",
  serveStatic({
    root: "../web/dist",
    onFound: (path, c) => {
      if (path.includes("/assets/")) {
        c.header("Cache-Control", "public, max-age=31536000, immutable");
      } else {
        c.header("Cache-Control", "no-cache");
      }
    },
  }),
);
app.route("/api/v1", api);
if (env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "../web/dist" }));
  app.get("*", serveStatic({ path: "../web/dist/index.html" }));
}
app.all("/api/*", handleNotFound);
serve({ fetch: app.fetch, port: 8787 });
