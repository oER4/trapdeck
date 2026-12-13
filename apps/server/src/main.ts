import { serve } from "@hono/node-server";
import { api } from "./app.ts";
import { Hono } from "hono";
import { handleNotFound } from "./lib/error.ts";
import { logger } from "hono/logger";

const app = new Hono();
app.use(logger());
app.route("/api/v1", api);
app.all("/api/*", handleNotFound);
serve({ fetch: app.fetch, port: 8787 });
