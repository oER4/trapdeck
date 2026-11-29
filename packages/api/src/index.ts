import createClient from "openapi-fetch";
import type { components, paths } from "./schema.d.ts";

export type { components, paths };

export const client = createClient<paths>({ baseUrl: "/api/v1" });
