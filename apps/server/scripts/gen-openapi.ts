import { writeFileSync } from "node:fs";
import { api } from "../src/app.ts";

const doc = api.getOpenAPI31Document({
  openapi: "3.1.0",
  info: { title: "traP Deck API", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
});

writeFileSync(
  new URL("../../../packages/api/openapi.json", import.meta.url),
  `${JSON.stringify(doc, null, 2)}\n`,
);
