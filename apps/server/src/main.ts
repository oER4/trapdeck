import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { api } from "./app.ts";
import { Hono } from "hono";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const app = new Hono();
app.route("/api/v1*", api);
serve({ fetch: app.fetch, port: 8787 });
