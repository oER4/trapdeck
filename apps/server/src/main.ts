import { serve } from "@hono/node-server";
import { api } from "./app.ts";
import { Hono } from "hono";
import { handleNotFound } from "./lib/error.ts";
const app = new Hono();
app.route("/api/v1", api);
serve({ fetch: app.fetch, port: 8787 });
app.all("/api/*", handleNotFound);
